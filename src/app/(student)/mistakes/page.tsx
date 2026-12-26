"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Lock,
  RefreshCw,
  Sparkles,
  XCircle,
} from "lucide-react";

import { AiExplainDrawer } from "@/components/ai-coach/AiExplainDrawer";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  type Language,
  type MistakeItemDto,
  type MistakesResponse,
  type OptionKey,
  type ToggleMistakeMasteredResponse,
  formatBengaliNumber,
  pickLocalized,
} from "@/types/seatready";

type MasteredFilter = "all" | "active" | "mastered";

function getMistakeOptionText(
  item: MistakeItemDto,
  opt: OptionKey | null,
  lang: Language
): string {
  if (!opt) return pickLocalized(lang, "উত্তর দেননি", "Skipped");
  switch (opt) {
    case "A":
      return pickLocalized(lang, item.optionABn, item.optionAEn);
    case "B":
      return pickLocalized(lang, item.optionBBn, item.optionBEn);
    case "C":
      return pickLocalized(lang, item.optionCBn, item.optionCEn);
    case "D":
      return pickLocalized(lang, item.optionDBn, item.optionDEn);
  }
}

export default function MistakesPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const { lang } = useLanguage();

  const [data, setData] = React.useState<MistakesResponse | null>(null);
  const [filter, setFilter] = React.useState<MasteredFilter>("active");
  const [selectedSubject, setSelectedSubject] = React.useState<string>("ALL");
  const [subjectOptions, setSubjectOptions] = React.useState<
    { id: string; nameBn: string; nameEn: string }[]
  >([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [togglingIds, setTogglingIds] = React.useState<Record<string, boolean>>({});
  const [canUseAi, setCanUseAi] = React.useState<boolean | null>(null);

  React.useEffect(() => {
    if (session?.user?.role === "ADMIN") {
      setCanUseAi(true);
      return;
    }
    fetch("/api/user/preferences", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { user?: { hasActiveSubscription?: boolean } } | null) => {
        setCanUseAi(Boolean(json?.user?.hasActiveSubscription));
      })
      .catch(() => setCanUseAi(null));
  }, [session?.user?.role]);

  const [aiDrawerOpen, setAiDrawerOpen] = React.useState(false);
  const [aiTarget, setAiTarget] = React.useState<{
    questionId: string;
    attemptId: string;
    snippet: string;
  } | null>(null);

  const loadMistakes = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (filter === "active") params.set("mastered", "false");
      if (filter === "mastered") params.set("mastered", "true");
      if (selectedSubject !== "ALL") params.set("subjectId", selectedSubject);
      const q = params.toString();

      const res = await fetch(`/api/student/mistakes${q ? `?${q}` : ""}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        throw new Error(`Failed to fetch mistakes (${res.status})`);
      }
      const json = (await res.json()) as MistakesResponse;
      setData(json);
      if (selectedSubject === "ALL") {
        setSubjectOptions(
          json.groups.map((g) => ({
            id: g.subjectId,
            nameBn: g.subjectNameBn,
            nameEn: g.subjectNameEn,
          }))
        );
      }
    } catch {
      setError(
        pickLocalized(
          lang,
          "ভুলের খাতা লোড করা যায়নি। আবার চেষ্টা করুন।",
          "Could not load your mistake logbook. Please try again."
        )
      );
    } finally {
      setLoading(false);
    }
  }, [filter, selectedSubject, lang]);

  React.useEffect(() => {
    void loadMistakes();
  }, [loadMistakes]);

  const toggleMastered = async (item: MistakeItemDto) => {
    const nextValue = !item.isMastered;
    setTogglingIds((prev) => ({ ...prev, [item.answerId]: true }));

    // Optimistic update
    const snapshot = data;
    setData((prev) => {
      if (!prev) return prev;
      const delta = nextValue ? 1 : -1;
      const nextGroups = prev.groups.map((grp) => ({
        ...grp,
        unmasteredCount:
          grp.subjectId === item.subjectId
            ? Math.max(0, grp.unmasteredCount - delta)
            : grp.unmasteredCount,
        chapters: grp.chapters.map((ch) => ({
          ...ch,
          items: ch.items.map((it) =>
            it.answerId === item.answerId ? { ...it, isMastered: nextValue } : it
          ),
        })),
      }));
      return {
        ...prev,
        activeMistakes: Math.max(0, prev.activeMistakes - delta),
        masteredMistakes: Math.max(0, prev.masteredMistakes + delta),
        groups: nextGroups,
      };
    });

    try {
      const res = await fetch(`/api/student/mistakes/${item.answerId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isMastered: nextValue }),
      });

      if (!res.ok) {
        throw new Error(`Update failed (${res.status})`);
      }

      const updated = (await res.json()) as ToggleMistakeMasteredResponse;
      toast.success(
        updated.isMastered
          ? pickLocalized(lang, "আয়ত্ত হিসেবে চিহ্নিত হয়েছে", "Marked as mastered")
          : pickLocalized(lang, "সক্রিয় ভুলে ফিরিয়ে নেওয়া হয়েছে", "Moved back to active mistakes")
      );
    } catch {
      // Roll back optimistic change
      setData(snapshot);
      toast.error(
        pickLocalized(
          lang,
          "আপডেট করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।",
          "Could not update status. Please try again."
        )
      );
    } finally {
      setTogglingIds((prev) => ({ ...prev, [item.answerId]: false }));
    }
  };

  const user = session?.user as
    | { name?: string | null; email?: string | null; role?: "STUDENT" | "ADMIN"; stream?: string | null }
    | undefined;

  return (
    <DashboardShell role="STUDENT" user={user ?? null}>
      <div className="mx-auto w-full max-w-5xl space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-brand-ink">
              {pickLocalized(lang, "ভুলের খাতা (Mistake Logbook)", "Mistake Logbook")}
            </h1>
            <p className="mt-0.5 text-sm text-brand-muted">
              {pickLocalized(
                lang,
                "ভুল করা প্রশ্নগুলো অধ্যায়ভিত্তিক রিভিশন দিন এবং আয়ত্ত হলে টিক দিন।",
                "Review wrong answers by subject and chapter, and mark them mastered once fixed."
              )}
            </p>
          </div>

          {data && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge className="bg-amber-50 font-semibold text-exam-flagged hover:bg-amber-50">
                {formatBengaliNumber(data.activeMistakes, lang)}{" "}
                {pickLocalized(lang, "সক্রিয়", "Active")}
              </Badge>
              <Badge className="bg-green-50 font-semibold text-exam-correct hover:bg-green-50">
                {formatBengaliNumber(data.masteredMistakes, lang)}{" "}
                {pickLocalized(lang, "আয়ত্তে", "Mastered")}
              </Badge>
              <Badge variant="outline">
                {formatBengaliNumber(data.totalMistakes, lang)}{" "}
                {pickLocalized(lang, "মোট", "Total")}
              </Badge>
            </div>
          )}
        </div>

        {/* Filter Bar */}
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <Tabs
            value={filter}
            onValueChange={(v) => setFilter(v as MasteredFilter)}
          >
            <TabsList className="bg-exam-surface">
              <TabsTrigger
                value="active"
                className="text-xs data-[state=active]:bg-brand data-[state=active]:text-white sm:text-sm"
              >
                {pickLocalized(lang, "সক্রিয় ভুল", "Active Only")}
              </TabsTrigger>
              <TabsTrigger
                value="mastered"
                className="text-xs data-[state=active]:bg-brand data-[state=active]:text-white sm:text-sm"
              >
                {pickLocalized(lang, "আয়ত্তে আছে", "Mastered")}
              </TabsTrigger>
              <TabsTrigger
                value="all"
                className="text-xs data-[state=active]:bg-brand data-[state=active]:text-white sm:text-sm"
              >
                {pickLocalized(lang, "সবগুলো", "All")}
              </TabsTrigger>
            </TabsList>
          </Tabs>

          {subjectOptions.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedSubject("ALL")}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-xs font-medium",
                  selectedSubject === "ALL"
                    ? "border-brand bg-brand text-white"
                    : "border-border bg-white text-brand-muted hover:text-brand-ink"
                )}
              >
                {pickLocalized(lang, "সকল বিষয়", "All Subjects")}
              </button>
              {subjectOptions.map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setSelectedSubject(sub.id)}
                  className={cn(
                    "rounded-full border px-2.5 py-1 text-xs font-medium",
                    selectedSubject === sub.id
                      ? "border-brand bg-brand text-white"
                      : "border-border bg-white text-brand-muted hover:text-brand-ink"
                  )}
                >
                  {pickLocalized(lang, sub.nameBn, sub.nameEn)}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Loading */}
        {loading && (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-44 rounded-xl bg-white" />
            ))}
          </div>
        )}

        {/* Error */}
        {error && !loading && (
          <Card className="border-exam-wrong/25 bg-red-50/70 p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium text-exam-wrong">{error}</p>
              <Button variant="outline" size="sm" onClick={() => void loadMistakes()}>
                <RefreshCw className="h-4 w-4" />
                {pickLocalized(lang, "আবার চেষ্টা", "Retry")}
              </Button>
            </div>
          </Card>
        )}

        {/* Empty State */}
        {!loading && !error && data && data.groups.length === 0 && (
          <Card className="border-border bg-white p-12 text-center shadow-sm">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-green-50 text-exam-correct">
              <BookOpen className="h-6 w-6" />
            </div>
            <h3 className="text-base font-semibold text-brand-ink">
              {filter === "active"
                ? pickLocalized(
                    lang,
                    "অসাধারণ! কোনো সক্রিয় ভুল নেই",
                    "Great job! No active mistakes"
                  )
                : pickLocalized(
                    lang,
                    "এই ফিল্টারে কোনো প্রশ্ন পাওয়া যায়নি",
                    "No mistakes match this filter"
                  )}
            </h3>
            <p className="mt-1 text-sm text-brand-muted">
              {pickLocalized(
                lang,
                "নতুন মক টেস্ট দিয়ে আরও অনুশীলন করুন।",
                "Take another mock exam to continue building mastery."
              )}
            </p>
            <Button asChild className="mt-4 bg-brand text-white hover:bg-brand-hover">
              <Link href="/exams">{pickLocalized(lang, "পরীক্ষা দেখুন", "Browse Exams")}</Link>
            </Button>
          </Card>
        )}

        {/* Grouped Mistake List */}
        {!loading && !error && data && data.groups.length > 0 && (
          <div className="space-y-8">
            {data.groups.map((group) => (
              <section key={group.subjectId} className="space-y-4">
                <div className="flex items-center justify-between border-b border-border pb-2">
                  <h2 className="text-lg font-bold text-brand-ink">
                    {pickLocalized(lang, group.subjectNameBn, group.subjectNameEn)}
                  </h2>
                  <Badge className="bg-brand-tint text-xs text-brand hover:bg-brand-tint">
                    {formatBengaliNumber(group.unmasteredCount, lang)}{" "}
                    {pickLocalized(lang, "টি বাকি", "active")} /{" "}
                    {formatBengaliNumber(group.totalCount, lang)}
                  </Badge>
                </div>

                {group.chapters.map((chapter, cIdx) => (
                  <div key={`${group.subjectId}-${chapter.chapterId ?? cIdx}`} className="space-y-3">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
                      {pickLocalized(lang, chapter.chapterNameBn, chapter.chapterNameEn)}
                    </h3>

                    {chapter.items.map((item) => {
                      const isBusy = Boolean(togglingIds[item.answerId]);
                      const explanation = pickLocalized(
                        lang,
                        item.explanationBn,
                        item.explanationEn
                      );
                      const trap = pickLocalized(lang, item.examTrapBn, item.examTrapEn);

                      return (
                        <Card
                          key={item.answerId}
                          className={cn(
                            "border-border bg-white shadow-sm transition-opacity",
                            item.isMastered && "border-exam-correct/30 bg-green-50/20"
                          )}
                        >
                          <CardHeader className="flex flex-col gap-2 border-b border-border/70 p-4 pb-3 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-brand-muted">
                              <span>
                                {pickLocalized(lang, item.examTitleBn, item.examTitleEn)}
                              </span>
                              {item.sourceYear && (
                                <Badge variant="outline" className="font-latin text-[10px]">
                                  {item.sourceYear}
                                </Badge>
                              )}
                              {item.isMastered && (
                                <Badge className="bg-green-50 text-[10px] text-exam-correct hover:bg-green-50">
                                  {pickLocalized(lang, "আয়ত্ত", "Mastered")}
                                </Badge>
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  if (canUseAi === false) {
                                    router.push("/pricing?from=ai-explain");
                                    return;
                                  }
                                  setAiTarget({
                                    questionId: item.questionId,
                                    attemptId: item.attemptId,
                                    snippet: pickLocalized(
                                      lang,
                                      item.questionTextBn,
                                      item.questionTextEn
                                    ),
                                  });
                                  setAiDrawerOpen(true);
                                }}
                                className="h-8 gap-1 border-[#16301c]/30 bg-[#eef5f0] text-xs font-semibold text-[#16301c] hover:bg-[#16301c] hover:text-white"
                              >
                                {canUseAi === false ? (
                                  <Lock className="h-3.5 w-3.5" />
                                ) : (
                                  <Sparkles className="h-3.5 w-3.5" />
                                )}
                                {canUseAi === false
                                  ? pickLocalized(lang, "AI ব্যাখ্যা • ৳৯৯", "AI • ৳99")
                                  : pickLocalized(lang, "AI কোচ", "Ask AI")}
                              </Button>

                              <Button
                                type="button"
                                size="sm"
                                disabled={isBusy}
                                variant={item.isMastered ? "outline" : "default"}
                                onClick={() => void toggleMastered(item)}
                                className={cn(
                                  "h-8 gap-1 text-xs",
                                  !item.isMastered &&
                                    "bg-brand text-white hover:bg-brand-hover"
                                )}
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                {item.isMastered
                                  ? pickLocalized(lang, "আয়ত্ত হয়েছে", "Mastered")
                                  : pickLocalized(lang, "আয়ত্ত চিহ্নিত করুন", "Mark Mastered")}
                              </Button>
                            </div>
                          </CardHeader>

                          <CardContent className="space-y-3 p-4">
                            <p className="whitespace-pre-line text-sm font-medium leading-relaxed text-brand-ink sm:text-[15px]">
                              {pickLocalized(lang, item.questionTextBn, item.questionTextEn)}
                            </p>

                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                              <div className="flex items-start gap-2 rounded-lg border border-exam-wrong/25 bg-red-50 px-3 py-2 text-xs sm:text-sm">
                                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-exam-wrong" />
                                <div>
                                  <p className="text-[11px] font-semibold text-exam-wrong">
                                    {pickLocalized(lang, "আপনার উত্তর", "Your Answer")}
                                    {item.selectedOption ? ` (${item.selectedOption})` : ""}
                                  </p>
                                  <p className="text-brand-ink">
                                    {getMistakeOptionText(item, item.selectedOption, lang)}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-start gap-2 rounded-lg border border-exam-correct/25 bg-green-50 px-3 py-2 text-xs sm:text-sm">
                                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-exam-correct" />
                                <div>
                                  <p className="text-[11px] font-semibold text-exam-correct">
                                    {pickLocalized(lang, "সঠিক উত্তর", "Correct Answer")} (
                                    {item.correctOption})
                                  </p>
                                  <p className="text-brand-ink">
                                    {getMistakeOptionText(item, item.correctOption, lang)}
                                  </p>
                                </div>
                              </div>
                            </div>

                            {explanation && (
                              <div className="rounded-lg border border-brand/15 bg-brand-tint/40 p-3 text-xs leading-relaxed text-brand-ink sm:text-sm">
                                <strong className="text-brand">
                                  {pickLocalized(lang, "ব্যাখ্যা: ", "Explanation: ")}
                                </strong>
                                {explanation}
                              </div>
                            )}

                            {trap && (
                              <div className="flex items-start gap-2 rounded-lg border border-exam-flagged/30 bg-amber-50 p-3 text-xs text-amber-900 sm:text-sm">
                                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-exam-flagged" />
                                <div>
                                  <strong className="text-exam-flagged">
                                    {pickLocalized(lang, "পরীক্ষার ফাঁদ: ", "Exam Trap: ")}
                                  </strong>
                                  {trap}
                                </div>
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                ))}
              </section>
            ))}
          </div>
        )}
      </div>

      <AiExplainDrawer
        open={aiDrawerOpen}
        onOpenChange={setAiDrawerOpen}
        questionId={aiTarget?.questionId ?? null}
        attemptId={aiTarget?.attemptId ?? null}
        questionSnippet={aiTarget?.snippet ?? ""}
        lang={lang}
      />
    </DashboardShell>
  );
}
