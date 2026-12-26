"use client";

import * as React from "react";
import { Loader2, Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { LocalAnswerState } from "@/hooks/useExamSession";
import { cn } from "@/lib/utils";
import {
  type ActiveAttemptQuestionDto,
  type Language,
  formatBengaliNumber,
  pickLocalized,
} from "@/types/seatready";

interface OmrPaletteProps {
  questions: ActiveAttemptQuestionDto[];
  answers: Record<string, LocalAnswerState>;
  currentIndex: number;
  counts: {
    answered: number;
    flagged: number;
    skipped: number;
    total: number;
  };
  lang: Language;
  isSubmitting: boolean;
  onJump: (index: number) => void;
  onSubmit: () => void;
  submitDialogOpen?: boolean;
  onSubmitDialogOpenChange?: (open: boolean) => void;
  hideDialogTrigger?: boolean;
}

function shortSubjectLabel(name: string): string {
  const firstWord = name.trim().split(/[\s&/]+/)[0] ?? name;
  return firstWord.length > 9 ? `${firstWord.slice(0, 8)}…` : firstWord;
}

export function OmrPalette({
  questions,
  answers,
  currentIndex,
  counts,
  lang,
  isSubmitting,
  onJump,
  onSubmit,
  submitDialogOpen: controlledOpen,
  onSubmitDialogOpenChange,
  hideDialogTrigger = false,
}: OmrPaletteProps) {
  const [internalOpen, setInternalOpen] = React.useState(false);
  const [subjectFilter, setSubjectFilter] = React.useState<string>("ALL");

  const dialogOpen = controlledOpen ?? internalOpen;
  const setDialogOpen = onSubmitDialogOpenChange ?? setInternalOpen;

  const subjectGroups = React.useMemo(() => {
    const seen = new Map<
      string,
      { subjectId: string; labelBn: string; labelEn: string; firstIndex: number; count: number }
    >();
    questions.forEach((q, idx) => {
      const existing = seen.get(q.subjectId);
      if (existing) {
        existing.count += 1;
      } else {
        seen.set(q.subjectId, {
          subjectId: q.subjectId,
          labelBn: q.subjectNameBn,
          labelEn: q.subjectNameEn,
          firstIndex: idx,
          count: 1,
        });
      }
    });
    return Array.from(seen.values());
  }, [questions]);

  const indexedQuestions = React.useMemo(() => {
    const all = questions.map((question, index) => ({ question, index }));
    if (subjectFilter === "ALL") return all;
    return all.filter((item) => item.question.subjectId === subjectFilter);
  }, [questions, subjectFilter]);

  return (
    <div className="flex h-full flex-col gap-4">
      {/* Header matching reference screenshot */}
      <div>
        <h3 className="text-[15px] font-bold text-[#0f1410]">
          {formatBengaliNumber(1, lang)}–{formatBengaliNumber(counts.total, lang)}{" "}
          {pickLocalized(lang, "OMR শিট প্যালেট", "OMR Sheet Palette")}
        </h3>
        <p className="mt-0.5 text-xs text-[#4b5563]">
          {pickLocalized(
            lang,
            "যেকোনো প্রশ্ন নম্বরে ক্লিক করে যাও",
            "Click any question number to jump"
          )}
        </p>
      </div>

      {/* 3 Clean Rounded Counter Cards (replaces cramped/messy round counters) */}
      <div className="grid grid-cols-3 gap-2.5 text-center">
        <div className="rounded-xl border border-[#16301c]/20 bg-[#eef5f0] px-2 py-2.5">
          <p className="text-[11px] font-medium text-[#16301c]">
            {pickLocalized(lang, "উত্তরিত", "Answered")}
          </p>
          <p className="mt-0.5 text-lg font-extrabold tabular-nums text-[#16301c]">
            {formatBengaliNumber(counts.answered, lang)}
          </p>
        </div>

        <div className="rounded-xl border border-amber-300/80 bg-amber-50 px-2 py-2.5">
          <p className="text-[11px] font-medium text-amber-800">
            {pickLocalized(lang, "চিহ্নিত", "Flagged")}
          </p>
          <p className="mt-0.5 text-lg font-extrabold tabular-nums text-amber-800">
            {formatBengaliNumber(counts.flagged, lang)}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-slate-50 px-2 py-2.5">
          <p className="text-[11px] font-medium text-[#4b5563]">
            {pickLocalized(lang, "বাকি", "Left")}
          </p>
          <p className="mt-0.5 text-lg font-extrabold tabular-nums text-[#0f1410]">
            {formatBengaliNumber(counts.skipped, lang)}
          </p>
        </div>
      </div>

      {/* Subject Filter Pills ("সব", short subject names) */}
      {subjectGroups.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSubjectFilter("ALL")}
            className={cn(
              "rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors",
              subjectFilter === "ALL"
                ? "border-[#16301c] bg-[#16301c] text-white"
                : "border-gray-200 bg-white text-[#4b5563] hover:border-[#16301c]/40 hover:text-[#16301c]"
            )}
          >
            {pickLocalized(lang, "সব", "All")}
          </button>
          {subjectGroups.map((sub) => {
            const isActive = subjectFilter === sub.subjectId;
            const fullName = pickLocalized(lang, sub.labelBn, sub.labelEn);
            return (
              <button
                key={sub.subjectId}
                type="button"
                title={fullName}
                onClick={() => setSubjectFilter(sub.subjectId)}
                className={cn(
                  "rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors",
                  isActive
                    ? "border-[#16301c] bg-[#16301c] text-white"
                    : "border-gray-200 bg-white text-[#4b5563] hover:border-[#16301c]/40 hover:text-[#16301c]"
                )}
              >
                {shortSubjectLabel(fullName)}
              </button>
            );
          })}
        </div>
      )}

      {/* 5-Column Rounded-Rectangle Question Number Grid (matches reference image) */}
      <div className="max-h-[300px] flex-1 overflow-y-auto pr-1">
        <div className="grid grid-cols-5 gap-2">
          {indexedQuestions.map(({ question: q, index: idx }) => {
            const ans = answers[q.id];
            const isAnswered = Boolean(ans?.selectedOption);
            const isFlagged = Boolean(ans?.isFlagged);
            const isCurrent = idx === currentIndex;

            return (
              <button
                key={q.id}
                type="button"
                onClick={() => onJump(idx)}
                aria-label={`Question ${idx + 1}${isAnswered ? ` answered ${ans?.selectedOption}` : " unanswered"}${isFlagged ? " flagged" : ""}`}
                className={cn(
                  "flex h-9 w-full items-center justify-center rounded-lg border text-xs font-bold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16301c]",
                  isFlagged && !isAnswered && "border-amber-500 bg-amber-500 text-white",
                  isFlagged &&
                    isAnswered &&
                    "border-[#16301c] bg-[#16301c] text-white ring-2 ring-amber-400",
                  !isFlagged && isAnswered && "border-[#16301c] bg-[#16301c] text-white",
                  !isFlagged &&
                    !isAnswered &&
                    "border-gray-200 bg-white text-[#0f1410] hover:border-[#16301c]/50 hover:bg-[#eef5f0]",
                  isCurrent && "ring-2 ring-[#16301c] ring-offset-1"
                )}
              >
                {formatBengaliNumber(idx + 1, lang)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Crisp 3-dot Legend */}
      <div className="flex items-center justify-between border-t border-gray-100 pt-3 text-xs text-[#4b5563]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#16301c]" />
          {pickLocalized(lang, "উত্তরিত", "Answered")}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
          {pickLocalized(lang, "পরে দেখব", "Flagged")}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-gray-200" />
          {pickLocalized(lang, "বাকি", "Left")}
        </span>
      </div>

      {/* Full-Width Deep Green Submit Button */}
      {!hideDialogTrigger && (
        <Button
          type="button"
          onClick={() => setDialogOpen(true)}
          disabled={isSubmitting}
          className="h-11 w-full rounded-xl bg-[#16301c] text-sm font-bold text-white shadow-sm hover:bg-[#1f4227] active:bg-[#0f2213]"
        >
          {pickLocalized(
            lang,
            "চূড়ান্ত সাবমিট ও রেজাল্ট বিশ্লেষণ",
            "Final Submit & View Results"
          )}
        </Button>
      )}

      {/* Confirmation Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md bg-white">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-[#0f1410]">
              {pickLocalized(
                lang,
                "পরীক্ষা জমা দিতে চান?",
                "Ready to submit your exam?"
              )}
            </DialogTitle>
            <DialogDescription className="text-sm text-[#4b5563]">
              {pickLocalized(
                lang,
                "জমা দেওয়ার পর উত্তর পরিবর্তন করা যাবে না। আপনার সারসংক্ষেপ দেখে নিন।",
                "Once submitted, you cannot modify your answers. Review your summary below."
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-3 gap-3 py-2 text-center">
            <div className="rounded-xl border border-[#16301c]/20 bg-[#eef5f0] p-3">
              <p className="font-latin text-2xl font-bold tabular-nums text-[#16301c]">
                {formatBengaliNumber(counts.answered, lang)}
              </p>
              <p className="mt-0.5 text-xs font-medium text-[#0f1410]">
                {pickLocalized(lang, "উত্তরিত", "Answered")}
              </p>
            </div>
            <div className="rounded-xl border border-amber-300/80 bg-amber-50 p-3">
              <p className="font-latin text-2xl font-bold tabular-nums text-amber-800">
                {formatBengaliNumber(counts.flagged, lang)}
              </p>
              <p className="mt-0.5 text-xs font-medium text-[#0f1410]">
                {pickLocalized(lang, "চিহ্নিত", "Flagged")}
              </p>
            </div>
            <div className="rounded-xl border border-gray-200 bg-slate-50 p-3">
              <p className="font-latin text-2xl font-bold tabular-nums text-[#4b5563]">
                {formatBengaliNumber(counts.skipped, lang)}
              </p>
              <p className="mt-0.5 text-xs font-medium text-[#4b5563]">
                {pickLocalized(lang, "বাকি", "Skipped")}
              </p>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => setDialogOpen(false)}
            >
              {pickLocalized(lang, "ফিরে যান", "Keep Working")}
            </Button>
            <Button
              type="button"
              disabled={isSubmitting}
              onClick={() => {
                setDialogOpen(false);
                onSubmit();
              }}
              className="bg-[#16301c] text-white hover:bg-[#1f4227]"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {pickLocalized(lang, "জমা হচ্ছে...", "Submitting...")}
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  {pickLocalized(lang, "নিশ্চিত জমা দিন", "Confirm Submit")}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
