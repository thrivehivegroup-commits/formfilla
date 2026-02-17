# Formfills.ai — AI-Powered Client Knowledge & Form Automation

A multi-tenant SaaS platform that lets professional service firms manage client data as a knowledge base and automatically fill complex PDF forms using AI.

## Architecture

```
formfilla/
├── frontend/          # Next.js 14 + Tailwind CSS (App Router)
│   ├── app/
│   │   ├── dashboard/         # Client Selector (landing page)
│   │   ├── clients/[clientId]/
│   │   │   ├── knowledge-base/  # Document ingestion & indexing
│   │   │   ├── chat/            # Smart Chat (RAG interface)
│   │   │   └── form-filler/     # Form Filler Workspace
│   │   └── admin/              # Admin Settings & Integrations
│   ├── components/
│   │   ├── ui/                # Shared: Button, Badge, Card, Modal, Input
│   │   ├── layout/            # Sidebar, Header
│   │   ├── dashboard/         # ClientCard, AddClientModal
│   │   ├── knowledge-base/    # UploadZone, DocumentList
│   │   ├── chat/              # MessageBubble, SourceSidebar
│   │   └── form-filler/       # PDFViewer, FieldPanel, ConfidenceBadge
│   └── lib/
│       ├── types.ts            # Full TypeScript type definitions
│       ├── api.ts              # Axios API client (all endpoints)
│       └── utils.ts            # Formatting, color, confidence helpers
│
├── backend/           # Python FastAPI
│   ├── main.py                # App entry point, startup, CORS
│   ├── app/
│   │   ├── core/
│   │   │   ├── config.py      # Pydantic settings (env-driven)
│   │   │   ├── database.py    # Async SQLAlchemy engine
│   │   │   └── security.py    # Fernet encryption for API keys
│   │   ├── models/
│   │   │   └── client.py      # ORM: Client, Document, Chat, FormFillJob, AdminSettings
│   │   ├── schemas/
│   │   │   └── client.py      # Pydantic request/response models
│   │   ├── api/routes/
│   │   │   ├── clients.py     # CRUD for client workspaces
│   │   │   ├── documents.py   # Upload, OCR, index pipeline
│   │   │   ├── chat.py        # RAG chat with citations
│   │   │   ├── forms.py       # Form upload, auto-fill, export PDF
│   │   │   └── admin.py       # Settings CRUD, integration testing
│   │   ├── services/
│   │   │   ├── ai_service.py        # OpenAI: embed, RAG chat, form extraction
│   │   │   ├── vector_service.py    # Pinecone: upsert, query, delete
│   │   │   └── document_service.py  # PDF/DOCX/CSV extraction, OCR, chunking
│   │   └── lib/utils.py
│   └── alembic/               # Database migrations
│
└── docker/
    ├── docker-compose.yml
    ├── Dockerfile.backend
    └── Dockerfile.frontend
```

## Quick Start

### Prerequisites
- Node.js 20+
- Python 3.12+
- PostgreSQL 16+
- OpenAI API key
- Pinecone account (for vector store)

### 1. Backend

```bash
cd backend
cp .env.example .env
# Fill in your API keys in .env

python -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# Run database migrations
alembic upgrade head

# Start server
uvicorn main:app --reload --port 8000
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
# Opens at http://localhost:3000
```

### 3. Docker (all-in-one)

```bash
cd docker
docker-compose up --build
```

## User Flow

1. **Dashboard** — Create a client workspace (e.g., "ABC Corporation")
2. **Knowledge Base** — Upload 2023 Tax Return PDF, paste interview notes, add CSV data
3. **Smart Chat** — Ask "What is the EIN?" → AI answers with citation: "Found in Tax Return.pdf, page 1"
4. **Form Filler** — Upload blank W-9 → AI maps client data to fields with confidence scores → Review + Export

## Key Technical Decisions

| Concern | Choice | Reason |
|---|---|---|
| LLM | GPT-4o | 128k context for large form analysis |
| Embeddings | text-embedding-3-small | Cost-efficient, 1536 dims |
| Vector Store | Pinecone | Per-client namespacing for data isolation |
| OCR | pytesseract + pdfplumber | Handles both digital and scanned PDFs |
| Encryption | Fernet (AES-128) | Secure API key storage in DB |
| Database | PostgreSQL + SQLAlchemy async | ACID compliance, async-native |

## API Endpoints

```
GET    /api/v1/clients                        List all clients
POST   /api/v1/clients                        Create client
GET    /api/v1/clients/{id}                   Get client
PATCH  /api/v1/clients/{id}                   Update client
DELETE /api/v1/clients/{id}                   Delete client

GET    /api/v1/clients/{id}/documents         List documents
POST   /api/v1/clients/{id}/documents/upload  Upload + index file
POST   /api/v1/clients/{id}/documents/note    Add text note
DELETE /api/v1/clients/{id}/documents/{docId} Delete document

POST   /api/v1/clients/{id}/chat/sessions     New chat session
POST   /api/v1/clients/{id}/chat/sessions/{sid}/messages  RAG query

POST   /api/v1/clients/{id}/forms/upload      Upload blank form → auto-fill
PATCH  /api/v1/clients/{id}/forms/{jid}/fields/{fid}  Manual override
POST   /api/v1/clients/{id}/forms/{jid}/export  Download filled PDF

GET    /api/v1/admin/settings                 Get masked settings
PATCH  /api/v1/admin/settings                 Update encrypted settings
POST   /api/v1/admin/integrations/{p}/test    Test connection
```

## Environment Variables

See `backend/.env.example` for the full list. Required for full functionality:
- `OPENAI_API_KEY` — LLM and embeddings
- `PINECONE_API_KEY` + `PINECONE_ENVIRONMENT` — vector store
- `DATABASE_URL` — PostgreSQL connection string
- `ENCRYPTION_KEY` — Fernet key for encrypting stored credentials
