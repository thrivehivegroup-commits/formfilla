"""
Vector store service — wraps Pinecone for embedding storage and similarity search.
Namespaced per client so each client's knowledge is isolated.
"""

from __future__ import annotations
import logging
from typing import Optional
from tenacity import retry, stop_after_attempt, wait_exponential

logger = logging.getLogger(__name__)


class VectorService:
    """Facade over Pinecone. Lazy-initialised so the app boots without credentials."""

    def __init__(self, api_key: str = "", environment: str = "", index_name: str = ""):
        self._api_key = api_key
        self._environment = environment
        self._index_name = index_name
        self._index = None

    def _ensure_index(self):
        if self._index is not None:
            return
        if not self._api_key:
            raise RuntimeError("Pinecone API key not configured")
        try:
            from pinecone import Pinecone, ServerlessSpec
            pc = Pinecone(api_key=self._api_key)
            if self._index_name not in pc.list_indexes().names():
                pc.create_index(
                    name=self._index_name,
                    dimension=1536,  # text-embedding-3-small
                    metric="cosine",
                    spec=ServerlessSpec(cloud="aws", region="us-east-1"),
                )
            self._index = pc.Index(self._index_name)
        except ImportError:
            raise RuntimeError("pinecone-client is not installed")

    @retry(stop=stop_after_attempt(3), wait=wait_exponential(min=1, max=4))
    async def upsert_chunks(
        self,
        namespace: str,
        document_id: str,
        chunks: list[dict],  # [{"text": str, "page": int, "chunk_idx": int}]
        embeddings: list[list[float]],
    ) -> int:
        """Upsert chunk embeddings into Pinecone namespace."""
        self._ensure_index()
        vectors = [
            {
                "id": f"{document_id}::{i}",
                "values": emb,
                "metadata": {
                    "document_id": document_id,
                    "text": chunk["text"],
                    "page": chunk.get("page", 0),
                    "chunk_idx": i,
                },
            }
            for i, (chunk, emb) in enumerate(zip(chunks, embeddings))
        ]
        self._index.upsert(vectors=vectors, namespace=namespace)
        return len(vectors)

    @retry(stop=stop_after_attempt(3), wait=wait_exponential(min=1, max=4))
    async def query(
        self,
        namespace: str,
        query_embedding: list[float],
        top_k: int = 5,
    ) -> list[dict]:
        """Return top-k relevant chunks for a query embedding."""
        self._ensure_index()
        results = self._index.query(
            vector=query_embedding,
            top_k=top_k,
            namespace=namespace,
            include_metadata=True,
        )
        return [
            {
                "document_id": m.metadata.get("document_id", ""),
                "text": m.metadata.get("text", ""),
                "page": int(m.metadata.get("page", 0)),
                "score": m.score,
            }
            for m in results.matches
        ]

    async def delete_document(self, namespace: str, document_id: str) -> None:
        """Delete all vectors for a document from the namespace."""
        self._ensure_index()
        self._index.delete(
            filter={"document_id": {"$eq": document_id}},
            namespace=namespace,
        )

    async def delete_namespace(self, namespace: str) -> None:
        """Delete all vectors for a client namespace (on client deletion)."""
        self._ensure_index()
        self._index.delete(delete_all=True, namespace=namespace)
