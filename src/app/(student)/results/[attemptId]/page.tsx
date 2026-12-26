"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Lock,
  RefreshCw,
  RotateCcw,
  SkipForward,
  Sparkles,
  Trophy,
  XCircle,
} from "lucide-react";

import { AiExplainDrawer } from "@/components/ai-coach/AiExplainDrawer";
import { BreakdownBars } from "@/components/analytics/BreakdownBars";
import { ScoreSummaryCard } from "@/components/analytics/ScoreSummaryCard";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  type AttemptResultDto,
  type Language,
  type OptionKey,
  type ReviewedQuestionDto,
  formatBengaliNumber,
  pickLocalized,
} from "@/types/seatready";

type FilterTab = "wrong" | "skipped" | "correct" | "all";
const OPTIONS: OptionKey[] = ["A", "B", "C", "D"];

function optionText(q: ReviewedQuestionDto, opt: OptionKey, lang: Language): string {
  switch (opt) {
    case "A":
      return pickLocalized(lang, q.optionABn, q.optionAEn);
    case "B":
      return pickLocalized(lang, q.optionBBn, q.optionBEn);
    case "C":
      return pickLocalized(lang, q.optionCBn, q.optionCEn);
    case "D":
      return pickLocalized(lang, q.optionDBn, q.optionDEn);
  }
}

export default function ResultDetailPage() {
  const params = useParams<{ attemptId: string }>();
  const router = useRouter();
  const attemptId = params?.attemptId ?? "";
  const { data: session } = useSession();
  const { lang } = useLanguage();

  const [result, setResult] = React.useState<AttemptResultDto | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [filter, setFilter] = React.useState<FilterTab>("wrong");
  const [canUseAi, setCanUseAi] = React.useState<boolean | null>(null);

  const [aiDrawerOpen, setAiDrawerOpen] = React.useState(false);
  const [aiTarget, setAiTarget] = React.useState<{
    questionId: string;
    snippet: string;
  } | null>(null);

  const loadResult = React.useCallback(async () => {
    if (!attemptId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/attempts/${attemptId}/result`, {
        cache: "no-store",
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error ?? `Failed to load result (${res.status})`);
      }
      const data = (await res.json()) as AttemptResultDto;
      setResult(data);
      // Default to "all" if no wrong answers exist
      if (data.attempt.wrongCount === 0) {
        setFilter("all");
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : pickLocalized(lang, "ফলাফল লোড করা যায়নি।", "Could not load attempt result.")
      );
    } finally {
      setLoading(false);
    }
  }, [attemptId, lang]);

  React.useEffect(() => {
    void loadResult();
  }, [loadResult]);

  React.useEffect(() => {
    if (session?.user?.role === "ADMIN") {
      setCanUseAi(true);
      return;
    }
    fetch("/api/user/preferences", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { user?: { hasActiveSubscription?: boolean } } | null) => {
        setCanUseAi(Boolean(data?.user?.hasActiveSubscription));
      })
      .catch(() => setCanUseAi(null));
  }, [session?.user?.role]);

  const filteredQuestions = React.useMemo(() => {
    if (!result) return [];
    return result.questions.filter((q) => {
      if (filter === "wrong") return q.selectedOption !== null && q.isCorrect === false;
      if (filter === "skipped") return q.selectedOption === null;
      if (filter === "correct") return q.isCorrect === true;
      return true;
    });
  }, [result, filter]);

  const openAiCoach = (q: ReviewedQuestionDto) => {
    if (canUseAi === false) {
      router.push("/pricing?from=ai-explain");
      return;
    }
    setAiTarget({
      questionId: q.id,
      snippet: pickLocalized(lang, q.questionTextBn, q.questionTextEn),
    });
    setAiDrawerOpen(true);
  };

  const user = session?.user as
    | { name?: string | null; email?: string | null; role?: "STUDENT" | "ADMIN"; stream?: string | null }
    | undefined;

  return (
    <DashboardShell role="STUDENT" user={user ?? null}>
      <div className="mx-auto w-full max-w-5xl space-y-6">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button asChild variant="ghost" size="sm" className="gap-1.5 text-brand-muted">
            <Link href="/dashboard">
              <ArrowLeft className="h-4 w-4" />
              {pickLocalized(lang, "ড্যাশবোর্ডে ফিরুন", "Back to Dashboard")}
            </Link>
          </Button>

          {result && (
            <div className="flex flex-wrap items-center gap-2">
              <Button asChild variant="outline" size="sm">
                <Link href={`/leaderboard?examId=${result.exam.id}`}>
                  <Trophy className="h-4 w-4 text-brand" />
                  {pickLocalized(lang, "লিডারবোর্ড", "Leaderboard")}
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href="/mistakes">
                  <BookOpen className="h-4 w-4 text-exam-flagged" />
                  {pickLocalized(lang, "ভুলের খাতা", "Mistake Logbook")}
                </Link>
              </Button>
              <Button
                asChild
                size="sm"
                className="bg-brand text-white hover:bg-brand-hover"
              >
                <Link href={`/exams/${result.exam.id}/take`}>
                  <RotateCcw className="h-4 w-4" />
                  {pickLocalized(lang, "পুনরায় দিন", "Retake")}
                </Link>
              </Button>
            </div>
          )}
        </div>

        {/* Loading */}
        {loading && (
          <div className="space-y-5">
            <Skeleton className="h-56 rounded-xl bg-white" />
            <Skeleton className="h-64 rounded-xl bg-white" />
            <Skeleton className="h-48 rounded-xl bg-white" />
          </div>
        )}

        {/* Error */}
        {error && !loading && (
          <Card className="border-exam-wrong/25 bg-red-50/70 p-6">
            <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
              <p className="text-sm font-medium text-exam-wrong">{error}</p>
              <Button variant="outline" size="sm" onClick={() => void loadResult()}>
                <RefreshCw className="h-4 w-4" />
                {pickLocalized(lang, "আবার চেষ্টা", "Retry")}
              </Button>
            </div>
          </Card>
        )}

        {/* Result Body */}
        {!loading && !error && result && (
          <>
            <ScoreSummaryCard result={result} lang={lang} />

            <BreakdownBars
              subjectBreakdown={result.subjectBreakdown}
              chapterBreakdown={result.chapterBreakdown}
              lang={lang}
            />

            {/* Question Review Section */}
            <div className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-lg font-bold text-brand-ink">
                  {pickLocalized(lang, "প্রশ্ন ও উত্তর পর্যালোচনা", "Question Review")}
                </h2>

                <Tabs
                  value={filter}
                  onValueChange={(v) => setFilter(v as FilterTab)}
                >
                  <TabsList className="grid grid-cols-4 bg-white border border-border sm:inline-flex">
                    <TabsTrigger
                      value="wrong"
                      className="text-xs data-[state=active]:bg-exam-wrong data-[state=active]:text-white"
                    >
                      {pickLocalized(lang, "ভুল", "Wrong")} (
                      {formatBengaliNumber(result.attempt.wrongCount, lang)})
                    </TabsTrigger>
                    <TabsTrigger
                      value="skipped"
                      className="text-xs data-[state=active]:bg-brand-muted data-[state=active]:text-white"
                    >
                      {pickLocalized(lang, "বাকি", "Skipped")} (
                      {formatBengaliNumber(result.attempt.skippedCount, lang)})
                    </TabsTrigger>
                    <TabsTrigger
                      value="correct"
                      className="text-xs data-[state=active]:bg-exam-correct data-[state=active]:text-white"
                    >
                      {pickLocalized(lang, "সঠিক", "Correct")} (
                      {formatBengaliNumber(result.attempt.correctCount, lang)})
                    </TabsTrigger>
                    <TabsTrigger
                      value="all"
                      className="text-xs data-[state=active]:bg-brand data-[state=active]:text-white"
                    >
                      {pickLocalized(lang, "সব", "All")} (
                      {formatBengaliNumber(result.questions.length, lang)})
                    </TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>

              {filteredQuestions.length === 0 ? (
                <Card className="border-border bg-white p-8 text-center">
                  <p className="text-sm text-brand-muted">
                    {pickLocalized(
                      lang,
                      "এই ফিল্টারে কোনো প্রশ্ন নেই।",
                      "No questions in this filter."
                    )}
                  </p>
                </Card>
              ) : (
                <div className="space-y-4">
                  {filteredQuestions.map((q) => {
                    const isSkipped = q.selectedOption === null;
                    const isCorrect = q.isCorrect === true;
                    const explanation = pickLocalized(
                      lang,
                      q.explanationBn,
                      q.explanationEn
                    );
                    const examTrap = pickLocalized(lang, q.examTrapBn, q.examTrapEn);

                    return (
                      <Card
                        key={q.id}
                        className={cn(
                          "border-border bg-white shadow-sm",
                          !isSkipped && !isCorrect && "border-l-4 border-l-exam-wrong",
                          isCorrect && "border-l-4 border-l-exam-correct"
                        )}
                      >
                        <CardHeader className="flex flex-col gap-2 border-b border-border/70 p-4 pb-3 sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-latin text-xs font-bold tabular-nums text-brand-ink">
                              Q{formatBengaliNumber(q.position, lang)}
                            </span>
                            <Badge className="bg-brand-tint text-[11px] text-brand hover:bg-brand-tint">
                              {pickLocalized(lang, q.subjectNameBn, q.subjectNameEn)}
                            </Badge>
                            {(q.chapterNameBn || q.chapterNameEn) && (
                              <Badge variant="outline" className="text-[11px] text-brand-muted">
                                {pickLocalized(lang, q.chapterNameBn, q.chapterNameEn)}
                              </Badge>
                            )}
                            {q.sourceYear && (
                              <Badge variant="outline" className="font-latin text-[10px] text-[#16301c] border-[#16301c]/20 bg-[#eef5f0]">
                                {q.sourceYear}
                              </Badge>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            {isSkipped ? (
                              <Badge variant="outline" className="gap-1 text-xs text-brand-muted">
                                <SkipForward className="h-3 w-3" />
                                {pickLocalized(lang, "উত্তর দেননি", "Skipped")}
                              </Badge>
                            ) : isCorrect ? (
                              <Badge className="gap-1 bg-green-50 text-xs text-exam-correct hover:bg-green-50">
                                <CheckCircle2 className="h-3 w-3" />
                                {pickLocalized(lang, "সঠিক (+১)", "Correct (+1)")}
                              </Badge>
                            ) : (
                              <Badge className="gap-1 bg-red-50 text-xs text-exam-wrong hover:bg-red-50">
                                <XCircle className="h-3 w-3" />
                                {pickLocalized(lang, "ভুল", "Wrong")} (-
                                {formatBengaliNumber(result.exam.negativeMark.toFixed(2), lang)})
                              </Badge>
                            )}

                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => openAiCoach(q)}
                              className="h-7 gap-1 border-[#16301c]/30 bg-[#eef5f0] px-2.5 text-[11px] font-semibold text-[#16301c] hover:bg-[#16301c] hover:text-white"
                            >
                              {canUseAi === false ? (
                                <Lock className="h-3 w-3" />
                              ) : (
                                <Sparkles className="h-3 w-3" />
                              )}
                              {canUseAi === false
                                ? pickLocalized(lang, "AI ব্যাখ্যা • ৳৯৯", "AI Explain • ৳99")
                                : pickLocalized(lang, "AI ব্যাখ্যা", "Ask SeatReady AI")}
                            </Button>
                          </div>
                        </CardHeader>

                        <CardContent className="space-y-4 p-4 sm:p-5">
                          <p className="whitespace-pre-line text-sm font-medium leading-relaxed text-brand-ink sm:text-[15px]">
                            {pickLocalized(lang, q.questionTextBn, q.questionTextEn)}
                          </p>

                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {OPTIONS.map((opt) => {
                              const isCorrectOpt = opt === q.correctOption;
                              const isSelectedWrong =
                                opt === q.selectedOption && !isCorrectOpt;

                              return (
                                <div
                                  key={opt}
                                  className={cn(
                                    "flex items-center gap-2.5 rounded-lg border px-3 py-2 text-sm",
                                    isCorrectOpt
                                      ? "border-exam-correct bg-green-50 font-medium text-exam-correct"
                                      : isSelectedWrong
                                      ? "border-exam-wrong bg-red-50 font-medium text-exam-wrong"
                                      : "border-border bg-white text-brand-muted"
                                  )}
                                >
                                  <span
                                    className={cn(
                                      "flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-latin text-xs font-bold",
                                      isCorrectOpt
                                        ? "bg-exam-correct text-white"
                                        : isSelectedWrong
                                        ? "bg-exam-wrong text-white"
                                        : "bg-exam-surface text-brand-ink"
                                    )}
                                  >
                                    {opt}
                                  </span>
                                  <span className="flex-1">{optionText(q, opt, lang)}</span>
                                  {isCorrectOpt && (
                                    <CheckCircle2 className="h-4 w-4 shrink-0 text-exam-correct" />
                                  )}
                                  {isSelectedWrong && (
                                    <XCircle className="h-4 w-4 shrink-0 text-exam-wrong" />
                                  )}
                                </div>
                              );
                            })}
                          </div>

                          {/* Explanation */}
                          {explanation && (
                            <div className="rounded-lg border border-brand/15 bg-brand-tint/50 p-3.5 text-sm">
                              <p className="mb-1 text-xs font-semibold text-brand">
                                {pickLocalized(lang, "ব্যাখ্যা:", "Explanation:")}
                              </p>
                              <p className="whitespace-pre-line leading-relaxed text-brand-ink">
                                {explanation}
                              </p>
                            </div>
                          )}

                          {/* Exam Trap Callout */}
                          {examTrap && (
                            <div className="rounded-lg border border-exam-flagged/30 bg-amber-50 p-3 text-sm">
                              <p className="mb-0.5 flex items-center gap-1.5 text-xs font-semibold text-exam-flagged">
                                <AlertTriangle className="h-3.5 w-3.5" />
                                {pickLocalized(lang, "পরীক্ষার ফাঁদ সতর্কতা", "Exam Trap")}
                              </p>
                              <p className="whitespace-pre-line text-amber-900">
                                {examTrap}
                              </p>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <AiExplainDrawer
        open={aiDrawerOpen}
        onOpenChange={setAiDrawerOpen}
        questionId={aiTarget?.questionId ?? null}
        attemptId={attemptId || null}
        questionSnippet={aiTarget?.snippet ?? ""}
        lang={lang}
      />
    </DashboardShell>
  );
}
