"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Building2 } from "lucide-react";
import type { CreateClientPayload } from "@/lib/types";

const INDUSTRIES = [
  "Legal Services",
  "Accounting & Tax",
  "Healthcare",
  "Real Estate",
  "Finance & Banking",
  "Technology",
  "Consulting",
  "Insurance",
  "Manufacturing",
  "Other",
];

interface AddClientModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateClientPayload) => Promise<void>;
}

export function AddClientModal({ open, onClose, onSubmit }: AddClientModalProps) {
  const [form, setForm] = useState<CreateClientPayload>({
    name: "",
    description: "",
    industry: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) { setError("Client name is required."); return; }
    setLoading(true);
    setError("");
    try {
      await onSubmit(form);
      setForm({ name: "", description: "", industry: "" });
      onClose();
    } catch {
      setError("Failed to create client. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New Client Workspace"
      description="Create an isolated knowledge base for a client."
      size="md"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          label="Client Name *"
          placeholder="e.g. ABC Corporation"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          icon={<Building2 className="h-4 w-4" />}
          error={error}
          autoFocus
        />

        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-zinc-300">Industry</label>
          <select
            value={form.industry}
            onChange={(e) => setForm({ ...form, industry: e.target.value })}
            className="w-full rounded-lg border border-surface-border bg-surface-card px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500"
          >
            <option value="">Select industry...</option>
            {INDUSTRIES.map((i) => (
              <option key={i} value={i}>{i}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-zinc-300">Description</label>
          <textarea
            rows={3}
            placeholder="Brief description of this client's documents and use case..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full rounded-lg border border-surface-border bg-surface-card px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500 resize-none"
          />
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Button variant="ghost" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={loading}>
            Create Workspace
          </Button>
        </div>
      </form>
    </Modal>
  );
}
