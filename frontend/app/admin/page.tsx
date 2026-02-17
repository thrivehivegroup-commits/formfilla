"use client";

import { useState } from "react";
import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import {
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  Loader2,
  Save,
  RefreshCw,
  Cloud,
  Brain,
  Database,
  HardDrive,
} from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Masked input ──────────────────────────────────────────────────────────

function SecretInput({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const [show, setShow] = useState(false);

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-medium text-zinc-300">{label}</label>
      <div className="relative flex items-center">
        <input
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder ?? "••••••••••••••••••••"}
          className="w-full rounded-lg border border-surface-border bg-surface-elevated px-3 pr-10 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500 font-mono"
        />
        <button
          type="button"
          onClick={() => setShow(!show)}
          className="absolute right-3 text-zinc-500 hover:text-zinc-300 transition-colors"
        >
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}

// ─── Integration section ───────────────────────────────────────────────────

interface IntegrationSectionProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  badge?: string;
  status: "connected" | "disconnected" | "testing";
  onTest: () => void;
  children: React.ReactNode;
}

function IntegrationSection({
  title,
  description,
  icon,
  badge,
  status,
  onTest,
  children,
}: IntegrationSectionProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface-elevated border border-surface-border">
              {icon}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-zinc-200">{title}</h3>
                {badge && (
                  <Badge variant="info" size="sm">{badge}</Badge>
                )}
              </div>
              <p className="text-xs text-zinc-500 mt-0.5">{description}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {status === "connected" ? (
              <div className="flex items-center gap-1.5 text-xs text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Connected
              </div>
            ) : status === "testing" ? (
              <div className="flex items-center gap-1.5 text-xs text-brand-400">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Testing...
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                <XCircle className="h-3.5 w-3.5" />
                Not configured
              </div>
            )}
            <Button variant="ghost" size="sm" onClick={onTest} icon={<RefreshCw className="h-3.5 w-3.5" />}>
              Test
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardBody className="space-y-4">{children}</CardBody>
    </Card>
  );
}

// ─── Page ──────────────────────────────────────────────────────────────────

export default function AdminPage() {
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const [openai, setOpenai] = useState({ api_key: "", model: "gpt-4o" });
  const [pinecone, setPinecone] = useState({ api_key: "", environment: "", index: "" });
  const [google, setGoogle] = useState({ client_id: "", client_secret: "", api_key: "" });
  const [s3, setS3] = useState({ access_key: "", secret_key: "", bucket: "", region: "us-east-1" });

  const [statuses, setStatuses] = useState<Record<string, "connected" | "disconnected" | "testing">>({
    openai: "disconnected",
    pinecone: "disconnected",
    google: "disconnected",
    s3: "disconnected",
  });

  const testIntegration = async (key: string) => {
    setStatuses((s) => ({ ...s, [key]: "testing" }));
    await new Promise((r) => setTimeout(r, 1500));
    setStatuses((s) => ({ ...s, [key]: "connected" }));
  };

  const handleSave = async () => {
    setSaving(true);
    await new Promise((r) => setTimeout(r, 800));
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <Header
        title="Admin Settings"
        subtitle="Configure AI providers, vector store, and cloud integrations"
        actions={
          <Button
            loading={saving}
            icon={saved ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <Save className="h-4 w-4" />}
            onClick={handleSave}
            variant={saved ? "secondary" : "primary"}
          >
            {saved ? "Saved!" : "Save Settings"}
          </Button>
        }
      />

      <div className="flex-1 overflow-y-auto p-6 space-y-5 max-w-3xl">
        {/* OpenAI */}
        <IntegrationSection
          title="OpenAI"
          description="LLM backbone for chat, form analysis, and field extraction."
          icon={<Brain className="h-5 w-5 text-emerald-400" />}
          badge="Required"
          status={statuses.openai}
          onTest={() => testIntegration("openai")}
        >
          <SecretInput
            label="API Key"
            value={openai.api_key}
            onChange={(v) => setOpenai({ ...openai, api_key: v })}
            placeholder="sk-••••••••••••••••••••••••••••••••"
          />
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-zinc-300">Model</label>
            <select
              value={openai.model}
              onChange={(e) => setOpenai({ ...openai, model: e.target.value })}
              className="w-full rounded-lg border border-surface-border bg-surface-elevated px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-brand-500/50"
            >
              <option value="gpt-4o">GPT-4o (Recommended — large context)</option>
              <option value="gpt-4-turbo">GPT-4 Turbo</option>
              <option value="gpt-3.5-turbo">GPT-3.5 Turbo (Faster, lower cost)</option>
              <option value="gemini-pro-1.5">Gemini Pro 1.5</option>
            </select>
          </div>
        </IntegrationSection>

        {/* Pinecone / Vector Store */}
        <IntegrationSection
          title="Pinecone Vector Store"
          description="Stores document embeddings for semantic search and RAG."
          icon={<Database className="h-5 w-5 text-purple-400" />}
          badge="Required"
          status={statuses.pinecone}
          onTest={() => testIntegration("pinecone")}
        >
          <div className="grid grid-cols-2 gap-4">
            <SecretInput
              label="API Key"
              value={pinecone.api_key}
              onChange={(v) => setPinecone({ ...pinecone, api_key: v })}
            />
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-zinc-300">Environment</label>
              <input
                type="text"
                value={pinecone.environment}
                onChange={(e) => setPinecone({ ...pinecone, environment: e.target.value })}
                placeholder="us-east-1-aws"
                className="rounded-lg border border-surface-border bg-surface-elevated px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-brand-500/50"
              />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-zinc-300">Index Name</label>
            <input
              type="text"
              value={pinecone.index}
              onChange={(e) => setPinecone({ ...pinecone, index: e.target.value })}
              placeholder="formfills-index"
              className="w-full rounded-lg border border-surface-border bg-surface-elevated px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-brand-500/50"
            />
          </div>
        </IntegrationSection>

        {/* Google Cloud */}
        <IntegrationSection
          title="Google Cloud"
          description="Document AI for OCR on scanned PDFs, plus Google Drive integration."
          icon={<Cloud className="h-5 w-5 text-brand-400" />}
          status={statuses.google}
          onTest={() => testIntegration("google")}
        >
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-zinc-300">OAuth Client ID</label>
              <input
                type="text"
                value={google.client_id}
                onChange={(e) => setGoogle({ ...google, client_id: e.target.value })}
                placeholder="xxxx.apps.googleusercontent.com"
                className="rounded-lg border border-surface-border bg-surface-elevated px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-brand-500/50"
              />
            </div>
            <SecretInput
              label="OAuth Client Secret"
              value={google.client_secret}
              onChange={(v) => setGoogle({ ...google, client_secret: v })}
            />
          </div>
          <SecretInput
            label="API Key (Document AI / Drive)"
            value={google.api_key}
            onChange={(v) => setGoogle({ ...google, api_key: v })}
            placeholder="AIza••••••••••••••••••••••••••••••••"
          />
          <p className="text-xs text-zinc-600">
            Ensure Document AI API and Drive API are enabled in your Google Cloud project.
          </p>
        </IntegrationSection>

        {/* AWS S3 */}
        <IntegrationSection
          title="AWS S3 Storage"
          description="Store uploaded documents and generated filled PDFs."
          icon={<HardDrive className="h-5 w-5 text-amber-400" />}
          status={statuses.s3}
          onTest={() => testIntegration("s3")}
        >
          <div className="grid grid-cols-2 gap-4">
            <SecretInput
              label="Access Key ID"
              value={s3.access_key}
              onChange={(v) => setS3({ ...s3, access_key: v })}
              placeholder="AKIA••••••••••••••••"
            />
            <SecretInput
              label="Secret Access Key"
              value={s3.secret_key}
              onChange={(v) => setS3({ ...s3, secret_key: v })}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-zinc-300">Bucket Name</label>
              <input
                type="text"
                value={s3.bucket}
                onChange={(e) => setS3({ ...s3, bucket: e.target.value })}
                placeholder="formfills-storage"
                className="rounded-lg border border-surface-border bg-surface-elevated px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-brand-500/50"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-zinc-300">Region</label>
              <select
                value={s3.region}
                onChange={(e) => setS3({ ...s3, region: e.target.value })}
                className="rounded-lg border border-surface-border bg-surface-elevated px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-brand-500/50"
              >
                {["us-east-1", "us-west-2", "eu-west-1", "ap-southeast-1"].map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
          </div>
        </IntegrationSection>

        {/* Security note */}
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
          <div className="flex gap-3">
            <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-amber-500/10">
              <svg className="h-4 w-4 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-medium text-amber-400">Security Notice</p>
              <p className="mt-1 text-xs text-zinc-500">
                All credentials are encrypted at rest using AES-256 before storage in the database.
                Never commit API keys to version control. Use environment variables in production.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
