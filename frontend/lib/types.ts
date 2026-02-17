// ─── Client ────────────────────────────────────────────────────────────────

export interface Client {
  id: string;
  name: string;
  description?: string;
  industry?: string;
  avatar_color: string;
  document_count: number;
  last_activity: string;
  created_at: string;
  status: "active" | "archived";
}

export interface CreateClientPayload {
  name: string;
  description?: string;
  industry?: string;
}

// ─── Document / Knowledge Base ─────────────────────────────────────────────

export type DocumentStatus = "indexing" | "indexed" | "failed" | "draft";

export interface KBDocument {
  id: string;
  client_id: string;
  name: string;
  file_type: "pdf" | "docx" | "csv" | "txt" | "note";
  size_bytes: number;
  page_count?: number;
  status: DocumentStatus;
  uploaded_at: string;
  indexed_at?: string;
  chunk_count?: number;
}

// ─── Chat ──────────────────────────────────────────────────────────────────

export interface ChatSource {
  document_id: string;
  document_name: string;
  page?: number;
  snippet: string;
  relevance_score: number;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: ChatSource[];
  created_at: string;
}

export interface ChatSession {
  id: string;
  client_id: string;
  title: string;
  messages: ChatMessage[];
  created_at: string;
}

// ─── Form Filler ───────────────────────────────────────────────────────────

export type ConfidenceLevel = "high" | "medium" | "low" | "empty";

export interface FormField {
  id: string;
  label: string;
  field_type: "text" | "date" | "checkbox" | "signature" | "number";
  page: number;
  bbox: { x: number; y: number; width: number; height: number };
  ai_value?: string;
  manual_value?: string;
  confidence: number;
  confidence_level: ConfidenceLevel;
  source?: ChatSource;
  is_required: boolean;
  is_edited: boolean;
}

export interface FormFillJob {
  id: string;
  client_id: string;
  form_name: string;
  form_url: string;
  status: "pending" | "processing" | "completed" | "failed";
  fields: FormField[];
  created_at: string;
  completed_at?: string;
  filled_form_url?: string;
}

// ─── Admin / Settings ──────────────────────────────────────────────────────

export interface Integration {
  id: string;
  name: string;
  provider: "google_cloud" | "openai" | "pinecone" | "aws_s3";
  is_configured: boolean;
  last_tested?: string;
}

export interface AdminSettings {
  openai_api_key?: string;
  pinecone_api_key?: string;
  pinecone_environment?: string;
  google_client_id?: string;
  google_client_secret?: string;
  google_api_key?: string;
  aws_access_key?: string;
  aws_secret_key?: string;
  aws_bucket?: string;
}
