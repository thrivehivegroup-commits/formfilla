import { cn } from "@/lib/utils";

interface BadgeProps {
  variant?: "default" | "success" | "warning" | "error" | "info" | "outline";
  size?: "sm" | "md";
  dot?: boolean;
  className?: string;
  children: React.ReactNode;
}

export function Badge({ variant = "default", size = "sm", dot, className, children }: BadgeProps) {
  const variants = {
    default: "bg-zinc-700 text-zinc-300",
    success: "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30",
    warning: "bg-amber-500/15 text-amber-400 border border-amber-500/30",
    error: "bg-rose-500/15 text-rose-400 border border-rose-500/30",
    info: "bg-brand-500/15 text-brand-400 border border-brand-500/30",
    outline: "border border-surface-border text-zinc-400",
  };

  const dotColors = {
    default: "bg-zinc-400",
    success: "bg-emerald-400",
    warning: "bg-amber-400",
    error: "bg-rose-400",
    info: "bg-brand-400",
    outline: "bg-zinc-400",
  };

  const sizes = {
    sm: "px-2 py-0.5 text-xs",
    md: "px-2.5 py-1 text-sm",
  };

  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full font-medium", variants[variant], sizes[size], className)}>
      {dot && (
        <span className={cn("h-1.5 w-1.5 rounded-full animate-pulse-slow", dotColors[variant])} />
      )}
      {children}
    </span>
  );
}
