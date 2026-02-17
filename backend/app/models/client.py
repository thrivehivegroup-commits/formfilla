"""SQLAlchemy ORM models for Clients and related entities."""

import uuid
from datetime import datetime
from sqlalchemy import String, DateTime, Integer, Text, Enum, ForeignKey, Boolean, Float, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID
from app.core.database import Base


def uuid_str() -> str:
    return str(uuid.uuid4())


class Client(Base):
    __tablename__ = "clients"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_str)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str | None] = mapped_column(Text)
    industry: Mapped[str | None] = mapped_column(String(100))
    avatar_color: Mapped[str] = mapped_column(String(100), default="from-blue-500 to-indigo-600")
    status: Mapped[str] = mapped_column(
        Enum("active", "archived", name="client_status"), default="active"
    )
    vector_namespace: Mapped[str] = mapped_column(String(255), unique=True)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow
    )
    last_activity: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    # Relationships
    documents: Mapped[list["Document"]] = relationship(
        "Document", back_populates="client", cascade="all, delete-orphan"
    )
    chat_sessions: Mapped[list["ChatSession"]] = relationship(
        "ChatSession", back_populates="client", cascade="all, delete-orphan"
    )
    form_jobs: Mapped[list["FormFillJob"]] = relationship(
        "FormFillJob", back_populates="client", cascade="all, delete-orphan"
    )


class Document(Base):
    __tablename__ = "documents"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_str)
    client_id: Mapped[str] = mapped_column(String(36), ForeignKey("clients.id", ondelete="CASCADE"))
    name: Mapped[str] = mapped_column(String(500), nullable=False)
    file_type: Mapped[str] = mapped_column(
        Enum("pdf", "docx", "csv", "txt", "note", name="file_type"), nullable=False
    )
    storage_key: Mapped[str | None] = mapped_column(String(1000))  # S3 key
    size_bytes: Mapped[int | None] = mapped_column(Integer)
    page_count: Mapped[int | None] = mapped_column(Integer)
    chunk_count: Mapped[int | None] = mapped_column(Integer)
    status: Mapped[str] = mapped_column(
        Enum("indexing", "indexed", "failed", "draft", name="doc_status"), default="indexing"
    )
    raw_text: Mapped[str | None] = mapped_column(Text)  # For notes
    error_message: Mapped[str | None] = mapped_column(Text)

    uploaded_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    indexed_at: Mapped[datetime | None] = mapped_column(DateTime)

    client: Mapped["Client"] = relationship("Client", back_populates="documents")


class ChatSession(Base):
    __tablename__ = "chat_sessions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_str)
    client_id: Mapped[str] = mapped_column(String(36), ForeignKey("clients.id", ondelete="CASCADE"))
    title: Mapped[str] = mapped_column(String(500), default="New Conversation")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    client: Mapped["Client"] = relationship("Client", back_populates="chat_sessions")
    messages: Mapped[list["ChatMessage"]] = relationship(
        "ChatMessage", back_populates="session", cascade="all, delete-orphan", order_by="ChatMessage.created_at"
    )


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_str)
    session_id: Mapped[str] = mapped_column(String(36), ForeignKey("chat_sessions.id", ondelete="CASCADE"))
    role: Mapped[str] = mapped_column(Enum("user", "assistant", name="message_role"))
    content: Mapped[str] = mapped_column(Text, nullable=False)
    sources: Mapped[dict | None] = mapped_column(JSON)  # Serialized ChatSource list
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    session: Mapped["ChatSession"] = relationship("ChatSession", back_populates="messages")


class FormFillJob(Base):
    __tablename__ = "form_fill_jobs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_str)
    client_id: Mapped[str] = mapped_column(String(36), ForeignKey("clients.id", ondelete="CASCADE"))
    form_name: Mapped[str] = mapped_column(String(500), nullable=False)
    form_storage_key: Mapped[str | None] = mapped_column(String(1000))
    filled_storage_key: Mapped[str | None] = mapped_column(String(1000))
    status: Mapped[str] = mapped_column(
        Enum("pending", "processing", "completed", "failed", name="job_status"), default="pending"
    )
    fields: Mapped[dict | None] = mapped_column(JSON)  # Serialized FormField list
    error_message: Mapped[str | None] = mapped_column(Text)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime)

    client: Mapped["Client"] = relationship("Client", back_populates="form_jobs")


class AdminSettings(Base):
    __tablename__ = "admin_settings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=1)
    # Encrypted at rest
    openai_api_key_enc: Mapped[str | None] = mapped_column(Text)
    openai_model: Mapped[str] = mapped_column(String(100), default="gpt-4o")
    pinecone_api_key_enc: Mapped[str | None] = mapped_column(Text)
    pinecone_environment: Mapped[str | None] = mapped_column(String(100))
    pinecone_index: Mapped[str | None] = mapped_column(String(100))
    google_client_id_enc: Mapped[str | None] = mapped_column(Text)
    google_client_secret_enc: Mapped[str | None] = mapped_column(Text)
    google_api_key_enc: Mapped[str | None] = mapped_column(Text)
    aws_access_key_enc: Mapped[str | None] = mapped_column(Text)
    aws_secret_key_enc: Mapped[str | None] = mapped_column(Text)
    aws_bucket: Mapped[str | None] = mapped_column(String(255))
    aws_region: Mapped[str] = mapped_column(String(50), default="us-east-1")
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow
    )
