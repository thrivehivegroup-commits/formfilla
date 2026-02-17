import { cn } from "@/lib/utils";

interface CardProps {
  className?: string;
  hover?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
}

export function Card({ className, hover, onClick, children }: CardProps) {
  return (
    <div
      onClick={onClick}
      className={cn(
        "rounded-xl border border-surface-border bg-surface-card",
        hover && "cursor-pointer transition-all duration-200 hover:border-brand-500/40 hover:bg-surface-elevated hover:shadow-lg hover:shadow-brand-600/5",
        onClick && "cursor-pointer",
        className
      )}
    >
      {children}
    </div>
  );
}

export function CardHeader({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("p-5 border-b border-surface-border", className)}>{children}</div>;
}

export function CardBody({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("p-5", className)}>{children}</div>;
}

export function CardFooter({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("px-5 py-3 border-t border-surface-border bg-surface-elevated/50 rounded-b-xl", className)}>
      {children}
    </div>
  );
}
