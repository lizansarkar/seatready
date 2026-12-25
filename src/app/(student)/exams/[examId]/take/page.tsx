"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  CloudOff,
  Crown,
  Grid3X3,
  Languages,
  List,
  Loader2,
  Lock,
  RefreshCw,
  Send,
  Square,
} from "lucide-react";

import { ExamTimer } from "@/components/exam/ExamTimer";
import { OmrPalette } from "@/components/exam/OmrPalette";
import { QuestionCard } from "@/components/exam/QuestionCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useExamSession } from "@/hooks/useExamSession";
import { useLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  type ActiveAttemptQuestionDto,
  formatBengaliNumber,
  pickLocalized,
} from "@/types/seatready";

// Fallback inline icon for saved state in case CloudCheck isn't in lucide version
function SyncPill({
  status,
  lang,
  onRetry,
}: {
  status: "saved" | "syncing" | "offline" | "error";
  lang: "BN" | "EN";
  onRetry: () => void;
}) {
  if (status === "syncing") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white px-2.5 py-1 text-[11px] font-medium text-brand-muted">
        <Loader2 className="h-3 w-3 animate-spin text-brand" />
        <span className="hidden sm:inline">
          {pickLocalized(lang, "সেভ হচ্ছে...", "Saving...")}
        </span>
      </span>
    );
  }
  if (status === "offline") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-exam-flagged/30 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-exam-flagged">
        <CloudOff className="h-3 w-3" />
        <span className="hidden sm:inline">
          {pickLocalized(lang, "অফলাইন সেভ", "Offline")}
        </span>
      </span>
    );
  }
  if (status === "error") {
    return (
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-1.5 rounded-full border border-exam-wrong/30 bg-red-50 px-2.5 py-1 text-[11px] font-medium text-exam-wrong hover:bg-red-100"
      >
        <RefreshCw className="h-3 w-3" />
        <span className="hidden sm:inline">
          {pickLocalized(lang, "পুনরায় চেষ্টা", "Retry sync")}
        </span>
      </button>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-exam-correct/25 bg-green-50 px-2.5 py-1 text-[11px] font-medium text-exam-correct">
      <span className="h-2 w-2 rounded-full bg-exam-correct" />
      <span className="hidden sm:inline">
        {pickLocalized(lang, "সংরক্ষিত", "Saved")}
      </span>
    </span>
  );
}

export default function TakeExamPage() {
  const params = useParams<{ examId: string }>();
  const examId = params?.examId ?? "";
  const { lang, toggleLanguage } = useLanguage();

  const {
    loading,
    error,
    errorCode,
    exam,
    questions,
    answers,
    resumed,
    remainingSeconds,
    syncStatus,
    isSubmitting,
    currentIndex,
    setCurrentIndex,
    viewMode,
    setViewMode,
    counts,
    selectOption,
    clearOption,
    toggleFlag,
    submitExam,
    retrySync,
  } = useExamSession(examId);

  const [mobileOmrOpen, setMobileOmrOpen] = React.useState(false);
  const [submitDialogOpen, setSubmitDialogOpen] = React.useState(false);
  const questionRefs = React.useRef<Record<string, HTMLDivElement | null>>({});

  const groupedBySubject = React.useMemo(() => {
    const groups: {
      subjectId: string;
      subjectNameBn: string;
      subjectNameEn: string;
      items: { question: ActiveAttemptQuestionDto; index: number }[];
    }[] = [];

    questions.forEach((question, index) => {
      const last = groups[groups.length - 1];
      if (last && last.subjectId === question.subjectId) {
        last.items.push({ question, index });
      } else {
        groups.push({
          subjectId: question.subjectId,
          subjectNameBn: question.subjectNameBn,
          subjectNameEn: question.subjectNameEn,
          items: [{ question, index }],
        });
      }
    });

    return groups;
  }, [questions]);

  const handleJump = React.useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(questions.length - 1, index));
      setCurrentIndex(clamped);
      setMobileOmrOpen(false);

      if (viewMode === "list") {
        const targetQuestion = questions[clamped];
        if (targetQuestion) {
          const el = questionRefs.current[targetQuestion.id];
          el?.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      } else if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    },
    [questions, setCurrentIndex, viewMode]
  );

  // Loading state
  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-exam-surface p-6 text-center">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-brand text-white shadow-sm">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
        <h2 className="text-lg font-semibold text-brand-ink">
          {pickLocalized(lang, "পরীক্ষার প্রশ্নপত্র প্রস্তুত হচ্ছে...", "Preparing your exam paper...")}
        </h2>
        <p className="mt-1 text-sm text-brand-muted">
          {pickLocalized(
            lang,
            "সার্ভার-সিঙ্কড টাইমার এবং OMR শিট লোড করা হচ্ছে।",
            "Syncing server timer and loading your OMR sheet."
          )}
        </p>
      </div>
    );
  }

  // Error states
  if (error || !exam) {
    if (errorCode === "SUBSCRIPTION_REQUIRED") {
      return (
        <div className="flex min-h-screen items-center justify-center bg-exam-surface p-4">
          <Card className="w-full max-w-md border-brand/20 bg-white text-center shadow-sm">
            <CardContent className="space-y-4 p-8">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-exam-flagged">
                <Lock className="h-7 w-7" />
              </div>
              <div className="space-y-1.5">
                <h1 className="text-xl font-bold text-brand-ink">
                  {pickLocalized(
                    lang,
                    "প্রিমিয়াম সাবস্ক্রিপশন প্রয়োজন",
                    "Pro Subscription Required"
                  )}
                </h1>
                <p className="text-sm text-brand-muted">
                  {pickLocalized(
                    lang,
                    "এই পূর্ণাঙ্গ মক টেস্টটিতে অংশ নিতে SeatReady প্রো প্ল্যানে আপগ্রেড করুন।",
                    "Upgrade to SeatReady Pro to unlock this premium admission mock test."
                  )}
                </p>
              </div>
              <div className="flex flex-col gap-2 pt-2">
                <Button asChild className="bg-brand text-white hover:bg-brand-hover">
                  <Link href="/pricing">
                    <Crown className="h-4 w-4" />
                    {pickLocalized(lang, "প্ল্যান দেখুন", "View Pricing Plans")}
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href="/exams">
                    {pickLocalized(lang, "ফ্রি পরীক্ষায় ফিরে যান", "Back to Free Exams")}
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      );
    }

    if (errorCode === "UNAUTHORIZED") {
      return (
        <div className="flex min-h-screen items-center justify-center bg-exam-surface p-4">
          <Card className="w-full max-w-md border-border bg-white text-center shadow-sm">
            <CardContent className="space-y-4 p-8">
              <AlertCircle className="mx-auto h-10 w-10 text-brand" />
              <h1 className="text-xl font-bold text-brand-ink">
                {pickLocalized(lang, "পরীক্ষা দিতে লগইন করুন", "Sign in to take this exam")}
              </h1>
              <p className="text-sm text-brand-muted">
                {pickLocalized(
                  lang,
                  "আপনার উত্তর ও র‍্যাংক সংরক্ষণের জন্য লগইন থাকা আবশ্যক।",
                  "An account is required to track your timer, answers, and merit rank."
                )}
              </p>
              <Button asChild className="w-full bg-brand text-white hover:bg-brand-hover">
                <Link href={`/login?callbackUrl=/exams/${examId}/take`}>
                  {pickLocalized(lang, "লগইন করুন", "Sign In")}
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      );
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-exam-surface p-4">
        <Card className="w-full max-w-md border-border bg-white text-center shadow-sm">
          <CardContent className="space-y-4 p-8">
            <AlertCircle className="mx-auto h-10 w-10 text-exam-wrong" />
            <h1 className="text-lg font-bold text-brand-ink">
              {pickLocalized(lang, "পরীক্ষা শুরু করা যায়নি", "Could not start exam")}
            </h1>
            <p className="text-sm text-brand-muted">{error}</p>
            <div className="flex justify-center gap-2">
              <Button asChild variant="outline">
                <Link href="/exams">
                  {pickLocalized(lang, "পরীক্ষা তালিকা", "Back to Exams")}
                </Link>
              </Button>
              <Button
                className="bg-brand text-white hover:bg-brand-hover"
                onClick={() => window.location.reload()}
              >
                <RefreshCw className="h-4 w-4" />
                {pickLocalized(lang, "আবার চেষ্টা", "Retry")}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const currentQuestion = questions[currentIndex];
  const currentAnswer = currentQuestion ? answers[currentQuestion.id] : undefined;

  return (
    <div className="flex min-h-screen flex-col bg-exam-surface">
      {/* Distraction-Free Sticky Exam Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-5">
          {/* Left: Back + Title */}
          <div className="flex min-w-0 items-center gap-2.5">
            <Button
              asChild
              variant="ghost"
              size="icon"
              className="h-9 w-9 shrink-0 text-brand-muted hover:text-brand-ink"
              title={pickLocalized(lang, "পরীক্ষার তালিকায় ফিরুন", "Back to exams")}
            >
              <Link href="/exams">
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </Button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-sm font-bold text-brand-ink sm:text-base">
                  {pickLocalized(lang, exam.titleBn, exam.titleEn)}
                </h1>
                {resumed && (
                  <Badge className="hidden bg-amber-50 text-[10px] text-exam-flagged hover:bg-amber-50 md:inline-flex">
                    {pickLocalized(lang, "রিজিউমড", "Resumed")}
                  </Badge>
                )}
              </div>
              <p className="hidden truncate text-[11px] text-brand-muted sm:block">
                {pickLocalized(lang, exam.unitNameBn, exam.unitNameEn)} ·{" "}
                {formatBengaliNumber(questions.length, lang)}{" "}
                {pickLocalized(lang, "প্রশ্ন", "MCQs")} · -
                {formatBengaliNumber(exam.negativeMark.toFixed(2), lang)}
              </p>
            </div>
          </div>

          {/* Right: Controls */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <SyncPill status={syncStatus} lang={lang} onRetry={retrySync} />

            {/* View mode toggle */}
            <div className="hidden items-center rounded-lg border border-border bg-exam-surface p-0.5 md:inline-flex">
              <button
                type="button"
                onClick={() => setViewMode("single")}
                className={cn(
                  "inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors",
                  viewMode === "single"
                    ? "bg-white text-brand shadow-sm"
                    : "text-brand-muted hover:text-brand-ink"
                )}
              >
                <Square className="h-3 w-3" />
                {pickLocalized(lang, "একক", "Single")}
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={cn(
                  "inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors",
                  viewMode === "list"
                    ? "bg-white text-brand shadow-sm"
                    : "text-brand-muted hover:text-brand-ink"
                )}
              >
                <List className="h-3 w-3" />
                {pickLocalized(lang, "তালিকা", "List")}
              </button>
            </div>

            {/* Instant BN/EN Switcher */}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={toggleLanguage}
              className="h-9 gap-1 px-2.5 text-xs font-semibold"
              aria-label="Toggle language"
            >
              <Languages className="h-3.5 w-3.5 text-brand" />
              <span className="font-latin">{lang === "BN" ? "EN" : "BN"}</span>
            </Button>

            {/* Server-Synced Countdown Timer */}
            <ExamTimer remainingSeconds={remainingSeconds} lang={lang} />

            {/* Submit CTA */}
            <Button
              type="button"
              size="sm"
              disabled={isSubmitting}
              onClick={() => setSubmitDialogOpen(true)}
              className="hidden h-9 bg-brand px-3.5 text-xs font-semibold text-white hover:bg-brand-hover sm:inline-flex"
            >
              <Send className="h-3.5 w-3.5" />
              {pickLocalized(lang, "জমা দিন", "Submit")}
            </Button>
          </div>
        </div>

        {/* Mobile Secondary Toolbar */}
        <div className="flex items-center justify-between border-t border-border/70 bg-exam-surface/70 px-3 py-1.5 text-xs md:hidden">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setViewMode("single")}
              className={cn(
                "rounded-md px-2.5 py-1 font-medium",
                viewMode === "single" ? "bg-brand text-white" : "text-brand-muted"
              )}
            >
              {pickLocalized(lang, "একক প্রশ্ন", "Single")}
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={cn(
                "rounded-md px-2.5 py-1 font-medium",
                viewMode === "list" ? "bg-brand text-white" : "text-brand-muted"
              )}
            >
              {pickLocalized(lang, "সকল প্রশ্ন", "Subject List")}
            </button>
          </div>
          <span className="font-latin font-semibold tabular-nums text-brand">
            {formatBengaliNumber(counts.answered, lang)}/
            {formatBengaliNumber(counts.total, lang)}
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto flex w-full max-w-7xl flex-1 gap-6 px-3 py-5 pb-24 sm:px-5 lg:pb-8">
        {/* Question Canvas */}
        <section className="min-w-0 flex-1 space-y-5">
          {questions.length === 0 ? (
            <Card className="border-border bg-white p-10 text-center">
              <p className="text-sm text-brand-muted">
                {pickLocalized(
                  lang,
                  "এই পরীক্ষায় এখনো কোনো প্রশ্ন যোগ করা হয়নি।",
                  "No questions have been attached to this exam yet."
                )}
              </p>
            </Card>
          ) : viewMode === "single" && currentQuestion ? (
            <>
              <QuestionCard
                question={currentQuestion}
                questionNumber={currentIndex + 1}
                totalQuestions={questions.length}
                selectedOption={currentAnswer?.selectedOption ?? null}
                isFlagged={Boolean(currentAnswer?.isFlagged)}
                lang={lang}
                onSelect={selectOption}
                onClear={clearOption}
                onToggleFlag={toggleFlag}
                onPrev={() => handleJump(currentIndex - 1)}
                onNext={() => handleJump(currentIndex + 1)}
                enableKeyboardShortcuts
              />

              {/* Single-Mode Navigation Bar */}
              <div className="flex items-center justify-between gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleJump(currentIndex - 1)}
                  disabled={currentIndex === 0}
                  className="h-10 gap-1.5"
                >
                  <ChevronLeft className="h-4 w-4" />
                  {pickLocalized(lang, "পূর্ববর্তী", "Previous")}
                </Button>

                <span className="hidden text-xs font-medium text-brand-muted sm:inline">
                  {pickLocalized(lang, "প্রশ্ন", "Question")}{" "}
                  <strong className="font-latin text-brand-ink">
                    {formatBengaliNumber(currentIndex + 1, lang)}
                  </strong>{" "}
                  / {formatBengaliNumber(questions.length, lang)}
                </span>

                {currentIndex < questions.length - 1 ? (
                  <Button
                    type="button"
                    onClick={() => handleJump(currentIndex + 1)}
                    className="h-10 gap-1.5 bg-brand text-white hover:bg-brand-hover"
                  >
                    {pickLocalized(lang, "পরবর্তী", "Next")}
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button
                    type="button"
                    onClick={() => setSubmitDialogOpen(true)}
                    disabled={isSubmitting}
                    className="h-10 gap-1.5 bg-brand text-white hover:bg-brand-hover"
                  >
                    <Send className="h-4 w-4" />
                    {pickLocalized(lang, "জমা দিন", "Review & Submit")}
                  </Button>
                )}
              </div>
            </>
          ) : (
            /* Subject List Mode */
            <div className="space-y-8">
              {groupedBySubject.map((group) => (
                <div key={group.subjectId} className="space-y-3">
                  <div className="sticky top-[6.25rem] z-10 flex items-center justify-between rounded-lg border border-brand/20 bg-brand-tint/95 px-4 py-2 backdrop-blur-sm md:top-[4.5rem]">
                    <h2 className="text-sm font-bold text-brand">
                      {pickLocalized(lang, group.subjectNameBn, group.subjectNameEn)}
                    </h2>
                    <Badge variant="outline" className="border-brand/30 bg-white text-[11px] text-brand">
                      {formatBengaliNumber(group.items.length, lang)}{" "}
                      {pickLocalized(lang, "প্রশ্ন", "MCQs")}
                    </Badge>
                  </div>

                  <div className="space-y-4">
                    {group.items.map(({ question, index }) => {
                      const ans = answers[question.id];
                      return (
                        <div
                          key={question.id}
                          ref={(el) => {
                            questionRefs.current[question.id] = el;
                          }}
                        >
                          <QuestionCard
                            question={question}
                            questionNumber={index + 1}
                            totalQuestions={questions.length}
                            selectedOption={ans?.selectedOption ?? null}
                            isFlagged={Boolean(ans?.isFlagged)}
                            lang={lang}
                            onSelect={selectOption}
                            onClear={clearOption}
                            onToggleFlag={toggleFlag}
                            compact
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}

              <div className="flex justify-center pt-2">
                <Button
                  type="button"
                  size="lg"
                  disabled={isSubmitting}
                  onClick={() => setSubmitDialogOpen(true)}
                  className="bg-brand px-8 text-white hover:bg-brand-hover"
                >
                  <Send className="h-4 w-4" />
                  {pickLocalized(lang, "পরীক্ষা জমা দিন", "Submit Exam")}
                </Button>
              </div>
            </div>
          )}
        </section>

        {/* Desktop Sticky OMR Sidebar */}
        <aside className="hidden w-80 shrink-0 lg:block">
          <div className="sticky top-20 rounded-xl border border-border bg-white p-4 shadow-sm">
            <OmrPalette
              questions={questions}
              answers={answers}
              currentIndex={currentIndex}
              counts={counts}
              lang={lang}
              isSubmitting={isSubmitting}
              onJump={handleJump}
              onSubmit={() => void submitExam("MANUAL")}
              submitDialogOpen={submitDialogOpen}
              onSubmitDialogOpenChange={setSubmitDialogOpen}
            />
          </div>
        </aside>
      </main>

      {/* Mobile Bottom Action Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-white/95 px-3 py-2.5 backdrop-blur-sm lg:hidden">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setMobileOmrOpen(true)}
            className="flex-1 gap-1.5"
          >
            <Grid3X3 className="h-4 w-4 text-brand" />
            <span>{pickLocalized(lang, "OMR শিট", "OMR Sheet")}</span>
            <Badge className="ml-1 bg-brand-tint px-1.5 py-0 font-latin text-[11px] text-brand hover:bg-brand-tint">
              {formatBengaliNumber(counts.answered, lang)}/
              {formatBengaliNumber(counts.total, lang)}
            </Badge>
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={isSubmitting}
            onClick={() => setSubmitDialogOpen(true)}
            className="bg-brand px-5 text-white hover:bg-brand-hover"
          >
            <Send className="h-4 w-4" />
            {pickLocalized(lang, "জমা দিন", "Submit")}
          </Button>
        </div>
      </div>

      {/* Mobile OMR Sheet */}
      <Sheet open={mobileOmrOpen} onOpenChange={setMobileOmrOpen}>
        <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto bg-white p-5">
          <SheetHeader className="sr-only">
            <SheetTitle>{pickLocalized(lang, "OMR উত্তরপত্র", "OMR Sheet")}</SheetTitle>
          </SheetHeader>
          <OmrPalette
            questions={questions}
            answers={answers}
            currentIndex={currentIndex}
            counts={counts}
            lang={lang}
            isSubmitting={isSubmitting}
            onJump={handleJump}
            onSubmit={() => {
              setMobileOmrOpen(false);
              void submitExam("MANUAL");
            }}
            hideDialogTrigger
          />
          <Button
            type="button"
            onClick={() => {
              setMobileOmrOpen(false);
              setSubmitDialogOpen(true);
            }}
            disabled={isSubmitting}
            className="mt-4 h-10 w-full bg-brand text-white hover:bg-brand-hover"
          >
            <Send className="h-4 w-4" />
            {pickLocalized(lang, "পরীক্ষা জমা দিন", "Submit Exam")}
          </Button>
        </SheetContent>
      </Sheet>
    </div>
  );
}
