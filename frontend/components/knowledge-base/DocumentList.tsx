"use client";

import {
  FileText,
  FileSpreadsheet,
  File,
  StickyNote,
  Trash2,
  RefreshCw,
  CheckCircle2,
  Clock,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { cn, formatBytes, formatDate, timeAgo } from "@/lib/utils";
import type { KBDocument, DocumentStatus } from "@/lib/types";

interface DocumentListProps {
  documents: KBDocument[];
  onDelete: (id: string) => void;
  onReindex: (id: string) => void;
}

function StatusBadge({ status }: { status: DocumentStatus }) {
  const map: Record<DocumentStatus, { variant: "success" | "info" | "error" | "outline"; label: string; dot?: boolean }> = {
    indexed: { variant: "success", label: "Indexed", dot: true },
    indexing: { variant: "info", label: "Processing", dot: true },
    draft: { variant: "outline", label: "Draft" },
    failed: { variant: "error", label: "Failed" },
  };
  const cfg = map[status];
  return (
    <Badge variant={cfg.variant} dot={cfg.dot}>
      {cfg.label}
    </Badge>
  );
}

function DocIcon({ type }: { type: KBDocument["file_type"] }) {
  const icons: Record<string, React.ReactNode> = {
    pdf: <FileText className="h-4 w-4 text-rose-400" />,
    csv: <FileSpreadsheet className="h-4 w-4 text-emerald-400" />,
    docx: <File className="h-4 w-4 text-brand-400" />,
    txt: <File className="h-4 w-4 text-zinc-400" />,
    note: <StickyNote className="h-4 w-4 text-amber-400" />,
  };
  return (
    <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-surface-elevated">
      {icons[type] ?? <File className="h-4 w-4 text-zinc-400" />}
    </div>
  );
}

export function DocumentList({ documents, onDelete, onReindex }: DocumentListProps) {
  if (documents.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-surface-border py-16 text-center">
        <File className="h-8 w-8 text-zinc-700" />
        <p className="text-sm text-zinc-500">No documents yet — upload files above.</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {documents.map((doc) => (
        <div
          key={doc.id}
          className="flex items-center gap-4 rounded-xl border border-surface-border bg-surface-card px-4 py-3 group hover:border-surface-elevated transition-colors"
        >
          <DocIcon type={doc.file_type} />

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-sm font-medium text-zinc-200 truncate">{doc.name}</p>
              <StatusBadge status={doc.status} />
            </div>
            <div className="flex items-center gap-3 mt-0.5 text-xs text-zinc-500">
              {doc.size_bytes && <span>{formatBytes(doc.size_bytes)}</span>}
              {doc.page_count && <span>{doc.page_count} pages</span>}
              {doc.chunk_count && <span>{doc.chunk_count} chunks</span>}
              <span title={formatDate(doc.uploaded_at)}>{timeAgo(doc.uploaded_at)}</span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            {doc.status === "failed" && (
              <button
                onClick={() => onReindex(doc.id)}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-500 hover:text-amber-400 hover:bg-amber-400/10 transition-colors"
                title="Retry indexing"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              onClick={() => onDelete(doc.id)}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-400/10 transition-colors"
              title="Delete document"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
