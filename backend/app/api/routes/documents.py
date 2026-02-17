"""Document upload, indexing, and management endpoints."""

import uuid
import asyncio
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.core.config import settings
from app.models.client import Client, Document
from app.schemas.client import DocumentOut, NoteCreate
from app.services.document_service import process_document
from app.services.ai_service import AIService
from app.services.vector_service import VectorService
from app.lib.utils import get_file_type

router = APIRouter(prefix="/clients/{client_id}/documents", tags=["Documents"])

ai_svc = AIService()
vector_svc = VectorService(
    api_key=settings.PINECONE_API_KEY,
    environment=settings.PINECONE_ENVIRONMENT,
    index_name=settings.PINECONE_INDEX,
)


@router.get("", response_model=list[DocumentOut])
async def list_documents(client_id: str, db: AsyncSession = Depends(get_db)):
    await _require_client(client_id, db)
    result = await db.execute(
        select(Document).where(Document.client_id == client_id).order_by(Document.uploaded_at.desc())
    )
    return result.scalars().all()


@router.post("/upload", response_model=DocumentOut, status_code=201)
async def upload_document(
    client_id: str,
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
):
    client = await _require_client(client_id, db)

    # Validate file
    if file.size and file.size > settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024:
        raise HTTPException(400, f"File exceeds {settings.MAX_UPLOAD_SIZE_MB}MB limit")

    file_ext = f".{file.filename.rsplit('.', 1)[-1].lower()}" if "." in file.filename else ""
    if file_ext not in settings.ALLOWED_EXTENSIONS:
        raise HTTPException(400, f"File type {file_ext} not supported")

    file_bytes = await file.read()
    doc_id = str(uuid.uuid4())

    doc = Document(
        id=doc_id,
        client_id=client_id,
        name=file.filename,
        file_type=get_file_type(file.filename),
        size_bytes=len(file_bytes),
        status="indexing",
    )
    db.add(doc)
    await db.flush()

    # Process in background
    background_tasks.add_task(
        _index_document, doc_id, file_bytes, file.filename, client.vector_namespace, db
    )

    return doc


@router.post("/note", response_model=DocumentOut, status_code=201)
async def add_note(
    client_id: str,
    payload: NoteCreate,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
):
    client = await _require_client(client_id, db)
    doc_id = str(uuid.uuid4())
    title = payload.title or f"Note — {datetime.utcnow().strftime('%b %d, %Y')}"

    doc = Document(
        id=doc_id,
        client_id=client_id,
        name=title,
        file_type="note",
        size_bytes=len(payload.content.encode()),
        raw_text=payload.content,
        status="indexing",
    )
    db.add(doc)
    await db.flush()

    background_tasks.add_task(
        _index_note, doc_id, payload.content, client.vector_namespace, db
    )

    return doc


@router.delete("/{doc_id}", status_code=204)
async def delete_document(client_id: str, doc_id: str, db: AsyncSession = Depends(get_db)):
    client = await _require_client(client_id, db)
    result = await db.execute(select(Document).where(Document.id == doc_id, Document.client_id == client_id))
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(404, "Document not found")
    try:
        await vector_svc.delete_document(client.vector_namespace, doc_id)
    except Exception:
        pass  # Non-fatal
    await db.delete(doc)


@router.post("/{doc_id}/reindex", response_model=DocumentOut)
async def reindex_document(
    client_id: str,
    doc_id: str,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
):
    client = await _require_client(client_id, db)
    result = await db.execute(select(Document).where(Document.id == doc_id, Document.client_id == client_id))
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(404, "Document not found")
    doc.status = "indexing"
    await db.flush()
    # Re-trigger indexing (requires re-upload flow in production)
    return doc


# ─── Background tasks ──────────────────────────────────────────────────────

async def _index_document(doc_id: str, file_bytes: bytes, file_name: str, namespace: str, db: AsyncSession):
    from app.core.database import AsyncSessionLocal
    async with AsyncSessionLocal() as session:
        try:
            result = await session.execute(select(Document).where(Document.id == doc_id))
            doc = result.scalar_one_or_none()
            if not doc:
                return
            stats = await process_document(file_bytes, file_name, doc_id, namespace, ai_svc, vector_svc)
            doc.status = stats["status"]
            doc.chunk_count = stats["chunk_count"]
            doc.page_count = stats["page_count"]
            doc.indexed_at = datetime.utcnow() if stats["status"] == "indexed" else None
            await session.commit()
        except Exception as e:
            async with AsyncSessionLocal() as err_session:
                result = await err_session.execute(select(Document).where(Document.id == doc_id))
                doc = result.scalar_one_or_none()
                if doc:
                    doc.status = "failed"
                    doc.error_message = str(e)
                    await err_session.commit()


async def _index_note(doc_id: str, text: str, namespace: str, db: AsyncSession):
    from app.core.database import AsyncSessionLocal
    async with AsyncSessionLocal() as session:
        try:
            chunks = [{"text": text[i:i+400], "page": 0} for i in range(0, len(text), 350)]
            embeddings = await ai_svc.embed([c["text"] for c in chunks])
            await vector_svc.upsert_chunks(namespace, doc_id, chunks, embeddings)
            result = await session.execute(select(Document).where(Document.id == doc_id))
            doc = result.scalar_one_or_none()
            if doc:
                doc.status = "indexed"
                doc.chunk_count = len(chunks)
                doc.indexed_at = datetime.utcnow()
                await session.commit()
        except Exception as e:
            async with AsyncSessionLocal() as err_session:
                result = await err_session.execute(select(Document).where(Document.id == doc_id))
                doc = result.scalar_one_or_none()
                if doc:
                    doc.status = "failed"
                    doc.error_message = str(e)
                    await err_session.commit()


async def _require_client(client_id: str, db: AsyncSession) -> Client:
    result = await db.execute(select(Client).where(Client.id == client_id))
    client = result.scalar_one_or_none()
    if not client:
        raise HTTPException(404, "Client not found")
    return client
