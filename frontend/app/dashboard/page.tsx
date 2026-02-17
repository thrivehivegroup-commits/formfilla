"use client";

import { useState } from "react";
import { Header } from "@/components/layout/Header";
import { ClientCard } from "@/components/dashboard/ClientCard";
import { AddClientModal } from "@/components/dashboard/AddClientModal";
import { Button } from "@/components/ui/Button";
import {
  Plus,
  Search,
  Grid3X3,
  List,
  Users,
  FileText,
  Zap,
  TrendingUp,
} from "lucide-react";
import type { Client, CreateClientPayload } from "@/lib/types";
import { pickAvatarColor } from "@/lib/utils";

// ─── Demo seed data ────────────────────────────────────────────────────────

const SEED_CLIENTS: Client[] = [
  {
    id: "1",
    name: "ABC Corporation",
    industry: "Legal Services",
    description: "Annual compliance forms, tax returns, and vendor contracts.",
    avatar_color: "from-blue-500 to-indigo-600",
    document_count: 14,
    last_activity: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30).toISOString(),
    status: "active",
  },
  {
    id: "2",
    name: "Global Tech Inc.",
    industry: "Technology",
    description: "Patent filings, employment records, and IP licensing docs.",
    avatar_color: "from-purple-500 to-pink-600",
    document_count: 8,
    last_activity: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 14).toISOString(),
    status: "active",
  },
  {
    id: "3",
    name: "Design Studio",
    industry: "Consulting",
    description: "Client proposals, SOW documents, and NDA agreements.",
    avatar_color: "from-emerald-500 to-teal-600",
    document_count: 5,
    last_activity: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7).toISOString(),
    status: "active",
  },
  {
    id: "4",
    name: "Meridian Health",
    industry: "Healthcare",
    description: "HIPAA forms, insurance claims, and patient intake records.",
    avatar_color: "from-rose-500 to-pink-600",
    document_count: 22,
    last_activity: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 60).toISOString(),
    status: "active",
  },
];

// ─── Stats summary ─────────────────────────────────────────────────────────

function StatsBar({ clients }: { clients: Client[] }) {
  const totalDocs = clients.reduce((s, c) => s + c.document_count, 0);
  const activeClients = clients.filter((c) => c.status === "active").length;

  const stats = [
    { label: "Total Clients", value: clients.length, icon: <Users className="h-4 w-4 text-brand-400" /> },
    { label: "Documents Indexed", value: totalDocs, icon: <FileText className="h-4 w-4 text-emerald-400" /> },
    { label: "Active Workspaces", value: activeClients, icon: <Zap className="h-4 w-4 text-amber-400" /> },
    { label: "Forms Filled", value: 37, icon: <TrendingUp className="h-4 w-4 text-purple-400" /> },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {stats.map((s) => (
        <div
          key={s.label}
          className="rounded-xl border border-surface-border bg-surface-card p-4"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-500 font-medium">{s.label}</span>
            {s.icon}
          </div>
          <p className="mt-2 text-2xl font-bold text-zinc-100">{s.value}</p>
        </div>
      ))}
    </div>
  );
}

// ─── Page ──────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const [clients, setClients] = useState<Client[]>(SEED_CLIENTS);
  const [addOpen, setAddOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Client | null>(null);
  const [search, setSearch] = useState("");
  const [view, setView] = useState<"grid" | "list">("grid");

  const filtered = clients.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      (c.industry ?? "").toLowerCase().includes(search.toLowerCase())
  );

  const handleAdd = async (payload: CreateClientPayload) => {
    const newClient: Client = {
      id: String(Date.now()),
      name: payload.name,
      description: payload.description,
      industry: payload.industry,
      avatar_color: pickAvatarColor(payload.name),
      document_count: 0,
      last_activity: new Date().toISOString(),
      created_at: new Date().toISOString(),
      status: "active",
    };
    setClients((prev) => [newClient, ...prev]);
  };

  const handleDelete = (id: string) => {
    setClients((prev) => prev.filter((c) => c.id !== id));
  };

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <Header
        title="Client Workspaces"
        subtitle="Select a workspace to manage knowledge and fill forms"
        actions={
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => setAddOpen(true)}>
            New Client
          </Button>
        }
      />

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Stats */}
        <StatsBar clients={clients} />

        {/* Toolbar */}
        <div className="flex items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
            <input
              type="text"
              placeholder="Search clients..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-surface-border bg-surface-card pl-9 pr-4 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500"
            />
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-surface-border bg-surface-card p-1">
            <button
              onClick={() => setView("grid")}
              className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors ${
                view === "grid" ? "bg-brand-600 text-white" : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              <Grid3X3 className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setView("list")}
              className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors ${
                view === "list" ? "bg-brand-600 text-white" : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>

          <span className="text-xs text-zinc-500">{filtered.length} clients</span>
        </div>

        {/* Client Grid / List */}
        {filtered.length === 0 ? (
          <EmptyState onAdd={() => setAddOpen(true)} />
        ) : view === "grid" ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((client) => (
              <ClientCard
                key={client.id}
                client={client}
                onDelete={handleDelete}
                onEdit={setEditTarget}
              />
            ))}
            {/* Ghost add card */}
            <button
              onClick={() => setAddOpen(true)}
              className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-surface-border p-8 text-zinc-600 transition-colors hover:border-brand-500/40 hover:text-brand-400 min-h-[180px]"
            >
              <Plus className="h-6 w-6" />
              <span className="text-sm font-medium">Add Client</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {filtered.map((client) => (
              <ClientListRow key={client.id} client={client} onDelete={handleDelete} />
            ))}
          </div>
        )}
      </div>

      <AddClientModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSubmit={handleAdd}
      />
    </div>
  );
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-surface-border py-20 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-600/10">
        <Users className="h-8 w-8 text-brand-400" />
      </div>
      <div>
        <h3 className="font-semibold text-zinc-300">No clients yet</h3>
        <p className="mt-1 text-sm text-zinc-600">
          Create your first client workspace to get started.
        </p>
      </div>
      <Button icon={<Plus className="h-4 w-4" />} onClick={onAdd}>
        Create First Client
      </Button>
    </div>
  );
}

function ClientListRow({
  client,
  onDelete,
}: {
  client: Client;
  onDelete: (id: string) => void;
}) {
  const { useRouter } = require("next/navigation");
  const router = useRouter();

  return (
    <div
      onClick={() => router.push(`/clients/${client.id}/knowledge-base`)}
      className="flex items-center gap-4 rounded-xl border border-surface-border bg-surface-card px-5 py-3 cursor-pointer hover:border-brand-500/40 hover:bg-surface-elevated transition-all"
    >
      <div
        className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white bg-gradient-to-br ${client.avatar_color}`}
      >
        {client.name.slice(0, 2).toUpperCase()}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-zinc-200 truncate">{client.name}</p>
        <p className="text-xs text-zinc-500">{client.industry}</p>
      </div>
      <div className="flex items-center gap-6 text-xs text-zinc-500">
        <span>{client.document_count} docs</span>
        <span className="hidden sm:block">Active</span>
      </div>
    </div>
  );
}
