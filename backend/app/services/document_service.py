"""
Document processing pipeline:
  1. OCR / text extraction from PDF/DOCX/CSV
  2. Text chunking
  3. Embedding generation
  4. Vector store upsert
"""

from __future__ import annotations
import io
import csv
import logging
from pathlib import Path
from typing import Optional

logger = logging.getLogger(__name__)

# Chunk config
CHUNK_SIZE = 500       # tokens
CHUNK_OVERLAP = 50


def _chunk_text(text: str, chunk_size: int = CHUNK_SIZE, overlap: int = CHUNK_OVERLAP) -> list[str]:
    """Split text into overlapping chunks by word count (approximating tokens)."""
    words = text.split()
    chunks = []
    i = 0
    while i < len(words):
        chunk = " ".join(words[i : i + chunk_size])
        chunks.append(chunk)
        i += chunk_size - overlap
    return [c for c in chunks if c.strip()]


def extract_text_from_pdf(file_bytes: bytes) -> tuple[str, int]:
    """Extract text from PDF bytes. Returns (full_text, page_count)."""
    try:
        import pdfplumber
        with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
            pages = []
            for page in pdf.pages:
                text = page.extract_text() or ""
                pages.append(text)
            return "\n\n".join(pages), len(pages)
    except Exception:
        pass

    # Fallback: PyPDF2
    try:
        import PyPDF2
        reader = PyPDF2.PdfReader(io.BytesIO(file_bytes))
        pages = [page.extract_text() or "" for page in reader.pages]
        return "\n\n".join(pages), len(pages)
    except Exception as e:
        logger.error(f"PDF extraction failed: {e}")
        return "", 0


def extract_text_from_docx(file_bytes: bytes) -> str:
    """Extract text from DOCX bytes."""
    try:
        from docx import Document
        doc = Document(io.BytesIO(file_bytes))
        return "\n".join(p.text for p in doc.paragraphs if p.text.strip())
    except Exception as e:
        logger.error(f"DOCX extraction failed: {e}")
        return ""


def extract_text_from_csv(file_bytes: bytes) -> str:
    """Convert CSV to readable text for embedding."""
    try:
        text = file_bytes.decode("utf-8", errors="replace")
        reader = csv.DictReader(io.StringIO(text))
        rows = []
        for row in reader:
            parts = [f"{k}: {v}" for k, v in row.items() if v]
            rows.append(" | ".join(parts))
        return "\n".join(rows)
    except Exception as e:
        logger.error(f"CSV extraction failed: {e}")
        return ""


def ocr_pdf(file_bytes: bytes) -> str:
    """OCR a scanned PDF using pytesseract."""
    try:
        from pdf2image import convert_from_bytes
        import pytesseract
        images = convert_from_bytes(file_bytes)
        return "\n\n".join(pytesseract.image_to_string(img) for img in images)
    except Exception as e:
        logger.warning(f"OCR failed (non-critical): {e}")
        return ""


async def process_document(
    file_bytes: bytes,
    file_name: str,
    document_id: str,
    client_namespace: str,
    ai_service,
    vector_service,
) -> dict:
    """
    Full pipeline: extract → chunk → embed → upsert.
    Returns {"chunk_count": int, "page_count": int, "status": str}
    """
    ext = Path(file_name).suffix.lower()
    page_count = 0
    full_text = ""

    if ext == ".pdf":
        full_text, page_count = extract_text_from_pdf(file_bytes)
        if not full_text.strip():
            full_text = ocr_pdf(file_bytes)
    elif ext == ".docx":
        full_text = extract_text_from_docx(file_bytes)
    elif ext == ".csv":
        full_text = extract_text_from_csv(file_bytes)
    else:
        full_text = file_bytes.decode("utf-8", errors="replace")

    if not full_text.strip():
        return {"chunk_count": 0, "page_count": page_count, "status": "failed"}

    # Chunk
    raw_chunks = _chunk_text(full_text)
    chunks = [{"text": c, "page": 0, "chunk_idx": i} for i, c in enumerate(raw_chunks)]

    # Embed in batches of 100
    all_embeddings = []
    batch_size = 100
    for i in range(0, len(chunks), batch_size):
        batch_texts = [c["text"] for c in chunks[i : i + batch_size]]
        embeddings = await ai_service.embed(batch_texts)
        all_embeddings.extend(embeddings)

    # Upsert
    await vector_service.upsert_chunks(
        namespace=client_namespace,
        document_id=document_id,
        chunks=chunks,
        embeddings=all_embeddings,
    )

    return {
        "chunk_count": len(chunks),
        "page_count": page_count,
        "status": "indexed",
    }
