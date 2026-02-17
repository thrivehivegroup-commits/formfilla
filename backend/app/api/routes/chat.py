"""Smart Chat (RAG) endpoints."""

import uuid
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.core.config import settings
from app.models.client import Client, ChatSession, ChatMessage, Document
from app.schemas.client import ChatMessageCreate, ChatMessageOut, ChatSessionOut
from app.services.ai_service import AIService
from app.services.vector_service import VectorService

router = APIRouter(prefix="/clients/{client_id}/chat", tags=["Chat"])

ai_svc = AIService()
vector_svc = VectorService(
    api_key=settings.PINECONE_API_KEY,
    environment=settings.PINECONE_ENVIRONMENT,
    index_name=settings.PINECONE_INDEX,
)


@router.get("/sessions", response_model=list[ChatSessionOut])
async def list_sessions(client_id: str, db: AsyncSession = Depends(get_db)):
    await _require_client(client_id, db)
    result = await db.execute(
        select(ChatSession).where(ChatSession.client_id == client_id).order_by(ChatSession.created_at.desc())
    )
    return result.scalars().all()


@router.post("/sessions", response_model=ChatSessionOut, status_code=201)
async def create_session(client_id: str, db: AsyncSession = Depends(get_db)):
    await _require_client(client_id, db)
    session = ChatSession(id=str(uuid.uuid4()), client_id=client_id)
    db.add(session)
    await db.flush()
    return session


@router.get("/sessions/{session_id}", response_model=ChatSessionOut)
async def get_session(client_id: str, session_id: str, db: AsyncSession = Depends(get_db)):
    session = await _get_session(client_id, session_id, db)
    return session


@router.post("/sessions/{session_id}/messages", response_model=ChatMessageOut, status_code=201)
async def send_message(
    client_id: str,
    session_id: str,
    payload: ChatMessageCreate,
    db: AsyncSession = Depends(get_db),
):
    client = await _require_client(client_id, db)
    chat_session = await _get_session(client_id, session_id, db)

    # Save user message
    user_msg = ChatMessage(
        id=str(uuid.uuid4()),
        session_id=session_id,
        role="user",
        content=payload.content,
    )
    db.add(user_msg)
    await db.flush()

    # Build conversation history for context
    history = [
        {"role": m.role, "content": m.content}
        for m in chat_session.messages
        if m.id != user_msg.id
    ]

    # Embed the query
    query_embeddings = await ai_svc.embed([payload.content])
    query_vec = query_embeddings[0]

    # Retrieve relevant chunks from vector store
    raw_chunks = await vector_svc.query(
        namespace=client.vector_namespace,
        query_embedding=query_vec,
        top_k=6,
    )

    # Enrich chunks with document names
    chunks_with_names = []
    for chunk in raw_chunks:
        doc_result = await db.execute(select(Document).where(Document.id == chunk["document_id"]))
        doc = doc_result.scalar_one_or_none()
        chunks_with_names.append({
            **chunk,
            "document_name": doc.name if doc else "Unknown",
        })

    # Generate AI answer
    ai_result = await ai_svc.chat_with_rag(
        user_query=payload.content,
        context_chunks=chunks_with_names,
        conversation_history=history,
    )

    # Update session title from first message
    if len(chat_session.messages) <= 1:
        chat_session.title = payload.content[:60]

    # Save assistant message
    assistant_msg = ChatMessage(
        id=str(uuid.uuid4()),
        session_id=session_id,
        role="assistant",
        content=ai_result["answer"],
        sources=ai_result["sources"],
    )
    db.add(assistant_msg)

    # Update client last_activity
    client.last_activity = datetime.utcnow()

    return ChatMessageOut(
        id=assistant_msg.id,
        role=assistant_msg.role,
        content=assistant_msg.content,
        sources=ai_result["sources"],
        created_at=assistant_msg.created_at,
    )


async def _require_client(client_id: str, db: AsyncSession) -> Client:
    result = await db.execute(select(Client).where(Client.id == client_id))
    client = result.scalar_one_or_none()
    if not client:
        raise HTTPException(404, "Client not found")
    return client


async def _get_session(client_id: str, session_id: str, db: AsyncSession) -> ChatSession:
    result = await db.execute(
        select(ChatSession).where(ChatSession.id == session_id, ChatSession.client_id == client_id)
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(404, "Chat session not found")
    return session
