"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  Check,
  CloudOff,
  Crown,
  Grid3X3,
  Languages,
  Loader2,
  Lock,
  Pause,
  Play,
  RefreshCw,
} from "lucide-react";

import { ExamTimer } from "@/components/exam/ExamTimer";
import { OmrPalette } from "@/components/exam/OmrPalette";
import { QuestionCard } from "@/components/exam/QuestionCard";
import { Logo } from "@/components/layout/Logo";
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
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/80 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
        <Loader2 className="h-3 w-3 animate-spin" />
        <span className="hidden md:inline">
          {pickLocalized(lang, "সেভ হচ্ছে...", "Saving...")}
        </span>
      </span>
    );
  }
  if (status === "offline") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
        <CloudOff className="h-3 w-3" />
        <span className="hidden md:inline">
          {pickLocalized(lang, "অফলাইনে সংরক্ষিত", "Saved offline")}
        </span>
      </span>
    );
  }
  if (status === "error") {
    return (
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-1.5 rounded-full border border-red-300 bg-red-50 px-3 py-1 text-xs font-semibold text-[#dc2626] hover:bg-red-100"
      >
        <RefreshCw className="h-3 w-3" />
        <span className="hidden md:inline">
          {pickLocalized(lang, "আবার সিঙ্ক", "Retry sync")}
        </span>
      </button>
    );
  }
  return (
    <span className="hidden items-center gap-1.5 rounded-full border border-amber-300/70 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 xl:inline-flex">
      <span className="h-2 w-2 rounded-full bg-[#16301c]" />
      {pickLocalized(lang, "অটো-সেভ চালু", "Auto-save active")}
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
    remainingSeconds,
    isPaused,
    isPauseBusy,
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
    togglePause,
  } = useExamSession(examId);

  const [mobileOmrOpen, setMobileOmrOpen] = React.useState(false);
  const [submitDialogOpen, setSubmitDialogOpen] = React.useState(false);
  const questionRefs = React.useRef<Record<string, HTMLDivElement | null>>({});

  // Subject groups with exact 1-based question number ranges (e.g. "হিসাববিজ্ঞান (১-৪)")
  const groupedBySubject = React.useMemo(() => {
    const groups: {
      subjectId: string;
      subjectNameBn: string;
      subjectNameEn: string;
      startPos: number;
      endPos: number;
      firstIndex: number;
      items: { question: ActiveAttemptQuestionDto; index: number }[];
    }[] = [];

    questions.forEach((question, index) => {
      const last = groups[groups.length - 1];
      if (last && last.subjectId === question.subjectId) {
        last.endPos = index + 1;
        last.items.push({ question, index });
      } else {
        groups.push({
          subjectId: question.subjectId,
          subjectNameBn: question.subjectNameBn,
          subjectNameEn: question.subjectNameEn,
          startPos: index + 1,
          endPos: index + 1,
          firstIndex: index,
          items: [{ question, index }],
        });
      }
    });

    return groups;
  }, [questions]);

  const subjectSummaryLine = React.useMemo(() => {
    if (!exam) return "";
    const parts = groupedBySubject.map(
      (g) =>
        `${pickLocalized(lang, g.subjectNameBn, g.subjectNameEn)} ${formatBengaliNumber(
          g.items.length,
          lang
        )}`
    );
    const totalLabel = `${formatBengaliNumber(questions.length, lang)} MCQ`;
    const passLabel = `${pickLocalized(lang, "পাস", "Pass")}: ${formatBengaliNumber(
      exam.passMark,
      lang
    )}`;
    const negLabel = `${pickLocalized(lang, "ভুল", "Wrong")}: -${formatBengaliNumber(
      exam.negativeMark.toFixed(2),
      lang
    )}`;
    return [parts.join(" + ") + (parts.length ? ` = ${totalLabel}` : totalLabel), passLabel, negLabel].join(
      " • "
    );
  }, [exam, groupedBySubject, questions.length, lang]);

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

  // Branded calm exam-paper loading screen
  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#f8faf8] p-6">
        <div className="fixed inset-x-0 top-0 z-50 h-1 overflow-hidden bg-[#eef5f0]">
          <div className="sr-loading-bar h-full w-1/3 rounded-full bg-[#16301c]" />
        </div>
        <div className="w-full max-w-md rounded-2xl border border-[#e5e7eb] bg-white p-8 text-center shadow-sm">
          <div className="flex justify-center">
            <Logo size="lg" />
          </div>
          <h2 className="mt-5 text-base font-bold text-[#0f1410]">
            {pickLocalized(lang, "পরীক্ষার প্রশ্নপত্র প্রস্তুত হচ্ছে...", "Preparing your exam paper...")}
          </h2>
          <p className="mt-1 text-xs text-[#4b5563]">
            {pickLocalized(
              lang,
              "সার্ভার-সিঙ্কড টাইমার এবং OMR শিট লোড করা হচ্ছে।",
              "Syncing server timer and loading your OMR sheet."
            )}
          </p>
          <div className="mx-auto mt-5 h-1.5 w-48 overflow-hidden rounded-full bg-[#eef5f0]">
            <div className="sr-loading-bar h-full w-1/3 rounded-full bg-[#16301c]" />
          </div>
        </div>
      </div>
    );
  }

  // Error states
  if (error || !exam) {
    if (errorCode === "SUBSCRIPTION_REQUIRED") {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#f8faf8] p-4">
          <Card className="w-full max-w-md border-[#16301c]/20 bg-white text-center shadow-sm">
            <CardContent className="space-y-4 p-8">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#eef5f0] text-[#16301c]">
                <Lock className="h-7 w-7" />
              </div>
              <div className="space-y-1.5">
                <h1 className="text-xl font-bold text-[#0f1410]">
                  {pickLocalized(
                    lang,
                    "প্রিমিয়াম সাবস্ক্রিপশন প্রয়োজন",
                    "Pro Subscription Required"
                  )}
                </h1>
                <p className="text-sm text-[#4b5563]">
                  {pickLocalized(
                    lang,
                    "এই পূর্ণাঙ্গ মক টেস্টটিতে অংশ নিতে মাত্র ৳৯৯/মাসে SeatReady প্রো প্ল্যানে আপগ্রেড করুন।",
                    "Upgrade to SeatReady Pro (starting at ৳99/month) to unlock this premium mock test."
                  )}
                </p>
              </div>
              <div className="flex flex-col gap-2 pt-2">
                <Button asChild className="bg-[#16301c] text-white hover:bg-[#1f4227]">
                  <Link href="/pricing">
                    <Crown className="h-4 w-4" />
                    {pickLocalized(lang, "প্ল্যান দেখুন (৳৯৯ থেকে)", "View Plans (from ৳99)")}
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
        <div className="flex min-h-screen items-center justify-center bg-[#f8faf8] p-4">
          <Card className="w-full max-w-md border-[#e5e7eb] bg-white text-center shadow-sm">
            <CardContent className="space-y-4 p-8">
              <AlertCircle className="mx-auto h-10 w-10 text-[#16301c]" />
              <h1 className="text-xl font-bold text-[#0f1410]">
                {pickLocalized(lang, "পরীক্ষা দিতে লগইন করুন", "Sign in to take this exam")}
              </h1>
              <Button asChild className="w-full bg-[#16301c] text-white hover:bg-[#1f4227]">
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
      <div className="flex min-h-screen items-center justify-center bg-[#f8faf8] p-4">
        <Card className="w-full max-w-md border-[#e5e7eb] bg-white text-center shadow-sm">
          <CardContent className="space-y-4 p-8">
            <AlertCircle className="mx-auto h-10 w-10 text-[#dc2626]" />
            <h1 className="text-lg font-bold text-[#0f1410]">
              {pickLocalized(lang, "পরীক্ষা শুরু করা যায়নি", "Could not start exam")}
            </h1>
            <p className="text-sm text-[#4b5563]">{error}</p>
            <div className="flex justify-center gap-2">
              <Button asChild variant="outline">
                <Link href="/exams">
                  {pickLocalized(lang, "পরীক্ষা তালিকা", "Back to Exams")}
                </Link>
              </Button>
              <Button
                className="bg-[#16301c] text-white hover:bg-[#1f4227]"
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
  const activeSubjectId = currentQuestion?.subjectId;

  return (
    <div className="flex min-h-screen flex-col bg-[#f8faf8]">
      {/* Reference-Matched Clean Sticky Exam Header */}
      <header className="sticky top-0 z-30 border-b border-[#e5e7eb] bg-white">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Left: MOCK badge + Title + single-line marks breakdown */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex shrink-0 items-center rounded-md bg-[#16301c] px-2 py-0.5 font-latin text-[11px] font-bold uppercase tracking-wide text-white">
                {exam.universityGroup}
              </span>
              <h1 className="truncate text-sm font-bold text-[#0f1410] sm:text-base">
                {pickLocalized(lang, exam.titleBn, exam.titleEn)}
              </h1>
            </div>
            <p className="mt-0.5 hidden truncate text-xs text-[#4b5563] sm:block">
              {subjectSummaryLine}
            </p>
          </div>

          {/* Right: Status Pill + Timer + Language + Pause + Submit */}
          <div className="flex shrink-0 items-center gap-2">
            <SyncPill status={syncStatus} lang={lang} onRetry={retrySync} />

            <ExamTimer remainingSeconds={remainingSeconds} lang={lang} />

            <button
              type="button"
              onClick={toggleLanguage}
              className="hidden h-9 items-center gap-1 rounded-xl border border-gray-200 bg-white px-2.5 text-xs font-semibold text-[#0f1410] hover:bg-[#eef5f0] sm:inline-flex"
              aria-label="Toggle language"
              title={pickLocalized(lang, "ভাষা পরিবর্তন", "Switch language")}
            >
              <Languages className="h-3.5 w-3.5 text-[#16301c]" />
              <span className="font-latin">{lang === "BN" ? "EN" : "BN"}</span>
            </button>

            <button
              type="button"
              onClick={() => void togglePause()}
              disabled={isPauseBusy || isSubmitting}
              className="inline-flex h-9 items-center gap-1 rounded-xl border border-amber-300/80 bg-amber-50 px-3 text-xs font-semibold text-amber-800 transition-colors hover:bg-amber-100 disabled:opacity-60"
              title={
                isPaused
                  ? pickLocalized(lang, "পরীক্ষা পুনরায় চালু করুন", "Resume exam timer")
                  : pickLocalized(lang, "সময় বিরত রাখুন (পরীক্ষা থেকে বের হবেন না)", "Pause exam timer")
              }
            >
              {isPaused ? (
                <>
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span className="hidden sm:inline">
                    {pickLocalized(lang, "চালু করুন", "Resume")}
                  </span>
                </>
              ) : (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">
                    {pickLocalized(lang, "বিরতি", "Pause")}
                  </span>
                </>
              )}
            </button>

            <Button
              type="button"
              disabled={isSubmitting}
              onClick={() => setSubmitDialogOpen(true)}
              className="hidden h-9 gap-1.5 rounded-xl bg-[#16301c] px-4 text-xs font-bold text-white hover:bg-[#1f4227] sm:inline-flex"
            >
              <Check className="h-4 w-4" />
              {pickLocalized(lang, "পরীক্ষা জমা দিন", "Submit Exam")}
            </Button>
          </div>
        </div>
      </header>

      {/* Real In-Exam Pause Overlay (never kicks user out, freezes timer!) */}
      {isPaused && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#f8faf8]/95 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={pickLocalized(lang, "পরীক্ষা বিরত আছে", "Exam paused")}
        >
          <div className="w-full max-w-md rounded-2xl border border-[#16301c]/20 bg-white p-7 text-center shadow-xl">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-700 ring-1 ring-amber-200">
              <Pause className="h-7 w-7" />
            </div>
            <h2 className="text-xl font-bold text-[#0f1410]">
              {pickLocalized(lang, "পরীক্ষা বিরত আছে", "Exam Paused")}
            </h2>
            <p className="mt-1.5 text-sm text-[#4b5563]">
              {pickLocalized(
                lang,
                "আপনার সময় এখন থেমে আছে এবং সকল উত্তর নিরাপদে সংরক্ষিত আছে।",
                "Your timer is frozen and all selected answers are safely saved."
              )}
            </p>

            <div className="mt-5 grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-xl border border-[#16301c]/20 bg-[#eef5f0] p-2.5">
                <p className="text-[11px] font-medium text-[#16301c]">
                  {pickLocalized(lang, "উত্তরিত", "Answered")}
                </p>
                <p className="text-lg font-extrabold tabular-nums text-[#16301c]">
                  {formatBengaliNumber(counts.answered, lang)}
                </p>
              </div>
              <div className="rounded-xl border border-amber-300/70 bg-amber-50 p-2.5">
                <p className="text-[11px] font-medium text-amber-800">
                  {pickLocalized(lang, "চিহ্নিত", "Flagged")}
                </p>
                <p className="text-lg font-extrabold tabular-nums text-amber-800">
                  {formatBengaliNumber(counts.flagged, lang)}
                </p>
              </div>
              <div className="rounded-xl border border-gray-200 bg-slate-50 p-2.5">
                <p className="text-[11px] font-medium text-[#4b5563]">
                  {pickLocalized(lang, "বাকি", "Left")}
                </p>
                <p className="text-lg font-extrabold tabular-nums text-[#0f1410]">
                  {formatBengaliNumber(counts.skipped, lang)}
                </p>
              </div>
            </div>

            <div className="mt-5 flex justify-center">
              <ExamTimer remainingSeconds={remainingSeconds} lang={lang} />
            </div>

            <div className="mt-6 flex flex-col gap-2.5">
              <Button
                type="button"
                size="lg"
                disabled={isPauseBusy}
                onClick={() => void togglePause()}
                className="h-12 w-full rounded-xl bg-[#16301c] text-sm font-bold text-white hover:bg-[#1f4227]"
              >
                {isPauseBusy ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {pickLocalized(lang, "চালু হচ্ছে...", "Resuming...")}
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 fill-current" />
                    {pickLocalized(lang, "পরীক্ষা পুনরায় শুরু করুন", "Resume Exam")}
                  </>
                )}
              </Button>
              <Link
                href="/dashboard"
                className="rounded-xl border border-gray-200 py-2.5 text-xs font-semibold text-[#4b5563] hover:bg-gray-50 hover:text-[#0f1410]"
              >
                {pickLocalized(
                  lang,
                  "ড্যাশবোর্ডে ফিরুন (পরে এখান থেকেই চালু করতে পারবেন)",
                  "Exit to Dashboard (resume anytime)"
                )}
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Main 2-Column Exam Hall Workspace */}
      <main className="mx-auto flex w-full max-w-[1360px] flex-1 gap-6 px-4 py-5 pb-24 sm:px-6 sm:py-6 lg:pb-10">
        {/* Left Column: Subject Range Bar + Question Canvas */}
        <section className="min-w-0 flex-1 space-y-5">
          {/* Subject Range Bar + View Mode Toggle (matches reference screenshot!) */}
          <div className="flex flex-col gap-3 rounded-2xl border border-[#e5e7eb] bg-white p-2.5 shadow-sm md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              {groupedBySubject.map((g) => {
                const isActive = g.subjectId === activeSubjectId;
                const rangeLabel = `${formatBengaliNumber(g.startPos, lang)}-${formatBengaliNumber(
                  g.endPos,
                  lang
                )}`;
                return (
                  <button
                    key={g.subjectId}
                    type="button"
                    onClick={() => handleJump(g.firstIndex)}
                    className={cn(
                      "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                      isActive
                        ? "border-[#16301c]/35 bg-[#eef5f0] text-[#16301c]"
                        : "border-gray-200 bg-white text-[#4b5563] hover:border-[#16301c]/30 hover:text-[#16301c]"
                    )}
                  >
                    {pickLocalized(lang, g.subjectNameBn, g.subjectNameEn)}{" "}
                    <span className="tabular-nums opacity-80">({rangeLabel})</span>
                  </button>
                );
              })}
            </div>

            <div className="inline-flex shrink-0 self-start rounded-xl border border-gray-200 bg-gray-50 p-0.5 md:self-auto">
              <button
                type="button"
                onClick={() => setViewMode("single")}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                  viewMode === "single"
                    ? "bg-white text-[#0f1410] shadow-sm"
                    : "text-[#4b5563] hover:text-[#0f1410]"
                )}
              >
                {pickLocalized(lang, "১টি করে", "Single")}
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                  viewMode === "list"
                    ? "bg-white text-[#0f1410] shadow-sm"
                    : "text-[#4b5563] hover:text-[#0f1410]"
                )}
              >
                {pickLocalized(lang, "বিষয় অনুযায়ী সব", "All by Subject")}
              </button>
            </div>
          </div>

          {questions.length === 0 ? (
            <Card className="border-[#e5e7eb] bg-white p-10 text-center">
              <p className="text-sm text-[#4b5563]">
                {pickLocalized(
                  lang,
                  "এই পরীক্ষায় এখনো কোনো প্রশ্ন যোগ করা হয়নি।",
                  "No questions have been attached to this exam yet."
                )}
              </p>
            </Card>
          ) : viewMode === "single" && currentQuestion ? (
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
              onSubmit={() => setSubmitDialogOpen(true)}
              isFirst={currentIndex === 0}
              isLast={currentIndex === questions.length - 1}
              enableKeyboardShortcuts
            />
          ) : (
            <div className="space-y-8">
              {groupedBySubject.map((group) => (
                <div key={group.subjectId} className="space-y-4">
                  <div className="flex items-center justify-between rounded-xl border border-[#16301c]/20 bg-[#eef5f0] px-4 py-2.5">
                    <h2 className="text-sm font-bold text-[#16301c]">
                      {pickLocalized(lang, group.subjectNameBn, group.subjectNameEn)}{" "}
                      ({formatBengaliNumber(group.startPos, lang)}–
                      {formatBengaliNumber(group.endPos, lang)})
                    </h2>
                    <Badge variant="outline" className="border-[#16301c]/25 bg-white text-[11px] text-[#16301c]">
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
            </div>
          )}
        </section>

        {/* Right Sticky OMR Sheet Palette (exact reference width & spacing) */}
        <aside className="hidden w-[336px] shrink-0 lg:block">
          <div className="sticky top-[88px] rounded-2xl border border-[#e5e7eb] bg-white p-5 shadow-sm">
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
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#e5e7eb] bg-white px-3 py-2.5 shadow-sm lg:hidden">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setMobileOmrOpen(true)}
            className="flex-1 gap-1.5 rounded-xl"
          >
            <Grid3X3 className="h-4 w-4 text-[#16301c]" />
            <span>{pickLocalized(lang, "OMR প্যালেট", "OMR Sheet")}</span>
            <Badge className="ml-1 bg-[#eef5f0] px-1.5 py-0 font-latin text-[11px] text-[#16301c] hover:bg-[#eef5f0]">
              {formatBengaliNumber(counts.answered, lang)}/
              {formatBengaliNumber(counts.total, lang)}
            </Badge>
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={isSubmitting}
            onClick={() => setSubmitDialogOpen(true)}
            className="rounded-xl bg-[#16301c] px-5 text-white hover:bg-[#1f4227]"
          >
            <Check className="h-4 w-4" />
            {pickLocalized(lang, "জমা দিন", "Submit")}
          </Button>
        </div>
      </div>

      {/* Mobile OMR Sheet */}
      <Sheet open={mobileOmrOpen} onOpenChange={setMobileOmrOpen}>
        <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto bg-white p-5">
          <SheetHeader className="sr-only">
            <SheetTitle>{pickLocalized(lang, "OMR শিট প্যালেট", "OMR Sheet Palette")}</SheetTitle>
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
            className="mt-4 h-11 w-full rounded-xl bg-[#16301c] text-white hover:bg-[#1f4227]"
          >
            {pickLocalized(
              lang,
              "চূড়ান্ত সাবমিট ও রেজাল্ট বিশ্লেষণ",
              "Final Submit & View Results"
            )}
          </Button>
        </SheetContent>
      </Sheet>
    </div>
  );
}
