"use client";

import { Bell, Search } from "lucide-react";
import { useState } from "react";

interface HeaderProps {
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

export function Header({ title, subtitle, actions }: HeaderProps) {
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <header className="flex h-16 items-center justify-between gap-4 border-b border-surface-border bg-surface-card px-6">
      {/* Left: title */}
      <div className="flex flex-col">
        {title && <h1 className="text-sm font-semibold text-zinc-100">{title}</h1>}
        {subtitle && <p className="text-xs text-zinc-500">{subtitle}</p>}
      </div>

      {/* Right: actions */}
      <div className="flex items-center gap-2">
        {actions}
        <button
          onClick={() => setSearchOpen(!searchOpen)}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-surface-elevated hover:text-zinc-300 transition-colors"
        >
          <Search className="h-4 w-4" />
        </button>
        <button className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-surface-elevated hover:text-zinc-300 transition-colors relative">
          <Bell className="h-4 w-4" />
          <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-brand-500" />
        </button>
        {/* Avatar */}
        <div className="h-8 w-8 rounded-full bg-brand-gradient flex items-center justify-center text-xs font-bold text-white">
          U
        </div>
      </div>
    </header>
  );
}
