"use client";

import { useState } from "react";
import { Header } from "@/components/layout/Header";
import { PDFViewer } from "@/components/form-filler/PDFViewer";
import { FieldPanel } from "@/components/form-filler/FieldPanel";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import {
  Upload,
  Wand2,
  Download,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  RotateCcw,
} from "lucide-react";
import type { FormField, FormFillJob } from "@/lib/types";
import { scoreToLevel } from "@/lib/utils";
import { useDropzone } from "react-dropzone";

// ─── Seed demo data (W-9 form fields) ─────────────────────────────────────

const W9_FIELDS: FormField[] = [
  {
    id: "f1",
    label: "Name (Line 1)",
    field_type: "text",
    page: 1,
    bbox: { x: 30, y: 78, width: 330, height: 22 },
    ai_value: "ABC Corporation",
    confidence: 0.97,
    confidence_level: "high",
    is_required: true,
    is_edited: false,
    source: {
      document_id: "d1",
      document_name: "2023 Tax Return.pdf",
      page: 1,
      snippet: "Taxpayer Name: ABC Corporation. This is the legal entity name as registered with the IRS.",
      relevance_score: 0.97,
    },
  },
  {
    id: "f2",
    label: "Business Name / DBA (Line 2)",
    field_type: "text",
    page: 1,
    bbox: { x: 30, y: 122, width: 330, height: 22 },
    ai_value: "ABC Corp (DBA)",
    confidence: 0.72,
    confidence_level: "medium",
    is_required: false,
    is_edited: false,
    source: {
      document_id: "d3",
      document_name: "vendor_contracts.csv",
      snippet: "DBA Name: ABC Corp. Note: verify if this differs from legal name.",
      relevance_score: 0.72,
    },
  },
  {
    id: "f3",
    label: "Federal Tax Classification",
    field_type: "checkbox",
    page: 1,
    bbox: { x: 30, y: 168, width: 200, height: 60 },
    ai_value: "C Corporation",
    confidence: 0.89,
    confidence_level: "high",
    is_required: true,
    is_edited: false,
    source: {
      document_id: "d1",
      document_name: "2023 Tax Return.pdf",
      page: 1,
      snippet: "Entity Type: C Corporation. Federal Classification Code: 1120.",
      relevance_score: 0.89,
    },
  },
  {
    id: "f4",
    label: "Address (Line 5)",
    field_type: "text",
    page: 1,
    bbox: { x: 30, y: 268, width: 220, height: 22 },
    ai_value: "450 Park Avenue, Suite 1100",
    confidence: 0.95,
    confidence_level: "high",
    is_required: true,
    is_edited: false,
    source: {
      document_id: "d1",
      document_name: "2023 Tax Return.pdf",
      page: 1,
      snippet: "Mailing Address: 450 Park Avenue, Suite 1100, New York, NY 10022.",
      relevance_score: 0.95,
    },
  },
  {
    id: "f5",
    label: "City, State, ZIP (Line 6)",
    field_type: "text",
    page: 1,
    bbox: { x: 30, y: 314, width: 330, height: 22 },
    ai_value: "New York, NY 10022",
    confidence: 0.95,
    confidence_level: "high",
    is_required: true,
    is_edited: false,
    source: {
      document_id: "d1",
      document_name: "2023 Tax Return.pdf",
      page: 1,
      snippet: "City: New York. State: NY. ZIP: 10022.",
      relevance_score: 0.95,
    },
  },
  {
    id: "f6",
    label: "Employer Identification Number (EIN)",
    field_type: "text",
    page: 1,
    bbox: { x: 330, y: 430, width: 150, height: 22 },
    ai_value: "12-3456789",
    confidence: 0.98,
    confidence_level: "high",
    is_required: true,
    is_edited: false,
    source: {
      document_id: "d1",
      document_name: "2023 Tax Return.pdf",
      page: 1,
      snippet: "Employer Identification Number: 12-3456789. This is the federal EIN assigned by the IRS.",
      relevance_score: 0.98,
    },
  },
  {
    id: "f7",
    label: "Signature",
    field_type: "signature",
    page: 1,
    bbox: { x: 30, y: 540, width: 250, height: 22 },
    ai_value: "",
    confidence: 0,
    confidence_level: "empty",
    is_required: true,
    is_edited: false,
  },
  {
    id: "f8",
    label: "Date",
    field_type: "date",
    page: 1,
    bbox: { x: 290, y: 540, width: 100, height: 22 },
    ai_value: new Date().toLocaleDateString("en-US"),
    confidence: 0.61,
    confidence_level: "medium",
    is_required: true,
    is_edited: false,
  },
];

// ─── Form upload step ──────────────────────────────────────────────────────

function FormUploadStep({ onUpload }: { onUpload: () => void }) {
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { "application/pdf": [".pdf"] },
    onDrop: (files) => { if (files.length) onUpload(); },
  });

  return (
    <div className="flex flex-col items-center justify-center flex-1 gap-6">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-600/10">
        <FileText className="h-8 w-8 text-brand-400" />
      </div>
      <div className="text-center">
        <h2 className="text-xl font-semibold text-zinc-200">Upload a Blank Form</h2>
        <p className="mt-1 text-sm text-zinc-500 max-w-sm">
          Upload the blank PDF form you want the AI to fill out from the client's knowledge base.
        </p>
      </div>

      <div
        {...getRootProps()}
        className="flex flex-col items-center gap-4 rounded-2xl border-2 border-dashed border-surface-border p-12 text-center cursor-pointer hover:border-brand-500/50 hover:bg-surface-elevated/30 transition-all w-full max-w-md"
      >
        <input {...getInputProps()} />
        <Upload className={`h-8 w-8 ${isDragActive ? "text-brand-400" : "text-zinc-600"}`} />
        <div>
          <p className="text-sm font-medium text-zinc-300">
            {isDragActive ? "Drop the PDF here..." : "Drop your PDF form here"}
          </p>
          <p className="text-xs text-zinc-600 mt-1">or click to browse</p>
        </div>
        <Button variant="outline" size="sm">Choose File</Button>
      </div>

      {/* Quick demo */}
      <Button
        variant="secondary"
        icon={<Wand2 className="h-4 w-4" />}
        onClick={onUpload}
      >
        Demo: Load W-9 Form
      </Button>
    </div>
  );
}

// ─── Auto-fill processing ──────────────────────────────────────────────────

function ProcessingStep({ progress }: { progress: number }) {
  const stages = [
    { label: "Parsing PDF fields", done: progress > 20 },
    { label: "Embedding form context", done: progress > 45 },
    { label: "Querying knowledge base", done: progress > 70 },
    { label: "Mapping values to fields", done: progress > 90 },
  ];

  return (
    <div className="flex flex-col items-center justify-center flex-1 gap-8">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-600/10">
        <Loader2 className="h-8 w-8 text-brand-400 animate-spin" />
      </div>
      <div className="text-center">
        <h2 className="text-xl font-semibold text-zinc-200">AI Auto-Fill in Progress</h2>
        <p className="mt-1 text-sm text-zinc-500">
          Analyzing form fields and retrieving values from the knowledge base...
        </p>
      </div>

      <div className="w-full max-w-md space-y-3">
        <ProgressBar value={progress} showPercent color="brand" size="md" />
        <div className="space-y-2">
          {stages.map((stage) => (
            <div key={stage.label} className="flex items-center gap-3 text-sm">
              {stage.done ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-400 flex-shrink-0" />
              ) : progress > 0 ? (
                <Loader2 className="h-4 w-4 text-brand-400 flex-shrink-0 animate-spin" />
              ) : (
                <div className="h-4 w-4 rounded-full border border-surface-border flex-shrink-0" />
              )}
              <span className={stage.done ? "text-zinc-300" : "text-zinc-600"}>{stage.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────

type Stage = "upload" | "processing" | "workspace";

export default function FormFillerPage({ params }: { params: { clientId: string } }) {
  const [stage, setStage] = useState<Stage>("upload");
  const [progress, setProgress] = useState(0);
  const [fields, setFields] = useState<FormField[]>(W9_FIELDS);
  const [currentPage, setCurrentPage] = useState(1);
  const [focusedField, setFocusedField] = useState<FormField | null>(null);

  const handleUpload = async () => {
    setStage("processing");
    setProgress(0);

    // Simulate processing
    for (const target of [10, 25, 50, 75, 90, 100]) {
      await new Promise((r) => setTimeout(r, 400));
      setProgress(target);
    }

    await new Promise((r) => setTimeout(r, 300));
    setStage("workspace");
  };

  const handleFieldUpdate = (fieldId: string, value: string) => {
    setFields((prev) =>
      prev.map((f) =>
        f.id === fieldId
          ? { ...f, manual_value: value, is_edited: true, confidence_level: "medium" }
          : f
      )
    );
  };

  const handleExport = () => {
    // In production: call formsApi.exportPdf(clientId, jobId)
    alert("In production, this downloads the completed PDF. Integration with backend required.");
  };

  const highCount = fields.filter((f) => f.confidence_level === "high").length;
  const reviewCount = fields.filter(
    (f) => f.confidence_level === "medium" || f.confidence_level === "low"
  ).length;
  const filledPct = Math.round(
    (fields.filter((f) => (f.manual_value ?? f.ai_value ?? "") !== "").length / fields.length) * 100
  );

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <Header
        title="Form Filler Workspace"
        subtitle={stage === "workspace" ? "W-9 Form — Auto-Fill Complete" : "Upload a blank form to begin"}
        actions={
          stage === "workspace" ? (
            <div className="flex items-center gap-3">
              <Badge variant="success">{highCount} high confidence</Badge>
              {reviewCount > 0 && (
                <Badge variant="warning">
                  <AlertTriangle className="h-3 w-3" />
                  {reviewCount} need review
                </Badge>
              )}
              <Button
                variant="secondary"
                size="sm"
                icon={<RotateCcw className="h-4 w-4" />}
                onClick={() => { setStage("upload"); setFields(W9_FIELDS); }}
              >
                New Form
              </Button>
              <Button
                icon={<Download className="h-4 w-4" />}
                onClick={handleExport}
              >
                Export PDF
              </Button>
            </div>
          ) : null
        }
      />

      {stage === "upload" && (
        <div className="flex-1 overflow-y-auto p-6">
          <FormUploadStep onUpload={handleUpload} />
        </div>
      )}

      {stage === "processing" && (
        <div className="flex-1 overflow-y-auto p-6">
          <ProcessingStep progress={progress} />
        </div>
      )}

      {stage === "workspace" && (
        <div className="flex flex-1 overflow-hidden">
          {/* Left: PDF viewer */}
          <div className="flex-1 overflow-hidden border-r border-surface-border">
            {/* Fill progress bar */}
            <div className="flex-shrink-0 border-b border-surface-border bg-surface-card px-4 py-2">
              <ProgressBar
                value={filledPct}
                label={`${filledPct}% fields filled`}
                showPercent
                color={filledPct === 100 ? "emerald" : "brand"}
                size="md"
              />
            </div>
            <PDFViewer
              fields={fields}
              currentPage={currentPage}
              totalPages={2}
              onPageChange={setCurrentPage}
              focusedField={focusedField}
            />
          </div>

          {/* Right: Field panel */}
          <div className="w-80 flex-shrink-0 flex flex-col overflow-hidden bg-surface-card">
            <div className="flex-shrink-0 border-b border-surface-border px-4 py-3">
              <h3 className="text-sm font-semibold text-zinc-200">Extracted Fields</h3>
              <p className="text-xs text-zinc-500 mt-0.5">
                Click a field to highlight it in the form
              </p>
            </div>
            <div className="flex-1 overflow-hidden">
              <FieldPanel
                fields={fields}
                onFieldUpdate={handleFieldUpdate}
                onFieldFocus={setFocusedField}
                focusedField={focusedField}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
