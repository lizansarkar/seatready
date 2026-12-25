"use client";

import * as React from "react";
import { Flag, Loader2, Send } from "lucide-react";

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

  const activeSubjectId = questions[currentIndex]?.subjectId;

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-brand-ink">
            {pickLocalized(lang, "OMR উত্তরপত্র", "OMR Sheet")}
          </h3>
          <p className="text-xs text-brand-muted">
            {formatBengaliNumber(counts.answered, lang)} /{" "}
            {formatBengaliNumber(counts.total, lang)}{" "}
            {pickLocalized(lang, "দাগানো হয়েছে", "answered")}
          </p>
        </div>
        <div className="h-2 w-20 overflow-hidden rounded-full bg-border">
          <div
            className="h-full bg-brand transition-all duration-300"
            style={{
              width: `${counts.total > 0 ? (counts.answered / counts.total) * 100 : 0}%`,
            }}
          />
        </div>
      </div>

      {/* Legend */}
      <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-border bg-exam-surface p-2 text-[11px]">
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 shrink-0 rounded-full bg-brand" />
          <span className="truncate text-brand-ink">
            {formatBengaliNumber(counts.answered, lang)}{" "}
            {pickLocalized(lang, "উত্তর", "Done")}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 shrink-0 rounded-full bg-exam-flagged" />
          <span className="truncate text-brand-ink">
            {formatBengaliNumber(counts.flagged, lang)}{" "}
            {pickLocalized(lang, "রিভিউ", "Flag")}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 shrink-0 rounded-full border border-border bg-gray-100" />
          <span className="truncate text-brand-muted">
            {formatBengaliNumber(counts.skipped, lang)}{" "}
            {pickLocalized(lang, "বাকি", "Left")}
          </span>
        </div>
      </div>

      {/* Subject Jump Pills */}
      {subjectGroups.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {subjectGroups.map((sub) => {
            const isCurrent = sub.subjectId === activeSubjectId;
            return (
              <button
                key={sub.subjectId}
                type="button"
                onClick={() => onJump(sub.firstIndex)}
                className={cn(
                  "rounded-md border px-2 py-1 text-[11px] font-medium transition-colors",
                  isCurrent
                    ? "border-brand bg-brand-tint text-brand"
                    : "border-border bg-white text-brand-muted hover:border-brand/40 hover:text-brand-ink"
                )}
              >
                {pickLocalized(lang, sub.labelBn, sub.labelEn)}
              </button>
            );
          })}
        </div>
      )}

      {/* Interactive 1–100 OMR Bubble Grid */}
      <div className="max-h-[420px] flex-1 overflow-y-auto pr-1">
        <div className="grid grid-cols-5 gap-2 sm:grid-cols-5">
          {questions.map((q, idx) => {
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
                  "relative flex h-9 w-full items-center justify-center rounded-full font-latin text-xs font-semibold tabular-nums transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
                  isFlagged && !isAnswered && "bg-exam-flagged text-white",
                  isFlagged && isAnswered && "bg-brand text-white ring-2 ring-exam-flagged",
                  !isFlagged && isAnswered && "bg-brand text-white",
                  !isFlagged &&
                    !isAnswered &&
                    "border border-border bg-gray-100 text-brand-muted hover:border-brand/40 hover:bg-brand-tint hover:text-brand",
                  isCurrent && "ring-2 ring-brand ring-offset-2"
                )}
              >
                <span>{formatBengaliNumber(idx + 1, lang)}</span>
                {isFlagged && isAnswered && (
                  <Flag
                    className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full bg-white p-0.5 text-exam-flagged fill-exam-flagged"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Submit Trigger */}
      {!hideDialogTrigger && (
        <Button
          type="button"
          onClick={() => setDialogOpen(true)}
          disabled={isSubmitting}
          className="h-10 w-full bg-brand font-semibold text-white hover:bg-brand-hover active:bg-brand-active"
        >
          <Send className="h-4 w-4" />
          {pickLocalized(lang, "পরীক্ষা জমা দিন", "Submit Exam")}
        </Button>
      )}

      {/* Confirmation Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md bg-white">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-brand-ink">
              {pickLocalized(
                lang,
                "পরীক্ষা জমা দিতে চান?",
                "Ready to submit your exam?"
              )}
            </DialogTitle>
            <DialogDescription className="text-sm text-brand-muted">
              {pickLocalized(
                lang,
                "জমা দেওয়ার পর উত্তর পরিবর্তন করা যাবে না। আপনার সারসংক্ষেপ দেখে নিন।",
                "Once submitted, you cannot modify your answers. Review your summary below."
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-3 gap-3 py-2 text-center">
            <div className="rounded-lg border border-brand/20 bg-brand-tint p-3">
              <p className="font-latin text-2xl font-bold tabular-nums text-brand">
                {formatBengaliNumber(counts.answered, lang)}
              </p>
              <p className="mt-0.5 text-xs font-medium text-brand-ink">
                {pickLocalized(lang, "উত্তর দেওয়া", "Answered")}
              </p>
            </div>
            <div className="rounded-lg border border-exam-flagged/25 bg-amber-50 p-3">
              <p className="font-latin text-2xl font-bold tabular-nums text-exam-flagged">
                {formatBengaliNumber(counts.flagged, lang)}
              </p>
              <p className="mt-0.5 text-xs font-medium text-brand-ink">
                {pickLocalized(lang, "ফ্ল্যাগ করা", "Flagged")}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-exam-surface p-3">
              <p className="font-latin text-2xl font-bold tabular-nums text-brand-muted">
                {formatBengaliNumber(counts.skipped, lang)}
              </p>
              <p className="mt-0.5 text-xs font-medium text-brand-muted">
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
              className="bg-brand text-white hover:bg-brand-hover"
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
