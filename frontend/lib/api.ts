import axios from "axios";
import type {
  Client,
  CreateClientPayload,
  KBDocument,
  ChatMessage,
  ChatSession,
  FormFillJob,
  FormField,
  AdminSettings,
} from "./types";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export const api = axios.create({
  baseURL: `${BASE_URL}/api/v1`,
  headers: { "Content-Type": "application/json" },
  timeout: 60000,
});

// ─── Clients ───────────────────────────────────────────────────────────────

export const clientsApi = {
  list: (): Promise<Client[]> =>
    api.get("/clients").then((r) => r.data),

  get: (id: string): Promise<Client> =>
    api.get(`/clients/${id}`).then((r) => r.data),

  create: (payload: CreateClientPayload): Promise<Client> =>
    api.post("/clients", payload).then((r) => r.data),

  update: (id: string, payload: Partial<CreateClientPayload>): Promise<Client> =>
    api.patch(`/clients/${id}`, payload).then((r) => r.data),

  delete: (id: string): Promise<void> =>
    api.delete(`/clients/${id}`).then((r) => r.data),
};

// ─── Knowledge Base ────────────────────────────────────────────────────────

export const documentsApi = {
  list: (clientId: string): Promise<KBDocument[]> =>
    api.get(`/clients/${clientId}/documents`).then((r) => r.data),

  upload: (clientId: string, file: File, onProgress?: (pct: number) => void): Promise<KBDocument> => {
    const form = new FormData();
    form.append("file", file);
    return api
      .post(`/clients/${clientId}/documents/upload`, form, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (e) => {
          if (onProgress && e.total) onProgress(Math.round((e.loaded * 100) / e.total));
        },
      })
      .then((r) => r.data);
  },

  addNote: (clientId: string, content: string, title?: string): Promise<KBDocument> =>
    api.post(`/clients/${clientId}/documents/note`, { content, title }).then((r) => r.data),

  delete: (clientId: string, docId: string): Promise<void> =>
    api.delete(`/clients/${clientId}/documents/${docId}`).then((r) => r.data),

  reindex: (clientId: string, docId: string): Promise<KBDocument> =>
    api.post(`/clients/${clientId}/documents/${docId}/reindex`).then((r) => r.data),
};

// ─── Chat ──────────────────────────────────────────────────────────────────

export const chatApi = {
  listSessions: (clientId: string): Promise<ChatSession[]> =>
    api.get(`/clients/${clientId}/chat/sessions`).then((r) => r.data),

  getSession: (clientId: string, sessionId: string): Promise<ChatSession> =>
    api.get(`/clients/${clientId}/chat/sessions/${sessionId}`).then((r) => r.data),

  createSession: (clientId: string): Promise<ChatSession> =>
    api.post(`/clients/${clientId}/chat/sessions`).then((r) => r.data),

  sendMessage: (
    clientId: string,
    sessionId: string,
    content: string
  ): Promise<ChatMessage> =>
    api
      .post(`/clients/${clientId}/chat/sessions/${sessionId}/messages`, { content })
      .then((r) => r.data),
};

// ─── Form Filler ───────────────────────────────────────────────────────────

export const formsApi = {
  listJobs: (clientId: string): Promise<FormFillJob[]> =>
    api.get(`/clients/${clientId}/forms`).then((r) => r.data),

  getJob: (clientId: string, jobId: string): Promise<FormFillJob> =>
    api.get(`/clients/${clientId}/forms/${jobId}`).then((r) => r.data),

  uploadAndAnalyze: (clientId: string, file: File): Promise<FormFillJob> => {
    const form = new FormData();
    form.append("file", file);
    return api
      .post(`/clients/${clientId}/forms/upload`, form, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },

  updateField: (
    clientId: string,
    jobId: string,
    fieldId: string,
    value: string
  ): Promise<FormField> =>
    api
      .patch(`/clients/${clientId}/forms/${jobId}/fields/${fieldId}`, { manual_value: value })
      .then((r) => r.data),

  exportPdf: (clientId: string, jobId: string): Promise<Blob> =>
    api
      .post(`/clients/${clientId}/forms/${jobId}/export`, {}, { responseType: "blob" })
      .then((r) => r.data),
};

// ─── Admin ─────────────────────────────────────────────────────────────────

export const adminApi = {
  getSettings: (): Promise<AdminSettings> =>
    api.get("/admin/settings").then((r) => r.data),

  updateSettings: (settings: Partial<AdminSettings>): Promise<AdminSettings> =>
    api.patch("/admin/settings", settings).then((r) => r.data),

  testIntegration: (provider: string): Promise<{ success: boolean; message: string }> =>
    api.post(`/admin/integrations/${provider}/test`).then((r) => r.data),
};
