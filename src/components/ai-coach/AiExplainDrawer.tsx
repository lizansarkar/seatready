"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Crown,
  Lightbulb,
  Loader2,
  Lock,
  Send,
  Sparkles,
  Zap,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  type AiExplainResponse,
  type ApiErrorResponse,
  type Language,
  pickLocalized,
} from "@/types/seatready";

interface AiMessage {
  id: string;
  userQuery?: string;
  response: AiExplainResponse;
}

interface AiExplainDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  questionId: string | null;
  attemptId: string | null;
  questionSnippet: string;
  lang: Language;
}

export function AiExplainDrawer({
  open,
  onOpenChange,
  questionId,
  attemptId,
  questionSnippet,
  lang,
}: AiExplainDrawerProps) {
  const [messages, setMessages] = React.useState<AiMessage[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [notConfigured, setNotConfigured] = React.useState(false);
  const [subscriptionRequired, setSubscriptionRequired] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [followUp, setFollowUp] = React.useState("");

  const lastRequestedKeyRef = React.useRef<string | null>(null);

  const requestExplanation = React.useCallback(
    async (userQuery?: string) => {
      if (!questionId || !attemptId) return;

      setLoading(true);
      setError(null);
      setNotConfigured(false);
      setSubscriptionRequired(false);

      try {
        const res = await fetch("/api/ai/explain", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            questionId,
            attemptId,
            ...(userQuery ? { userQuery } : {}),
            language: lang,
          }),
        });

        if (res.status === 403) {
          const body = (await res.json().catch(() => null)) as ApiErrorResponse | null;
          if (body?.code === "SUBSCRIPTION_REQUIRED") {
            setSubscriptionRequired(true);
            return;
          }
        }

        if (res.status === 503) {
          const body = (await res.json().catch(() => null)) as ApiErrorResponse | null;
          if (body?.code === "AI_NOT_CONFIGURED") {
            setNotConfigured(true);
          } else {
            setError(
              body?.error ??
                pickLocalized(
                  lang,
                  "AI স্টাডি কোচ এই মুহূর্তে অনুপলব্ধ।",
                  "AI Study Coach is temporarily unavailable."
                )
            );
          }
          return;
        }

        if (!res.ok) {
          const body = (await res.json().catch(() => null)) as ApiErrorResponse | null;
          setError(
            body?.error ??
              pickLocalized(
                lang,
                "ব্যাখ্যা তৈরি করা যায়নি। আবার চেষ্টা করুন।",
                "Could not generate explanation. Please try again."
              )
          );
          return;
        }

        const data = (await res.json()) as AiExplainResponse;
        setMessages((prev) => [
          ...prev,
          {
            id: `${Date.now()}-${prev.length}`,
            userQuery,
            response: data,
          },
        ]);
      } catch {
        setError(
          pickLocalized(
            lang,
            "নেটওয়ার্ক সমস্যা হয়েছে। আবার চেষ্টা করুন।",
            "Network error while contacting AI Coach."
          )
        );
      } finally {
        setLoading(false);
      }
    },
    [questionId, attemptId, lang]
  );

  // Reset and auto-explain whenever drawer opens for a new question
  React.useEffect(() => {
    if (!open || !questionId || !attemptId) return;
    const key = `${attemptId}:${questionId}`;
    if (lastRequestedKeyRef.current !== key) {
      lastRequestedKeyRef.current = key;
      setMessages([]);
      setFollowUp("");
      setError(null);
      setNotConfigured(false);
      setSubscriptionRequired(false);
      void requestExplanation();
    }
  }, [open, questionId, attemptId, requestExplanation]);

  const handleAskFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = followUp.trim();
    if (!trimmed || loading) return;
    setFollowUp("");
    await requestExplanation(trimmed);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 bg-white p-0 sm:max-w-lg"
      >
        <SheetHeader className="border-b border-border bg-brand px-5 py-4 text-left text-white">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <div>
              <SheetTitle className="text-base font-bold text-white">
                {pickLocalized(lang, "SeatReady AI কোচ", "SeatReady AI Coach")}
              </SheetTitle>
              <SheetDescription className="text-xs text-white/80">
                {pickLocalized(
                  lang,
                  "সহজ ব্যাখ্যা, শর্টকাট ট্রিক ও পরীক্ষার ফাঁদ সতর্কতা",
                  "Step-by-step explanation, shortcut tricks & exam trap alerts"
                )}
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* Question Context Snippet */}
          <div className="rounded-lg border border-border bg-exam-surface p-3">
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-brand-muted">
              {pickLocalized(lang, "প্রশ্ন", "Question")}
            </p>
            <p className="line-clamp-3 text-sm font-medium text-brand-ink">
              {questionSnippet}
            </p>
          </div>

          {/* 403 Paid Plan Required Card (৳99/month) */}
          {subscriptionRequired && (
            <div className="rounded-2xl border border-[#16301c]/20 bg-[#eef5f0] p-5 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#16301c] text-white shadow-sm">
                <Lock className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-[#0f1410]">
                {pickLocalized(
                  lang,
                  "AI ব্যাখ্যা দেখতে প্রো প্ল্যান প্রয়োজন",
                  "AI Explanations are a Pro Feature"
                )}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#4b5563]">
                {pickLocalized(
                  lang,
                  "প্রতিটি ভুল উত্তরের সহজ বাংলা/ইংরেজি ব্যাখ্যা, শর্টকাট ট্রিক ও পরীক্ষার ফাঁদ সতর্কতা আনলক করুন মাত্র ৳৯৯/মাসে।",
                  "Unlock step-by-step BN/EN explanations, shortcut tricks, and exam-trap alerts starting at just ৳99/month."
                )}
              </p>
              <div className="mt-4 flex flex-col gap-2">
                <Button
                  asChild
                  className="h-10 w-full rounded-xl bg-[#16301c] font-bold text-white hover:bg-[#1f4227]"
                >
                  <Link href="/pricing?from=ai-explain">
                    <Crown className="h-4 w-4" />
                    {pickLocalized(
                      lang,
                      "৳৯৯/মাস প্ল্যান আনলক করুন",
                      "Unlock Pro — ৳99 / Month"
                    )}
                  </Link>
                </Button>
                <p className="text-[11px] text-[#4b5563]">
                  {pickLocalized(
                    lang,
                    "প্রশ্নের সাথে থাকা মূল লিখিত ব্যাখ্যাটি আপনি বিনামূল্যেই দেখতে পারবেন।",
                    "You can still view the written explanation on the question card for free."
                  )}
                </p>
              </div>
            </div>
          )}

          {/* 503 Not Configured Banner */}
          {notConfigured && (
            <div className="rounded-xl border border-exam-flagged/30 bg-amber-50 p-4 text-sm text-amber-900">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-exam-flagged" />
                <div className="space-y-1">
                  <p className="font-semibold">
                    {pickLocalized(
                      lang,
                      "AI স্টাডি কোচ এখনো কনফিগার করা হয়নি",
                      "AI Study Coach is not configured yet"
                    )}
                  </p>
                  <p className="text-xs leading-relaxed text-amber-800">
                    {pickLocalized(
                      lang,
                      "এই পরিবেশে Gemini API কী সেট করা হয়নি। অনুগ্রহ করে নিচে প্রদত্ত মূল ব্যাখ্যাটি পড়ুন অথবা অ্যাডমিনকে যোগাযোগ করুন।",
                      "No Gemini API key is configured in this environment. You can still review the full bilingual explanation and exam trap notes directly on the question card."
                    )}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Error Banner */}
          {error && !notConfigured && (
            <div className="rounded-xl border border-exam-wrong/25 bg-red-50 p-4 text-sm text-exam-wrong">
              <p>{error}</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-2 border-exam-wrong/30 text-exam-wrong hover:bg-red-100"
                onClick={() => void requestExplanation()}
              >
                {pickLocalized(lang, "আবার চেষ্টা করুন", "Try Again")}
              </Button>
            </div>
          )}

          {/* AI Messages */}
          {messages.map((msg) => (
            <div key={msg.id} className="space-y-3">
              {msg.userQuery && (
                <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-brand px-3.5 py-2.5 text-sm text-white">
                  {msg.userQuery}
                </div>
              )}

              <div className="space-y-3 rounded-xl border border-border bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand">
                    <Lightbulb className="h-3.5 w-3.5" />
                    {pickLocalized(lang, "বিস্তারিত ব্যাখ্যা", "Explanation")}
                  </span>
                  <Badge variant="outline" className="font-latin text-[10px] text-brand-muted">
                    {msg.response.model}
                  </Badge>
                </div>
                <p className="whitespace-pre-line text-sm leading-relaxed text-brand-ink">
                  {msg.response.explanation}
                </p>

                {msg.response.shortcut && (
                  <div className="rounded-lg border border-brand/20 bg-brand-tint/70 p-3">
                    <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-brand">
                      <Zap className="h-3.5 w-3.5" />
                      {pickLocalized(lang, "শর্টকাট ট্রিক", "Shortcut Trick")}
                    </p>
                    <p className="whitespace-pre-line text-xs leading-relaxed text-brand-ink sm:text-sm">
                      {msg.response.shortcut}
                    </p>
                  </div>
                )}

                {msg.response.examTrapWarning && (
                  <div className="rounded-lg border border-exam-flagged/30 bg-amber-50 p-3">
                    <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-exam-flagged">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      {pickLocalized(lang, "পরীক্ষার ফাঁদ সতর্কতা", "Exam Trap Warning")}
                    </p>
                    <p className="whitespace-pre-line text-xs leading-relaxed text-amber-900 sm:text-sm">
                      {msg.response.examTrapWarning}
                    </p>
                  </div>
                )}
              </div>
            </div>
          ))}

          {/* Loading Indicator */}
          {loading && (
            <div className="flex items-center gap-2.5 rounded-xl border border-border bg-exam-surface p-4 text-sm text-brand-muted">
              <Loader2 className="h-4 w-4 animate-spin text-brand" />
              <span>
                {pickLocalized(
                  lang,
                  "SeatReady AI বিশ্লেষণ করছে...",
                  "SeatReady AI is preparing your explanation..."
                )}
              </span>
            </div>
          )}
        </div>

        {/* Follow-up Input Footer */}
        <form
          onSubmit={handleAskFollowUp}
          className="border-t border-border bg-exam-surface/60 p-3.5"
        >
          <div className="flex items-center gap-2">
            <Input
              value={followUp}
              onChange={(e) => setFollowUp(e.target.value)}
              disabled={loading || notConfigured || subscriptionRequired}
              placeholder={pickLocalized(
                lang,
                "বাংলা বা ইংরেজিতে আরও প্রশ্ন করুন...",
                "Ask a follow-up doubt in BN or EN..."
              )}
              className="h-10 bg-white text-sm"
            />
            <Button
              type="submit"
              size="icon"
              disabled={loading || notConfigured || subscriptionRequired || !followUp.trim()}
              className="h-10 w-10 shrink-0 bg-brand text-white hover:bg-brand-hover"
              aria-label={pickLocalized(lang, "প্রশ্ন পাঠান", "Send follow-up")}
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
