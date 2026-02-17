"use client";

import { FileText, User, Zap } from "lucide-react";
import type { ChatMessage } from "@/lib/types";
import { cn } from "@/lib/utils";

interface MessageBubbleProps {
  message: ChatMessage;
  onSourceClick?: (docId: string) => void;
}

export function MessageBubble({ message, onSourceClick }: MessageBubbleProps) {
  const isUser = message.role === "user";

  return (
    <div className={cn("flex gap-3", isUser ? "flex-row-reverse" : "flex-row")}>
      {/* Avatar */}
      <div
        className={cn(
          "flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-white",
          isUser ? "bg-brand-600" : "bg-gradient-to-br from-purple-500 to-pink-600"
        )}
      >
        {isUser ? (
          <User className="h-4 w-4" />
        ) : (
          <Zap className="h-4 w-4" />
        )}
      </div>

      {/* Content */}
      <div className={cn("flex flex-col gap-2 max-w-[75%]", isUser ? "items-end" : "items-start")}>
        <div
          className={cn(
            "rounded-2xl px-4 py-3 text-sm leading-relaxed",
            isUser
              ? "bg-brand-600 text-white rounded-tr-sm"
              : "bg-surface-elevated border border-surface-border text-zinc-200 rounded-tl-sm"
          )}
        >
          {/* Simple markdown-ish rendering */}
          {message.content.split("\n").map((line, i) => (
            <p key={i} className={i > 0 ? "mt-2" : ""}>{line}</p>
          ))}
        </div>

        {/* Sources */}
        {!isUser && message.sources && message.sources.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {message.sources.map((src, i) => (
              <button
                key={i}
                onClick={() => onSourceClick?.(src.document_id)}
                className="flex items-center gap-1.5 rounded-lg border border-surface-border bg-surface-card px-2.5 py-1 text-xs text-zinc-400 hover:border-brand-500/40 hover:text-brand-400 transition-colors"
              >
                <FileText className="h-3 w-3" />
                <span className="truncate max-w-[120px]">{src.document_name}</span>
                {src.page && <span className="text-zinc-600">p.{src.page}</span>}
              </button>
            ))}
          </div>
        )}

        <span className="text-[10px] text-zinc-600 px-1">
          {new Date(message.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        </span>
      </div>
    </div>
  );
}
