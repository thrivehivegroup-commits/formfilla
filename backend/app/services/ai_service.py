"""
AI service — orchestrates OpenAI calls for:
  1. Text embedding
  2. RAG chat with citation
  3. Form field extraction and mapping
"""

from __future__ import annotations
import json
import logging
from typing import Optional
from openai import AsyncOpenAI
from app.core.config import settings

logger = logging.getLogger(__name__)

CHAT_SYSTEM_PROMPT = """You are a precise document analysis assistant for Formfills.ai.
You answer questions using ONLY the provided context chunks from the client's knowledge base.
Always cite your sources clearly. If the answer is not in the context, say "I could not find that information in the available documents."

Format citations like: [Source: <document_name>, Page <page>]
"""

FORM_EXTRACTION_PROMPT = """You are a form field extraction specialist.
Given a PDF form's text content and a list of field labels, extract the value for each field from the provided knowledge base context.
Return a JSON array with this schema:
[
  {{
    "field_id": "<id>",
    "label": "<label>",
    "value": "<extracted_value_or_empty_string>",
    "confidence": <0.0-1.0>,
    "source_document": "<document_name_or_null>",
    "source_page": <page_number_or_null>,
    "source_snippet": "<relevant_excerpt_or_null>"
  }}
]
If you cannot find a value, set value to "" and confidence to 0.0.
"""


class AIService:
    def __init__(self, api_key: str = "", model: str = "gpt-4o"):
        key = api_key or settings.OPENAI_API_KEY
        self._client = AsyncOpenAI(api_key=key) if key else None
        self._model = model or settings.OPENAI_MODEL
        self._embedding_model = settings.OPENAI_EMBEDDING_MODEL

    def _ensure_client(self):
        if self._client is None:
            raise RuntimeError("OpenAI API key not configured")

    async def embed(self, texts: list[str]) -> list[list[float]]:
        """Generate embeddings for a list of texts."""
        self._ensure_client()
        response = await self._client.embeddings.create(
            model=self._embedding_model,
            input=texts,
        )
        return [item.embedding for item in response.data]

    async def chat_with_rag(
        self,
        user_query: str,
        context_chunks: list[dict],
        conversation_history: list[dict] | None = None,
    ) -> dict:
        """
        Generate a RAG answer from context chunks.
        Returns: {"answer": str, "sources": list[dict]}
        """
        self._ensure_client()

        # Build context block
        context_parts = []
        for i, chunk in enumerate(context_chunks):
            context_parts.append(
                f"[Chunk {i+1}] Document: {chunk.get('document_name', 'Unknown')} | "
                f"Page: {chunk.get('page', '?')} | Score: {chunk.get('score', 0):.2f}\n"
                f"{chunk['text']}"
            )
        context_text = "\n\n---\n\n".join(context_parts)

        messages = [{"role": "system", "content": CHAT_SYSTEM_PROMPT}]
        if conversation_history:
            messages.extend(conversation_history[-10:])  # Last 10 messages for context
        messages.append({
            "role": "user",
            "content": f"Context from knowledge base:\n\n{context_text}\n\nQuestion: {user_query}",
        })

        response = await self._client.chat.completions.create(
            model=self._model,
            messages=messages,
            temperature=0.1,
            max_tokens=1500,
        )
        answer = response.choices[0].message.content

        # Build source list (deduplicated by document)
        seen = set()
        sources = []
        for chunk in context_chunks:
            key = (chunk.get("document_id"), chunk.get("page"))
            if key not in seen:
                seen.add(key)
                sources.append({
                    "document_id": chunk.get("document_id", ""),
                    "document_name": chunk.get("document_name", "Unknown"),
                    "page": chunk.get("page"),
                    "snippet": chunk["text"][:300],
                    "relevance_score": chunk.get("score", 0.0),
                })

        return {"answer": answer, "sources": sources}

    async def extract_form_fields(
        self,
        form_text: str,
        field_definitions: list[dict],
        knowledge_chunks: list[dict],
    ) -> list[dict]:
        """
        Map form fields to values from the knowledge base.
        field_definitions: [{"id": str, "label": str, "field_type": str}]
        Returns field list with ai_value, confidence, source info.
        """
        self._ensure_client()

        context = "\n\n".join(
            f"[{c.get('document_name','Doc')}, p.{c.get('page','?')}]: {c['text']}"
            for c in knowledge_chunks
        )
        fields_json = json.dumps(field_definitions, indent=2)

        prompt = (
            f"{FORM_EXTRACTION_PROMPT}\n\n"
            f"Form fields to fill:\n{fields_json}\n\n"
            f"Knowledge base context:\n{context}"
        )

        response = await self._client.chat.completions.create(
            model=self._model,
            messages=[{"role": "user", "content": prompt}],
            temperature=0,
            response_format={"type": "json_object"},
            max_tokens=3000,
        )

        try:
            result = json.loads(response.choices[0].message.content)
            return result if isinstance(result, list) else result.get("fields", [])
        except (json.JSONDecodeError, KeyError):
            logger.error("Failed to parse form extraction response")
            return []

    async def analyze_pdf_structure(self, pdf_text: str) -> list[dict]:
        """
        Analyze a blank form's text to identify field labels and their context.
        Returns a list of detected field definitions.
        """
        self._ensure_client()

        response = await self._client.chat.completions.create(
            model=self._model,
            messages=[{
                "role": "user",
                "content": (
                    "Analyze this form text and identify all fillable fields. "
                    "Return a JSON array of field objects with: id, label, field_type (text/date/checkbox/signature/number), "
                    "page (integer), is_required (boolean).\n\n"
                    f"Form text:\n{pdf_text[:8000]}"
                ),
            }],
            temperature=0,
            response_format={"type": "json_object"},
            max_tokens=2000,
        )

        try:
            result = json.loads(response.choices[0].message.content)
            return result if isinstance(result, list) else result.get("fields", [])
        except (json.JSONDecodeError, KeyError):
            return []
