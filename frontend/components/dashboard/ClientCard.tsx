"use client";

import { useRouter } from "next/navigation";
import { FileText, Clock, MoreHorizontal, Trash2, Edit2, Archive } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { cn, initials, timeAgo } from "@/lib/utils";
import type { Client } from "@/lib/types";
import { useState } from "react";

interface ClientCardProps {
  client: Client;
  onDelete: (id: string) => void;
  onEdit: (client: Client) => void;
}

export function ClientCard({ client, onDelete, onEdit }: ClientCardProps) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleNavigate = () => {
    router.push(`/clients/${client.id}/knowledge-base`);
  };

  return (
    <div
      className={cn(
        "group relative rounded-xl border bg-surface-card p-5",
        "cursor-pointer transition-all duration-200",
        "hover:border-brand-500/40 hover:bg-surface-elevated hover:shadow-lg hover:shadow-brand-600/5",
        client.status === "archived"
          ? "border-surface-border opacity-60"
          : "border-surface-border"
      )}
      onClick={handleNavigate}
    >
      {/* Top row */}
      <div className="flex items-start justify-between gap-3">
        {/* Avatar + Name */}
        <div className="flex items-center gap-3">
          <div
            className={cn(
              "flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white shadow-lg",
              `bg-gradient-to-br ${client.avatar_color}`
            )}
          >
            {initials(client.name)}
          </div>
          <div>
            <h3 className="font-semibold text-zinc-100 leading-tight">{client.name}</h3>
            {client.industry && (
              <p className="text-xs text-zinc-500 mt-0.5">{client.industry}</p>
            )}
          </div>
        </div>

        {/* Menu */}
        <div className="relative" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-600 opacity-0 group-hover:opacity-100 hover:bg-surface-elevated hover:text-zinc-400 transition-all"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>

          {menuOpen && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setMenuOpen(false)}
              />
              <div className="absolute right-0 top-8 z-20 min-w-[160px] rounded-xl border border-surface-border bg-surface-elevated shadow-xl py-1 animate-fade-in">
                <MenuItem
                  icon={<Edit2 className="h-3.5 w-3.5" />}
                  label="Edit Client"
                  onClick={() => { onEdit(client); setMenuOpen(false); }}
                />
                <MenuItem
                  icon={<Archive className="h-3.5 w-3.5" />}
                  label="Archive"
                  onClick={() => setMenuOpen(false)}
                />
                <div className="my-1 h-px bg-surface-border" />
                <MenuItem
                  icon={<Trash2 className="h-3.5 w-3.5" />}
                  label="Delete"
                  danger
                  onClick={() => { onDelete(client.id); setMenuOpen(false); }}
                />
              </div>
            </>
          )}
        </div>
      </div>

      {/* Description */}
      {client.description && (
        <p className="mt-3 text-xs text-zinc-500 leading-relaxed line-clamp-2">
          {client.description}
        </p>
      )}

      {/* Stats */}
      <div className="mt-4 flex items-center gap-4">
        <div className="flex items-center gap-1.5 text-xs text-zinc-500">
          <FileText className="h-3.5 w-3.5" />
          <span>{client.document_count} docs</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-zinc-500">
          <Clock className="h-3.5 w-3.5" />
          <span>{timeAgo(client.last_activity)}</span>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-4 flex items-center justify-between">
        <Badge
          variant={client.status === "active" ? "success" : "outline"}
          dot={client.status === "active"}
        >
          {client.status === "active" ? "Active" : "Archived"}
        </Badge>

        {/* Subtle CTA that appears on hover */}
        <span className="text-xs text-brand-500 opacity-0 group-hover:opacity-100 transition-opacity">
          Open workspace →
        </span>
      </div>

      {/* Gradient accent line */}
      <div className="absolute bottom-0 left-0 right-0 h-0.5 rounded-b-xl bg-brand-gradient opacity-0 group-hover:opacity-100 transition-opacity" />
    </div>
  );
}

function MenuItem({
  icon,
  label,
  danger,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  danger?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-2 px-3 py-2 text-xs font-medium transition-colors",
        danger
          ? "text-rose-400 hover:bg-rose-500/10"
          : "text-zinc-300 hover:bg-surface-border"
      )}
    >
      {icon}
      {label}
    </button>
  );
}
