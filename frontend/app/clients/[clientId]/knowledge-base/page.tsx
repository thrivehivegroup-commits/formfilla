"use client";

import { useState } from "react";
import { Header } from "@/components/layout/Header";
import { UploadZone } from "@/components/knowledge-base/UploadZone";
import { DocumentList } from "@/components/knowledge-base/DocumentList";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import {
  Brain,
  StickyNote,
  X,
  ChevronRight,
  Database,
} from "lucide-react";
import type { KBDocument } from "@/lib/types";

// Demo seed
const SEED_DOCS: KBDocument[] = [
  {
    id: "d1",
    client_id: "1",
    name: "2023 Tax Return.pdf",
    file_type: "pdf",
    size_bytes: 2_450_000,
    page_count: 18,
    status: "indexed",
    uploaded_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(),
    indexed_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3 + 5000).toISOString(),
    chunk_count: 142,
  },
  {
    id: "d2",
    client_id: "1",
    name: "W-9 Blank Form.pdf",
    file_type: "pdf",
    size_bytes: 320_000,
    page_count: 2,
    status: "indexed",
    uploaded_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    chunk_count: 14,
  },
  {
    id: "d3",
    client_id: "1",
    name: "vendor_contracts.csv",
    file_type: "csv",
    size_bytes: 58_000,
    status: "indexing",
    uploaded_at: new Date(Date.now() - 1000 * 60 * 10).toISOString(),
  },
  {
    id: "d4",
    client_id: "1",
    name: "Interview Notes — March 2024",
    file_type: "note",
    size_bytes: 4_200,
    status: "indexed",
    uploaded_at: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
    chunk_count: 6,
  },
];

export default function KnowledgeBasePage({
  params,
}: {
  params: { clientId: string };
}) {
  const [docs, setDocs] = useState<KBDocument[]>(SEED_DOCS);
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteContent, setNoteContent] = useState("");
  const [noteTitle, setNoteTitle] = useState("");

  const handleUpload = async (file: File, onProgress: (pct: number) => void) => {
    // Simulate upload + indexing
    for (let i = 0; i <= 100; i += 10) {
      await new Promise((r) => setTimeout(r, 80));
      onProgress(i);
    }
    const newDoc: KBDocument = {
      id: String(Date.now()),
      client_id: params.clientId,
      name: file.name,
      file_type: file.name.endsWith(".pdf")
        ? "pdf"
        : file.name.endsWith(".csv")
        ? "csv"
        : file.name.endsWith(".docx")
        ? "docx"
        : "txt",
      size_bytes: file.size,
      status: "indexed",
      uploaded_at: new Date().toISOString(),
      chunk_count: Math.floor(Math.random() * 80) + 10,
    };
    setDocs((prev) => [newDoc, ...prev]);
  };

  const handleDelete = (id: string) => setDocs((prev) => prev.filter((d) => d.id !== id));

  const handleReindex = (id: string) =>
    setDocs((prev) =>
      prev.map((d) => (d.id === id ? { ...d, status: "indexing" } : d))
    );

  const handleAddNote = () => {
    if (!noteContent.trim()) return;
    const newDoc: KBDocument = {
      id: String(Date.now()),
      client_id: params.clientId,
      name: noteTitle.trim() || `Note — ${new Date().toLocaleDateString()}`,
      file_type: "note",
      size_bytes: noteContent.length,
      status: "indexed",
      uploaded_at: new Date().toISOString(),
      chunk_count: Math.ceil(noteContent.split(" ").length / 50),
    };
    setDocs((prev) => [newDoc, ...prev]);
    setNoteContent("");
    setNoteTitle("");
    setNoteOpen(false);
  };

  const indexedCount = docs.filter((d) => d.status === "indexed").length;
  const totalChunks = docs.reduce((s, d) => s + (d.chunk_count ?? 0), 0);

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <Header
        title="Knowledge Base"
        subtitle="Ingest documents to build the client's AI knowledge source"
        actions={
          <Button
            variant="secondary"
            icon={<StickyNote className="h-4 w-4" />}
            onClick={() => setNoteOpen(true)}
          >
            Add Note
          </Button>
        }
      />

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* KB Stats */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "Documents", value: docs.length, icon: <Database className="h-4 w-4 text-brand-400" /> },
            { label: "Indexed", value: indexedCount, icon: <Brain className="h-4 w-4 text-emerald-400" /> },
            { label: "Total Chunks", value: totalChunks, icon: <ChevronRight className="h-4 w-4 text-purple-400" /> },
          ].map((s) => (
            <div key={s.label} className="rounded-xl border border-surface-border bg-surface-card p-4 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-surface-elevated">
                {s.icon}
              </div>
              <div>
                <p className="text-xl font-bold text-zinc-100">{s.value}</p>
                <p className="text-xs text-zinc-500">{s.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Upload Zone */}
        <Card>
          <CardHeader>
            <h2 className="text-sm font-semibold text-zinc-200">Upload Documents</h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Supported: PDF, DOCX, CSV, TXT — up to 50MB
            </p>
          </CardHeader>
          <CardBody>
            <UploadZone onUpload={handleUpload} />
          </CardBody>
        </Card>

        {/* Note Panel */}
        {noteOpen && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-zinc-200">Paste Note or Transcript</h2>
                <button
                  onClick={() => setNoteOpen(false)}
                  className="text-zinc-500 hover:text-zinc-300"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </CardHeader>
            <CardBody className="space-y-3">
              <input
                type="text"
                placeholder="Note title (optional)"
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                className="w-full rounded-lg border border-surface-border bg-surface-elevated px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-brand-500/50"
              />
              <textarea
                rows={8}
                placeholder="Paste interview notes, extracted text, or any relevant content here..."
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                className="w-full rounded-lg border border-surface-border bg-surface-elevated px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-brand-500/50 resize-none font-mono leading-relaxed"
              />
              <div className="flex justify-between items-center">
                <span className="text-xs text-zinc-600">
                  {noteContent.split(/\s+/).filter(Boolean).length} words
                </span>
                <div className="flex gap-2">
                  <Button variant="ghost" onClick={() => setNoteOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleAddNote} disabled={!noteContent.trim()}>
                    Index Note
                  </Button>
                </div>
              </div>
            </CardBody>
          </Card>
        )}

        {/* Document list */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-zinc-200">Source Documents</h2>
                <p className="text-xs text-zinc-500 mt-0.5">
                  {docs.length} sources in knowledge base
                </p>
              </div>
              <Badge variant="info">{totalChunks} chunks embedded</Badge>
            </div>
          </CardHeader>
          <CardBody>
            <DocumentList
              documents={docs}
              onDelete={handleDelete}
              onReindex={handleReindex}
            />
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
