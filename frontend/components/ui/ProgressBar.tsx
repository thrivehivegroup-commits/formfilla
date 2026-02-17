import { cn } from "@/lib/utils";

interface ProgressBarProps {
  value: number;
  max?: number;
  label?: string;
  color?: "brand" | "emerald" | "amber" | "rose";
  size?: "sm" | "md";
  showPercent?: boolean;
  className?: string;
}

export function ProgressBar({
  value,
  max = 100,
  label,
  color = "brand",
  size = "sm",
  showPercent,
  className,
}: ProgressBarProps) {
  const pct = Math.min(100, Math.round((value / max) * 100));

  const trackColors = {
    brand: "bg-brand-600",
    emerald: "bg-emerald-500",
    amber: "bg-amber-500",
    rose: "bg-rose-500",
  };

  const heights = { sm: "h-1.5", md: "h-2.5" };

  return (
    <div className={cn("flex flex-col gap-1", className)}>
      {(label || showPercent) && (
        <div className="flex justify-between text-xs text-zinc-400">
          {label && <span>{label}</span>}
          {showPercent && <span>{pct}%</span>}
        </div>
      )}
      <div className={cn("w-full rounded-full bg-surface-elevated overflow-hidden", heights[size])}>
        <div
          className={cn("h-full rounded-full transition-all duration-500", trackColors[color])}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
