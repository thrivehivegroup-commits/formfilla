"""Form Filler endpoints — upload, analyze, auto-fill, and export."""

import uuid
import json
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, BackgroundTasks
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.core.config import settings
from app.models.client import Client, Document, FormFillJob
from app.schemas.client import FormFillJobOut, FormFieldUpdate, FormFieldOut
from app.services.ai_service import AIService
from app.services.vector_service import VectorService
from app.services.document_service import extract_text_from_pdf
from app.lib.utils import score_to_confidence_level

router = APIRouter(prefix="/clients/{client_id}/forms", tags=["Form Filler"])

ai_svc = AIService()
vector_svc = VectorService(
    api_key=settings.PINECONE_API_KEY,
    environment=settings.PINECONE_ENVIRONMENT,
    index_name=settings.PINECONE_INDEX,
)


@router.get("", response_model=list[FormFillJobOut])
async def list_jobs(client_id: str, db: AsyncSession = Depends(get_db)):
    await _require_client(client_id, db)
    result = await db.execute(
        select(FormFillJob).where(FormFillJob.client_id == client_id).order_by(FormFillJob.created_at.desc())
    )
    return result.scalars().all()


@router.post("/upload", response_model=FormFillJobOut, status_code=201)
async def upload_form(
    client_id: str,
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
):
    client = await _require_client(client_id, db)

    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(400, "Only PDF forms are supported")

    file_bytes = await file.read()
    job_id = str(uuid.uuid4())

    job = FormFillJob(
        id=job_id,
        client_id=client_id,
        form_name=file.filename,
        status="pending",
    )
    db.add(job)
    await db.flush()

    background_tasks.add_task(
        _process_form, job_id, file_bytes, client.vector_namespace
    )

    return job


@router.get("/{job_id}", response_model=FormFillJobOut)
async def get_job(client_id: str, job_id: str, db: AsyncSession = Depends(get_db)):
    return await _get_job_or_404(client_id, job_id, db)


@router.patch("/{job_id}/fields/{field_id}", response_model=FormFieldOut)
async def update_field(
    client_id: str,
    job_id: str,
    field_id: str,
    payload: FormFieldUpdate,
    db: AsyncSession = Depends(get_db),
):
    job = await _get_job_or_404(client_id, job_id, db)
    fields = job.fields or []
    updated = None

    for f in fields:
        if f["id"] == field_id:
            f["manual_value"] = payload.manual_value
            f["is_edited"] = True
            updated = f
            break

    if not updated:
        raise HTTPException(404, "Field not found")

    job.fields = fields
    await db.flush()
    return FormFieldOut(**updated)


@router.post("/{job_id}/export")
async def export_pdf(client_id: str, job_id: str, db: AsyncSession = Depends(get_db)):
    job = await _get_job_or_404(client_id, job_id, db)
    if job.status != "completed":
        raise HTTPException(400, "Form fill is not completed yet")

    # Generate filled PDF
    pdf_bytes = _generate_filled_pdf(job)
    return StreamingResponse(
        iter([pdf_bytes]),
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="filled_{job.form_name}"'},
    )


# ─── Background processing ─────────────────────────────────────────────────

async def _process_form(job_id: str, file_bytes: bytes, namespace: str):
    from app.core.database import AsyncSessionLocal
    async with AsyncSessionLocal() as session:
        try:
            result = await session.execute(select(FormFillJob).where(FormFillJob.id == job_id))
            job = result.scalar_one_or_none()
            if not job:
                return

            job.status = "processing"
            await session.commit()

            # 1. Extract form structure
            form_text, _ = extract_text_from_pdf(file_bytes)
            field_defs = await ai_svc.analyze_pdf_structure(form_text)

            # 2. Retrieve knowledge
            if not field_defs:
                job.status = "failed"
                job.error_message = "Could not extract form fields"
                await session.commit()
                return

            # Build a query from field labels
            combined_query = " ".join(f["label"] for f in field_defs[:10])
            query_emb = await ai_svc.embed([combined_query])
            chunks = await vector_svc.query(namespace, query_emb[0], top_k=15)

            # 3. Map fields
            mapped = await ai_svc.extract_form_fields(form_text, field_defs, chunks)

            # 4. Build final FormField list
            final_fields = []
            for i, field in enumerate(field_defs):
                mapped_data = next((m for m in mapped if m.get("field_id") == field.get("id")), {})
                confidence = float(mapped_data.get("confidence", 0.0))
                final_fields.append({
                    "id": field.get("id", str(i)),
                    "label": field.get("label", "Unknown"),
                    "field_type": field.get("field_type", "text"),
                    "page": field.get("page", 1),
                    "bbox": {"x": 30, "y": 80 + i * 45, "width": 300, "height": 22},
                    "ai_value": mapped_data.get("value", ""),
                    "manual_value": None,
                    "confidence": confidence,
                    "confidence_level": score_to_confidence_level(confidence),
                    "is_required": field.get("is_required", False),
                    "is_edited": False,
                    "source": {
                        "document_id": "",
                        "document_name": mapped_data.get("source_document", ""),
                        "page": mapped_data.get("source_page"),
                        "snippet": mapped_data.get("source_snippet", ""),
                        "relevance_score": confidence,
                    } if mapped_data.get("source_document") else None,
                })

            result2 = await session.execute(select(FormFillJob).where(FormFillJob.id == job_id))
            job = result2.scalar_one_or_none()
            if job:
                job.status = "completed"
                job.fields = final_fields
                job.completed_at = datetime.utcnow()
                await session.commit()

        except Exception as e:
            async with AsyncSessionLocal() as err_session:
                result = await err_session.execute(select(FormFillJob).where(FormFillJob.id == job_id))
                job = result.scalar_one_or_none()
                if job:
                    job.status = "failed"
                    job.error_message = str(e)
                    await err_session.commit()


def _generate_filled_pdf(job: FormFillJob) -> bytes:
    """Generate a filled PDF from job fields using reportlab."""
    try:
        from reportlab.pdfgen import canvas
        from reportlab.lib.pagesizes import letter
        import io

        buf = io.BytesIO()
        c = canvas.Canvas(buf, pagesize=letter)
        c.setFont("Helvetica", 10)

        fields = job.fields or []
        for field in fields:
            value = field.get("manual_value") or field.get("ai_value") or ""
            if value:
                bbox = field.get("bbox", {})
                x = bbox.get("x", 30)
                y = 792 - bbox.get("y", 100) - bbox.get("height", 22)
                c.drawString(x + 2, y + 4, str(value)[:60])

        c.save()
        return buf.getvalue()
    except ImportError:
        return b"%PDF-1.4 placeholder"


async def _get_job_or_404(client_id: str, job_id: str, db: AsyncSession) -> FormFillJob:
    result = await db.execute(
        select(FormFillJob).where(FormFillJob.id == job_id, FormFillJob.client_id == client_id)
    )
    job = result.scalar_one_or_none()
    if not job:
        raise HTTPException(404, "Form fill job not found")
    return job


async def _require_client(client_id: str, db: AsyncSession) -> Client:
    result = await db.execute(select(Client).where(Client.id == client_id))
    client = result.scalar_one_or_none()
    if not client:
        raise HTTPException(404, "Client not found")
    return client
