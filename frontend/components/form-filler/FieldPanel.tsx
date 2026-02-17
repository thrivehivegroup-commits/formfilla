"use client";

import { useState } from "react";
import { Edit2, Check, X, FileText, ChevronDown, ChevronUp } from "lucide-react";
import { ConfidenceBadge } from "./ConfidenceBadge";
import { cn, confidenceDot, scoreToLevel } from "@/lib/utils";
import type { FormField } from "@/lib/types";

interface FieldPanelProps {
  fields: FormField[];
  onFieldUpdate: (fieldId: string, value: string) => void;
  onFieldFocus: (field: FormField | null) => void;
  focusedField?: FormField | null;
}

export function FieldPanel({ fields, onFieldUpdate, onFieldFocus, focusedField }: FieldPanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [expandedSource, setExpandedSource] = useState<string | null>(null);

  const startEdit = (field: FormField) => {
    setEditingId(field.id);
    setEditValue(field.manual_value ?? field.ai_value ?? "");
  };

  const commitEdit = (fieldId: string) => {
    onFieldUpdate(fieldId, editValue);
    setEditingId(null);
  };

  const cancelEdit = () => setEditingId(null);

  // Group by page
  const byPage = fields.reduce<Record<number, FormField[]>>((acc, f) => {
    (acc[f.page] = acc[f.page] || []).push(f);
    return acc;
  }, {});

  const highCount = fields.filter((f) => f.confidence_level === "high").length;
  const reviewCount = fields.filter((f) => f.confidence_level === "medium" || f.confidence_level === "low").length;
  const emptyCount = fields.filter((f) => f.confidence_level === "empty").length;

  return (
    <div className="flex flex-col h-full">
      {/* Summary bar */}
      <div className="flex-shrink-0 border-b border-surface-border px-4 py-3">
        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span className="text-zinc-400">{highCount} high</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            <span className="text-zinc-400">{reviewCount} review</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-zinc-500" />
            <span className="text-zinc-400">{emptyCount} empty</span>
          </div>
          <span className="ml-auto text-zinc-600">{fields.length} total fields</span>
        </div>

        {/* Overall progress bar */}
        <div className="mt-2 flex h-1.5 rounded-full overflow-hidden bg-surface-border gap-px">
          <div
            className="bg-emerald-500 transition-all"
            style={{ width: `${(highCount / fields.length) * 100}%` }}
          />
          <div
            className="bg-amber-500 transition-all"
            style={{ width: `${(reviewCount / fields.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Field list */}
      <div className="flex-1 overflow-y-auto">
        {Object.entries(byPage).map(([page, pageFields]) => (
          <div key={page}>
            <div className="sticky top-0 bg-surface-card border-b border-surface-border px-4 py-2">
              <span className="text-[10px] font-semibold uppercase tracking-widest text-zinc-600">
                Page {page}
              </span>
            </div>

            {pageFields.map((field) => {
              const value = field.manual_value ?? field.ai_value ?? "";
              const isEditing = editingId === field.id;
              const isFocused = focusedField?.id === field.id;
              const hasSource = !!field.source;

              return (
                <div
                  key={field.id}
                  onClick={() => onFieldFocus(field)}
                  className={cn(
                    "border-b border-surface-border/50 px-4 py-3 transition-colors cursor-pointer",
                    isFocused
                      ? "bg-brand-500/5 border-l-2 border-l-brand-500"
                      : "hover:bg-surface-elevated/50"
                  )}
                >
                  {/* Field header */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <ConfidenceBadge
                        level={field.confidence_level}
                        compact
                      />
                      <span className="text-xs font-medium text-zinc-300 truncate">
                        {field.label}
                        {field.is_required && (
                          <span className="ml-1 text-rose-500">*</span>
                        )}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <ConfidenceBadge
                        level={field.confidence_level}
                        score={field.confidence}
                      />
                      {!isEditing && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            startEdit(field);
                          }}
                          className="flex h-5 w-5 items-center justify-center rounded text-zinc-600 hover:text-zinc-300 hover:bg-surface-elevated transition-colors"
                        >
                          <Edit2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Value */}
                  {isEditing ? (
                    <div
                      className="mt-2 flex items-center gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        autoFocus
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") commitEdit(field.id);
                          if (e.key === "Escape") cancelEdit();
                        }}
                        className="flex-1 rounded-lg border border-brand-500/50 bg-surface-elevated px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none focus:ring-1 focus:ring-brand-500"
                      />
                      <button
                        onClick={() => commitEdit(field.id)}
                        className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={cancelEdit}
                        className="flex h-6 w-6 items-center justify-center rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500/20"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="mt-1.5">
                      {value ? (
                        <p
                          className={cn(
                            "text-xs leading-relaxed",
                            field.is_edited ? "text-amber-300" : "text-zinc-300"
                          )}
                        >
                          {value}
                          {field.is_edited && (
                            <span className="ml-1.5 text-[9px] text-amber-500/70">(edited)</span>
                          )}
                        </p>
                      ) : (
                        <p className="text-xs italic text-zinc-600">No value found</p>
                      )}
                    </div>
                  )}

                  {/* Source citation */}
                  {hasSource && !isEditing && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setExpandedSource(expandedSource === field.id ? null : field.id);
                      }}
                      className="mt-2 flex items-center gap-1.5 text-[10px] text-zinc-600 hover:text-zinc-400 transition-colors"
                    >
                      <FileText className="h-3 w-3" />
                      <span className="truncate max-w-[160px]">{field.source!.document_name}</span>
                      {field.source!.page && <span>p.{field.source!.page}</span>}
                      {expandedSource === field.id ? (
                        <ChevronUp className="h-3 w-3" />
                      ) : (
                        <ChevronDown className="h-3 w-3" />
                      )}
                    </button>
                  )}

                  {expandedSource === field.id && field.source && (
                    <div className="mt-1.5 rounded-lg bg-surface-elevated border border-surface-border p-2">
                      <p className="text-[10px] text-zinc-500 leading-relaxed line-clamp-3">
                        "{field.source.snippet}"
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
