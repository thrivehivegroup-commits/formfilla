"use client";

import { FileText, X, Quote } from "lucide-react";
import type { ChatSource } from "@/lib/types";
import { cn } from "@/lib/utils";

interface SourceSidebarProps {
  sources: ChatSource[];
  onClose?: () => void;
}

export function SourceSidebar({ sources, onClose }: SourceSidebarProps) {
  if (sources.length === 0) return null;

  return (
    <div className="flex flex-col w-72 flex-shrink-0 border-l border-surface-border bg-surface-card">
      <div className="flex items-center justify-between p-4 border-b border-surface-border">
        <div>
          <h3 className="text-sm font-semibold text-zinc-200">Context Sources</h3>
          <p className="text-xs text-zinc-500 mt-0.5">{sources.length} references used</p>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="text-zinc-500 hover:text-zinc-300 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {sources.map((src, i) => (
          <div
            key={i}
            className="rounded-xl border border-surface-border bg-surface-elevated p-3 space-y-2"
          >
            {/* Document ref */}
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-500/10">
                <FileText className="h-3.5 w-3.5 text-rose-400" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-zinc-200 truncate">
                  {src.document_name}
                </p>
                {src.page && (
                  <p className="text-[10px] text-zinc-500">Page {src.page}</p>
                )}
              </div>
            </div>

            {/* Snippet */}
            <div className="relative pl-3 border-l-2 border-brand-500/50">
              <Quote className="absolute -top-1 -left-1 h-3 w-3 text-brand-500/50" />
              <p className="text-xs text-zinc-400 leading-relaxed line-clamp-4">
                {src.snippet}
              </p>
            </div>

            {/* Relevance */}
            <div className="flex items-center gap-2">
              <div className="flex-1 h-1 rounded-full bg-surface-border overflow-hidden">
                <div
                  className={cn(
                    "h-full rounded-full",
                    src.relevance_score >= 0.8
                      ? "bg-emerald-500"
                      : src.relevance_score >= 0.6
                      ? "bg-amber-500"
                      : "bg-rose-500"
                  )}
                  style={{ width: `${src.relevance_score * 100}%` }}
                />
              </div>
              <span className="text-[10px] text-zinc-500">
                {Math.round(src.relevance_score * 100)}% match
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
