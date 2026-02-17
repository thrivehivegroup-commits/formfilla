"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from "lucide-react";
import type { FormField } from "@/lib/types";
import { cn, confidenceDot } from "@/lib/utils";

interface PDFViewerProps {
  formUrl?: string;
  fields: FormField[];
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  focusedField?: FormField | null;
}

/**
 * PDF Viewer — renders a visual mock of a W-9 form with field overlays.
 * In production, this would use react-pdf + PDF.js to render real PDFs.
 */
export function PDFViewer({
  fields,
  currentPage,
  totalPages,
  onPageChange,
  focusedField,
}: PDFViewerProps) {
  const [zoom, setZoom] = useState(100);

  const pageFields = fields.filter((f) => f.page === currentPage);

  return (
    <div className="flex flex-col h-full bg-zinc-900">
      {/* Toolbar */}
      <div className="flex flex-shrink-0 items-center justify-between border-b border-surface-border bg-surface-card px-4 py-2">
        {/* Page controls */}
        <div className="flex items-center gap-2">
          <button
            disabled={currentPage <= 1}
            onClick={() => onPageChange(currentPage - 1)}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-500 hover:bg-surface-elevated hover:text-zinc-300 disabled:opacity-30 transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-xs text-zinc-400">
            Page <span className="text-zinc-200 font-medium">{currentPage}</span> of {totalPages}
          </span>
          <button
            disabled={currentPage >= totalPages}
            onClick={() => onPageChange(currentPage + 1)}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-500 hover:bg-surface-elevated hover:text-zinc-300 disabled:opacity-30 transition-colors"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Zoom */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setZoom((z) => Math.max(50, z - 10))}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-500 hover:bg-surface-elevated hover:text-zinc-300 transition-colors"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="text-xs text-zinc-400 w-10 text-center">{zoom}%</span>
          <button
            onClick={() => setZoom((z) => Math.min(200, z + 10))}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-500 hover:bg-surface-elevated hover:text-zinc-300 transition-colors"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* PDF Canvas area */}
      <div className="flex-1 overflow-auto flex items-start justify-center p-6">
        <div
          className="relative bg-white shadow-2xl rounded-sm"
          style={{
            width: `${(612 * zoom) / 100}px`,
            minHeight: `${(792 * zoom) / 100}px`,
          }}
        >
          {/* Form content - W-9 mock */}
          <W9FormMock scale={zoom / 100} />

          {/* Field overlays */}
          {pageFields.map((field) => {
            const scale = zoom / 100;
            const isFocused = focusedField?.id === field.id;
            const value = field.manual_value ?? field.ai_value ?? "";

            return (
              <div
                key={field.id}
                className={cn(
                  "absolute border rounded transition-all pointer-events-none",
                  isFocused
                    ? "border-brand-500 shadow-[0_0_0_2px_rgba(59,130,246,0.3)] z-20"
                    : value
                    ? field.confidence_level === "high"
                      ? "border-emerald-400/60 bg-emerald-400/10"
                      : field.confidence_level === "medium"
                      ? "border-amber-400/60 bg-amber-400/10"
                      : "border-rose-400/60 bg-rose-400/10"
                    : "border-zinc-300/30 border-dashed"
                )}
                style={{
                  left: `${field.bbox.x * scale}px`,
                  top: `${field.bbox.y * scale}px`,
                  width: `${field.bbox.width * scale}px`,
                  height: `${field.bbox.height * scale}px`,
                }}
              >
                {value && (
                  <span
                    className="absolute inset-0 flex items-center px-1.5 text-zinc-900 truncate"
                    style={{ fontSize: `${10 * scale}px` }}
                  >
                    {value}
                  </span>
                )}
                {/* Confidence dot */}
                {value && (
                  <span
                    className={cn(
                      "absolute -top-1 -right-1 h-2 w-2 rounded-full border border-white",
                      confidenceDot(field.confidence_level)
                    )}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** Visual W-9 form mock rendered in pure HTML/CSS */
function W9FormMock({ scale }: { scale: number }) {
  const fs = (n: number) => `${n * scale}px`;

  return (
    <div className="text-black" style={{ fontFamily: "Arial, sans-serif", fontSize: fs(9), padding: fs(30) }}>
      {/* Header */}
      <div style={{ display: "flex", gap: fs(8), marginBottom: fs(12) }}>
        <div style={{ border: "2px solid black", padding: `${fs(4)} ${fs(8)}`, fontWeight: "bold", fontSize: fs(11) }}>
          W-9
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: "bold", fontSize: fs(12), textAlign: "center" }}>
            Request for Taxpayer Identification Number and Certification
          </div>
          <div style={{ textAlign: "center", fontSize: fs(8), color: "#555" }}>
            Department of the Treasury — Internal Revenue Service
          </div>
        </div>
        <div style={{ border: "1px solid black", padding: `${fs(4)} ${fs(8)}`, fontSize: fs(8) }}>
          OMB No. 1545-0003
        </div>
      </div>

      {/* Instruction line */}
      <div style={{ fontSize: fs(7.5), marginBottom: fs(8), color: "#333", fontStyle: "italic" }}>
        Go to www.irs.gov/FormW9 for instructions and the latest information.
      </div>

      {/* Form fields - visual lines */}
      {[
        { label: "1 Name (as shown on your income tax return). Name is required on this line.", height: fs(22) },
        { label: "2 Business name/disregarded entity name, if different from above", height: fs(22) },
      ].map((f, i) => (
        <div key={i} style={{ marginBottom: fs(8) }}>
          <div style={{ fontSize: fs(7.5), marginBottom: fs(2), color: "#333" }}>{f.label}</div>
          <div style={{ height: f.height, borderBottom: "1px solid black", backgroundColor: "#fafafa" }} />
        </div>
      ))}

      {/* Row: Entity type checkboxes */}
      <div style={{ border: "1px solid black", padding: fs(6), marginBottom: fs(8) }}>
        <div style={{ fontSize: fs(7.5), marginBottom: fs(4), fontWeight: "bold" }}>
          3 Federal tax classification of the person whose name is entered on line 1:
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: fs(10), fontSize: fs(7.5) }}>
          {["Individual/sole proprietor", "C Corporation", "S Corporation", "Partnership", "Trust/estate", "LLC", "Other"].map((t) => (
            <label key={t} style={{ display: "flex", alignItems: "center", gap: fs(3) }}>
              <div style={{ width: fs(9), height: fs(9), border: "1px solid black", flexShrink: 0 }} />
              {t}
            </label>
          ))}
        </div>
      </div>

      {/* Address */}
      <div style={{ display: "flex", gap: fs(8), marginBottom: fs(8) }}>
        <div style={{ flex: 2 }}>
          <div style={{ fontSize: fs(7.5), marginBottom: fs(2) }}>5 Address (number, street, and apt. or suite no.)</div>
          <div style={{ height: fs(22), borderBottom: "1px solid black", backgroundColor: "#fafafa" }} />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: fs(7.5), marginBottom: fs(2) }}>Requester's name and address (optional)</div>
          <div style={{ height: fs(22), borderBottom: "1px solid black", backgroundColor: "#fafafa" }} />
        </div>
      </div>

      <div style={{ marginBottom: fs(8) }}>
        <div style={{ fontSize: fs(7.5), marginBottom: fs(2) }}>6 City, state, and ZIP code</div>
        <div style={{ height: fs(22), borderBottom: "1px solid black", backgroundColor: "#fafafa" }} />
      </div>

      {/* Part I - TIN */}
      <div style={{ border: "2px solid black", padding: fs(8), marginBottom: fs(8) }}>
        <div style={{ fontWeight: "bold", fontSize: fs(9), marginBottom: fs(6) }}>
          Part I — Taxpayer Identification Number (TIN)
        </div>
        <div style={{ display: "flex", gap: fs(12) }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: fs(7.5), marginBottom: fs(4) }}>Social security number</div>
            <div style={{ display: "flex", alignItems: "center", gap: fs(4) }}>
              <div style={{ flex: 3, height: fs(22), border: "1px solid black", backgroundColor: "#fafafa" }} />
              <span>—</span>
              <div style={{ flex: 2, height: fs(22), border: "1px solid black", backgroundColor: "#fafafa" }} />
              <span>—</span>
              <div style={{ flex: 4, height: fs(22), border: "1px solid black", backgroundColor: "#fafafa" }} />
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", fontSize: fs(8), color: "#666" }}>OR</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: fs(7.5), marginBottom: fs(4) }}>Employer identification number</div>
            <div style={{ display: "flex", alignItems: "center", gap: fs(4) }}>
              <div style={{ flex: 2, height: fs(22), border: "1px solid black", backgroundColor: "#fafafa" }} />
              <span>—</span>
              <div style={{ flex: 7, height: fs(22), border: "1px solid black", backgroundColor: "#fafafa" }} />
            </div>
          </div>
        </div>
      </div>

      {/* Part II - Certification */}
      <div style={{ border: "2px solid black", padding: fs(8) }}>
        <div style={{ fontWeight: "bold", fontSize: fs(9), marginBottom: fs(4) }}>
          Part II — Certification
        </div>
        <div style={{ fontSize: fs(7), marginBottom: fs(8), color: "#333", lineHeight: 1.4 }}>
          Under penalties of perjury, I certify that: 1. The number shown on this form is my correct taxpayer identification number...
        </div>
        <div style={{ display: "flex", gap: fs(16) }}>
          <div style={{ flex: 3 }}>
            <div style={{ fontSize: fs(7.5), marginBottom: fs(2) }}>Signature of U.S. person ▶</div>
            <div style={{ height: fs(22), borderBottom: "1px solid black", backgroundColor: "#fafafa" }} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: fs(7.5), marginBottom: fs(2) }}>Date ▶</div>
            <div style={{ height: fs(22), borderBottom: "1px solid black", backgroundColor: "#fafafa" }} />
          </div>
        </div>
      </div>
    </div>
  );
}
