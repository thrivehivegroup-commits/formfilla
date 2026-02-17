"""Pydantic schemas for request/response validation."""

from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional, List, Literal


# ─── Client ────────────────────────────────────────────────────────────────

class ClientCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    industry: Optional[str] = None


class ClientUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = None
    industry: Optional[str] = None
    status: Optional[Literal["active", "archived"]] = None


class ClientOut(BaseModel):
    id: str
    name: str
    description: Optional[str]
    industry: Optional[str]
    avatar_color: str
    document_count: int = 0
    last_activity: datetime
    created_at: datetime
    status: str

    class Config:
        from_attributes = True


# ─── Document ──────────────────────────────────────────────────────────────

class DocumentOut(BaseModel):
    id: str
    client_id: str
    name: str
    file_type: str
    size_bytes: Optional[int]
    page_count: Optional[int]
    chunk_count: Optional[int]
    status: str
    uploaded_at: datetime
    indexed_at: Optional[datetime]

    class Config:
        from_attributes = True


class NoteCreate(BaseModel):
    content: str = Field(..., min_length=1)
    title: Optional[str] = None


# ─── Chat ──────────────────────────────────────────────────────────────────

class ChatSourceOut(BaseModel):
    document_id: str
    document_name: str
    page: Optional[int]
    snippet: str
    relevance_score: float


class ChatMessageCreate(BaseModel):
    content: str = Field(..., min_length=1, max_length=10000)


class ChatMessageOut(BaseModel):
    id: str
    role: str
    content: str
    sources: Optional[List[ChatSourceOut]]
    created_at: datetime

    class Config:
        from_attributes = True


class ChatSessionOut(BaseModel):
    id: str
    client_id: str
    title: str
    messages: List[ChatMessageOut] = []
    created_at: datetime

    class Config:
        from_attributes = True


# ─── Form Filler ───────────────────────────────────────────────────────────

class BboxSchema(BaseModel):
    x: float
    y: float
    width: float
    height: float


class FormFieldOut(BaseModel):
    id: str
    label: str
    field_type: str
    page: int
    bbox: BboxSchema
    ai_value: Optional[str]
    manual_value: Optional[str]
    confidence: float
    confidence_level: str
    source: Optional[ChatSourceOut]
    is_required: bool
    is_edited: bool


class FormFieldUpdate(BaseModel):
    manual_value: str


class FormFillJobOut(BaseModel):
    id: str
    client_id: str
    form_name: str
    status: str
    fields: Optional[List[FormFieldOut]]
    created_at: datetime
    completed_at: Optional[datetime]
    filled_form_url: Optional[str] = None

    class Config:
        from_attributes = True


# ─── Admin ─────────────────────────────────────────────────────────────────

class AdminSettingsUpdate(BaseModel):
    openai_api_key: Optional[str] = None
    openai_model: Optional[str] = None
    pinecone_api_key: Optional[str] = None
    pinecone_environment: Optional[str] = None
    pinecone_index: Optional[str] = None
    google_client_id: Optional[str] = None
    google_client_secret: Optional[str] = None
    google_api_key: Optional[str] = None
    aws_access_key: Optional[str] = None
    aws_secret_key: Optional[str] = None
    aws_bucket: Optional[str] = None
    aws_region: Optional[str] = None


class AdminSettingsOut(BaseModel):
    openai_api_key: Optional[str]       # Masked
    openai_model: str
    pinecone_environment: Optional[str]
    pinecone_index: Optional[str]
    google_client_id: Optional[str]
    aws_bucket: Optional[str]
    aws_region: str
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True


class IntegrationTestResult(BaseModel):
    success: bool
    message: str
