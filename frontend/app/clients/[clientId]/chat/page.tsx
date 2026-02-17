"use client";

import { useState, useRef, useEffect } from "react";
import { Header } from "@/components/layout/Header";
import { MessageBubble } from "@/components/chat/MessageBubble";
import { SourceSidebar } from "@/components/chat/SourceSidebar";
import { Button } from "@/components/ui/Button";
import { Send, PanelRightOpen, PanelRightClose, Sparkles, RefreshCw } from "lucide-react";
import type { ChatMessage, ChatSource } from "@/lib/types";
import { cn } from "@/lib/utils";

// ─── Simulated AI responses ────────────────────────────────────────────────

const DEMO_RESPONSES: Array<{ content: string; sources: ChatSource[] }> = [
  {
    content:
      "Based on the 2023 Tax Return, ABC Corporation's Employer Identification Number (EIN) is **12-3456789**. This was found on the first page of the return, in the entity information section.",
    sources: [
      {
        document_id: "d1",
        document_name: "2023 Tax Return.pdf",
        page: 1,
        snippet:
          "ABC Corporation — Federal Tax Return 2023. Employer Identification Number: 12-3456789. Principal Business Activity: Legal Services.",
        relevance_score: 0.97,
      },
    ],
  },
  {
    content:
      "The registered business address for ABC Corporation is **450 Park Avenue, Suite 1100, New York, NY 10022**. This appears consistently across the tax return and vendor contract documents.",
    sources: [
      {
        document_id: "d1",
        document_name: "2023 Tax Return.pdf",
        page: 1,
        snippet:
          "Mailing Address: 450 Park Avenue, Suite 1100, New York, NY 10022. This is the principal office address.",
        relevance_score: 0.95,
      },
      {
        document_id: "d3",
        document_name: "vendor_contracts.csv",
        snippet:
          "Vendor: ABC Corp | Address: 450 Park Avenue Suite 1100 New York NY 10022",
        relevance_score: 0.88,
      },
    ],
  },
  {
    content:
      "According to the documents in the knowledge base, ABC Corporation's total gross revenue for 2023 was **$4,280,500**. Net income after taxes was **$612,300**.",
    sources: [
      {
        document_id: "d1",
        document_name: "2023 Tax Return.pdf",
        page: 3,
        snippet:
          "Total Gross Receipts: $4,280,500. Cost of Goods Sold: $1,920,000. Net Income: $612,300.",
        relevance_score: 0.92,
      },
    ],
  },
];

let demoIndex = 0;

// ─── Page ──────────────────────────────────────────────────────────────────

export default function ChatPage({ params }: { params: { clientId: string } }) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "0",
      role: "assistant",
      content:
        "Hello! I'm your AI assistant, scoped to this client's knowledge base. Ask me anything about their documents — I'll cite my sources for every answer.",
      sources: [],
      created_at: new Date().toISOString(),
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeSources, setActiveSources] = useState<ChatSource[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = {
      id: String(Date.now()),
      role: "user",
      content: text,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    // Simulate network delay + AI response
    await new Promise((r) => setTimeout(r, 1200 + Math.random() * 800));

    const demo = DEMO_RESPONSES[demoIndex % DEMO_RESPONSES.length];
    demoIndex++;

    const aiMsg: ChatMessage = {
      id: String(Date.now() + 1),
      role: "assistant",
      content: demo.content,
      sources: demo.sources,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, aiMsg]);
    setActiveSources(demo.sources);
    setLoading(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <Header
        title="Smart Chat"
        subtitle="Ask questions — answers are scoped to this client's knowledge base"
        actions={
          <Button
            variant="ghost"
            size="sm"
            icon={sidebarOpen ? <PanelRightClose className="h-4 w-4" /> : <PanelRightOpen className="h-4 w-4" />}
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            {sidebarOpen ? "Hide Sources" : "Show Sources"}
          </Button>
        }
      />

      <div className="flex flex-1 overflow-hidden">
        {/* Chat area */}
        <div className="flex flex-col flex-1 overflow-hidden">
          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {/* Suggested prompts */}
            {messages.length === 1 && (
              <div className="flex flex-wrap gap-2 pb-4">
                {[
                  "What is the company EIN?",
                  "What is the registered business address?",
                  "What was the total revenue in 2023?",
                  "Who are the listed directors?",
                ].map((prompt) => (
                  <button
                    key={prompt}
                    onClick={() => { setInput(prompt); }}
                    className="rounded-full border border-surface-border bg-surface-card px-3 py-1.5 text-xs text-zinc-400 hover:border-brand-500/40 hover:text-brand-400 transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {messages.map((msg) => (
              <MessageBubble
                key={msg.id}
                message={msg}
                onSourceClick={(id) => {
                  const src = msg.sources?.find((s) => s.document_id === id);
                  if (src) setActiveSources(msg.sources ?? []);
                }}
              />
            ))}

            {/* Typing indicator */}
            {loading && (
              <div className="flex gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-purple-500 to-pink-600">
                  <Sparkles className="h-4 w-4 text-white animate-pulse" />
                </div>
                <div className="rounded-2xl rounded-tl-sm border border-surface-border bg-surface-elevated px-4 py-3">
                  <div className="flex gap-1.5 items-center h-5">
                    {[0, 1, 2].map((i) => (
                      <div
                        key={i}
                        className="h-2 w-2 rounded-full bg-zinc-600 animate-bounce"
                        style={{ animationDelay: `${i * 0.15}s` }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div className="border-t border-surface-border bg-surface-card p-4">
            <div className="flex items-end gap-3 rounded-xl border border-surface-border bg-surface-elevated p-3 focus-within:border-brand-500/50 transition-colors">
              <textarea
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about this client's documents..."
                className="flex-1 resize-none bg-transparent text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none max-h-32"
                style={{ height: "auto", minHeight: "1.5rem" }}
                onInput={(e) => {
                  const t = e.currentTarget;
                  t.style.height = "auto";
                  t.style.height = `${t.scrollHeight}px`;
                }}
              />
              <Button
                onClick={send}
                loading={loading}
                size="sm"
                disabled={!input.trim()}
                icon={<Send className="h-4 w-4" />}
              >
                Send
              </Button>
            </div>
            <p className="mt-2 text-center text-[10px] text-zinc-600">
              AI answers are generated from indexed documents only • Always verify critical information
            </p>
          </div>
        </div>

        {/* Source sidebar */}
        {sidebarOpen && (
          <SourceSidebar
            sources={activeSources}
            onClose={() => setSidebarOpen(false)}
          />
        )}
      </div>
    </div>
  );
}
