import { cn, confidenceColor, confidenceDot } from "@/lib/utils";
import type { ConfidenceLevel } from "@/lib/types";

interface ConfidenceBadgeProps {
  level: ConfidenceLevel;
  score?: number;
  compact?: boolean;
}

const LABELS: Record<ConfidenceLevel, string> = {
  high: "High",
  medium: "Review",
  low: "Low",
  empty: "Empty",
};

export function ConfidenceBadge({ level, score, compact }: ConfidenceBadgeProps) {
  if (compact) {
    return (
      <span
        title={`${LABELS[level]} confidence${score !== undefined ? ` (${Math.round(score * 100)}%)` : ""}`}
        className={cn("inline-flex h-2 w-2 rounded-full flex-shrink-0", confidenceDot(level))}
      />
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium",
        confidenceColor(level)
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", confidenceDot(level))} />
      {LABELS[level]}
      {score !== undefined && ` ${Math.round(score * 100)}%`}
    </span>
  );
}
