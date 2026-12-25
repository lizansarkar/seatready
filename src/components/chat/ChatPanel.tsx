"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Send, Square, Trash2, X } from "lucide-react";
import { BookLogo } from "./BookLogo";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  isError?: boolean;
}

export interface ChatPanelProps {
  onClose: () => void;
}

const MAX_LENGTH = 500;

const QUICK_PROMPTS = [
  "GST-তে নেগেটিভ মার্কিং কীভাবে হিসাব হয়?",
  "How do I use the Mistake Logbook?",
  "Explain Unity of Command briefly",
];

/**
 * Lightweight inline formatter supporting **bold** and line breaks without any markdown library.
 */
function renderMessageText(text: string) {
  const parts = text.split(/(\*\*[^*\n]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={i} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export default function ChatPanel({ onClose }: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [streamingId, setStreamingId] = useState<string | null>(null);
  const [waitingFirstChunk, setWaitingFirstChunk] = useState(false);

  const listRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Auto-scroll smoothly as each streamed token arrives
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages, waitingFirstChunk]);

  // Focus input when panel opens (on desktop)
  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth >= 640) {
      inputRef.current?.focus();
    }
  }, []);

  // Abort active stream if unmounted
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const stopStreaming = () => {
    abortRef.current?.abort();
  };

  const clearChat = () => {
    abortRef.current?.abort();
    setMessages([]);
    setIsLoading(false);
    setStreamingId(null);
    setWaitingFirstChunk(false);
    inputRef.current?.focus();
  };

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || isLoading) return;
    if (text.length > MAX_LENGTH) return;

    const historySnapshot = messages
      .filter((m) => !m.isError && m.content.trim().length > 0)
      .slice(-10)
      .map((m) => ({
        role: m.role,
        content: m.content,
      }));

    const userMsg: ChatMessage = {
      id: makeId("u"),
      role: "user",
      content: text,
    };
    const botMsgId = makeId("a");

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsLoading(true);
    setWaitingFirstChunk(true);
    setStreamingId(botMsgId);

    const controller = new AbortController();
    abortRef.current = controller;

    let botBubbleAdded = false;
    let accumulated = "";

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          history: historySnapshot,
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        let friendlyError =
          "Sorry, SeatReady Helper is unavailable right now. Please try again.";
        try {
          const errJson = (await res.json()) as { error?: string };
          if (errJson?.error) friendlyError = errJson.error;
        } catch {
          // Keep default friendly message
        }
        setWaitingFirstChunk(false);
        setMessages((prev) => [
          ...prev,
          { id: botMsgId, role: "assistant", content: friendlyError, isError: true },
        ]);
        return;
      }

      if (!res.body) {
        const fullText = await res.text();
        setWaitingFirstChunk(false);
        setMessages((prev) => [
          ...prev,
          { id: botMsgId, role: "assistant", content: fullText || "No reply received." },
        ]);
        return;
      }

      // True real-time token streaming (ChatGPT / Gemini style)
      const reader = res.body.getReader();
      const decoder = new TextDecoder("utf-8");

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        const chunkText = decoder.decode(value, { stream: true });
        if (!chunkText) continue;

        accumulated += chunkText;

        if (!botBubbleAdded) {
          botBubbleAdded = true;
          setWaitingFirstChunk(false);
          setMessages((prev) => [
            ...prev,
            { id: botMsgId, role: "assistant", content: accumulated },
          ]);
        } else {
          const snapshot = accumulated;
          setMessages((prev) =>
            prev.map((m) => (m.id === botMsgId ? { ...m, content: snapshot } : m))
          );
        }
      }

      // Flush any trailing multi-byte UTF-8 sequence (e.g. Bangla characters)
      const tail = decoder.decode();
      if (tail) {
        accumulated += tail;
        if (!botBubbleAdded) {
          botBubbleAdded = true;
          setWaitingFirstChunk(false);
          setMessages((prev) => [
            ...prev,
            { id: botMsgId, role: "assistant", content: accumulated },
          ]);
        } else {
          const snapshot = accumulated;
          setMessages((prev) =>
            prev.map((m) => (m.id === botMsgId ? { ...m, content: snapshot } : m))
          );
        }
      }

      if (!botBubbleAdded) {
        setWaitingFirstChunk(false);
        setMessages((prev) => [
          ...prev,
          {
            id: botMsgId,
            role: "assistant",
            content: "Sorry, I could not generate a reply. Please try again.",
            isError: true,
          },
        ]);
      }
    } catch (err) {
      setWaitingFirstChunk(false);
      if (err instanceof DOMException && err.name === "AbortError") {
        // User stopped streaming; keep whatever text arrived so far
        return;
      }
      if (!botBubbleAdded) {
        setMessages((prev) => [
          ...prev,
          {
            id: botMsgId,
            role: "assistant",
            content:
              "Connection lost. Please check your internet and try again.",
            isError: true,
          },
        ]);
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setWaitingFirstChunk(false);
      setStreamingId(null);
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(input);
    }
  };

  return (
    <section
      className="chat-panel-enter fixed inset-x-2 bottom-2 top-10 z-50 flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl sm:inset-auto sm:bottom-24 sm:right-6 sm:top-auto sm:h-[520px] sm:max-h-[calc(100vh-120px)] sm:w-[370px]"
      role="dialog"
      aria-label="SeatReady Helper chat"
    >
      {/* Header */}
      <header className="flex shrink-0 items-center justify-between bg-[#22C55E] px-4 py-3 text-[#052e16]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/95 shadow-sm ring-1 ring-[#14532D]/20">
            <BookLogo size={22} />
          </div>
          <div className="min-w-0 leading-tight">
            <h2 className="truncate text-sm font-bold text-[#052e16]">
              SeatReady Helper
            </h2>
            <p className="truncate text-[11px] font-medium text-[#14532D]">
              Bangla &amp; English • Admission Study AI
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={clearChat}
              aria-label="Clear chat"
              title="Clear chat"
              className="rounded-lg p-1.5 text-[#14532D] transition-colors hover:bg-black/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chat"
            title="Close"
            className="rounded-lg p-1.5 text-[#052e16] transition-colors hover:bg-black/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Messages area */}
      <div
        ref={listRef}
        className="flex-1 space-y-3 overflow-y-auto overscroll-contain bg-white px-3.5 py-4"
        aria-live="polite"
      >
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-2 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#DCFCE7] ring-1 ring-[#22C55E]/40">
              <BookLogo size={26} />
            </div>
            <p className="text-sm font-semibold text-[#0f1410]">
              Ask SeatReady Helper
            </p>
            <p className="mt-1 max-w-[260px] text-xs leading-relaxed text-gray-600">
              Ask about any MCQ answer, formula, exam trap, or how to use
              SeatReady — in Bangla or English.
            </p>
            <div className="mt-4 flex w-full flex-col gap-2">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void sendMessage(prompt)}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-left text-xs font-medium text-[#0f1410] transition-colors hover:border-[#22C55E] hover:bg-[#F0FDF4]"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === "user";
            const isActivelyStreaming =
              !isUser && isLoading && streamingId === msg.id;

            return (
              <div
                key={msg.id}
                className={`flex ${isUser ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={
                    isUser
                      ? "max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-sm bg-[#22C55E] px-3.5 py-2.5 text-sm font-medium leading-relaxed text-[#052e16] shadow-sm"
                      : msg.isError
                        ? "max-w-[88%] whitespace-pre-wrap break-words rounded-2xl rounded-bl-sm border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm leading-relaxed text-red-800"
                        : "max-w-[88%] whitespace-pre-wrap break-words rounded-2xl rounded-bl-sm bg-gray-100 px-3.5 py-2.5 text-sm leading-relaxed text-[#0f1410]"
                  }
                >
                  {renderMessageText(msg.content)}
                  {isActivelyStreaming && (
                    <span className="chat-stream-cursor" aria-hidden="true" />
                  )}
                </div>
              </div>
            );
          })
        )}

        {/* Typing indicator while waiting for the first streamed chunk */}
        {waitingFirstChunk && (
          <div className="flex justify-start" aria-label="SeatReady Helper is typing">
            <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-sm bg-gray-100 px-4 py-3">
              <span className="chat-typing-dot h-2 w-2 rounded-full bg-[#16A34A]" />
              <span className="chat-typing-dot h-2 w-2 rounded-full bg-[#16A34A]" />
              <span className="chat-typing-dot h-2 w-2 rounded-full bg-[#16A34A]" />
            </div>
          </div>
        )}
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="pb-safe shrink-0 border-t border-gray-200 bg-white px-3 py-2.5"
      >
        <div className="flex items-end gap-2">
          <div className="relative flex-1">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              maxLength={MAX_LENGTH}
              rows={1}
              placeholder="Ask in Bangla or English..."
              aria-label="Message SeatReady Helper"
              className="block max-h-24 min-h-[42px] w-full resize-none rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm text-[#0f1410] placeholder:text-gray-400 focus:border-[#22C55E] focus:outline-none focus:ring-2 focus:ring-[#22C55E]/30"
            />
            {input.length > 400 && (
              <span className="pointer-events-none absolute bottom-1 right-2 text-[10px] text-gray-500">
                {input.length}/{MAX_LENGTH}
              </span>
            )}
          </div>

          {isLoading ? (
            <button
              type="button"
              onClick={stopStreaming}
              aria-label="Stop generating"
              title="Stop"
              className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl bg-gray-900 text-white transition-colors hover:bg-gray-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-900"
            >
              <Square className="h-4 w-4 fill-current" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              aria-label="Send message"
              title="Send"
              className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl bg-[#22C55E] text-[#052e16] shadow-sm transition-colors hover:bg-[#16A34A] hover:text-white disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
            >
              <Send className="h-4 w-4" />
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
