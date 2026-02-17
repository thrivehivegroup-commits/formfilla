"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Brain,
  MessageSquare,
  FileText,
  Settings,
  Zap,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  exact?: boolean;
}

const topNav: NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: <LayoutDashboard className="h-4 w-4" />,
    exact: true,
  },
];

function ClientNav({ clientId }: { clientId?: string }) {
  if (!clientId) return null;
  const items: NavItem[] = [
    {
      label: "Knowledge Base",
      href: `/clients/${clientId}/knowledge-base`,
      icon: <Brain className="h-4 w-4" />,
    },
    {
      label: "Smart Chat",
      href: `/clients/${clientId}/chat`,
      icon: <MessageSquare className="h-4 w-4" />,
    },
    {
      label: "Form Filler",
      href: `/clients/${clientId}/form-filler`,
      icon: <FileText className="h-4 w-4" />,
    },
  ];
  return items;
}

export function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  // Extract clientId from path
  const clientMatch = pathname.match(/\/clients\/([^/]+)/);
  const clientId = clientMatch?.[1];
  const clientNav = ClientNav({ clientId }) as NavItem[] | null;

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);

  return (
    <aside
      className={cn(
        "relative flex flex-col border-r border-surface-border bg-surface-card",
        "transition-all duration-300 ease-in-out flex-shrink-0",
        collapsed ? "w-16" : "w-60"
      )}
    >
      {/* Logo */}
      <div className="flex h-16 items-center gap-3 px-4 border-b border-surface-border">
        <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-brand-gradient">
          <Zap className="h-4 w-4 text-white" />
        </div>
        {!collapsed && (
          <span className="font-semibold text-zinc-100 tracking-tight">
            Formfills<span className="text-brand-400">.ai</span>
          </span>
        )}
      </div>

      {/* Nav */}
      <nav className="flex flex-col gap-1 p-2 flex-1">
        {/* Global nav */}
        {topNav.map((item) => (
          <NavLink key={item.href} item={item} active={isActive(item.href, item.exact)} collapsed={collapsed} />
        ))}

        {/* Client-scoped nav */}
        {clientNav && (
          <>
            <div className={cn("mt-4 mb-1", collapsed ? "hidden" : "block")}>
              <span className="px-3 text-[10px] font-semibold uppercase tracking-widest text-zinc-600">
                Client Workspace
              </span>
            </div>
            {!collapsed && <div className="mx-2 mb-2 h-px bg-surface-border" />}
            {clientNav.map((item) => (
              <NavLink
                key={item.href}
                item={item}
                active={isActive(item.href)}
                collapsed={collapsed}
              />
            ))}
          </>
        )}
      </nav>

      {/* Bottom */}
      <div className="p-2 border-t border-surface-border flex flex-col gap-1">
        <NavLink
          item={{ label: "Admin Settings", href: "/admin", icon: <Settings className="h-4 w-4" /> }}
          active={isActive("/admin")}
          collapsed={collapsed}
        />
      </div>

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-20 z-10 flex h-6 w-6 items-center justify-center rounded-full border border-surface-border bg-surface-card text-zinc-500 hover:text-zinc-300 shadow-md"
      >
        {collapsed ? <ChevronRight className="h-3 w-3" /> : <ChevronLeft className="h-3 w-3" />}
      </button>
    </aside>
  );
}

function NavLink({
  item,
  active,
  collapsed,
}: {
  item: NavItem;
  active: boolean;
  collapsed: boolean;
}) {
  return (
    <Link
      href={item.href}
      title={item.label}
      className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
        active
          ? "bg-brand-600/15 text-brand-400 border border-brand-600/20"
          : "text-zinc-400 hover:bg-surface-elevated hover:text-zinc-200",
        collapsed && "justify-center px-2"
      )}
    >
      <span className="flex-shrink-0">{item.icon}</span>
      {!collapsed && <span className="truncate">{item.label}</span>}
    </Link>
  );
}
