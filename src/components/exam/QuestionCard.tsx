"use client";

import * as React from "react";
import { Eraser, Flag } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  type ActiveAttemptQuestionDto,
  type Language,
  type OptionKey,
  formatBengaliNumber,
  pickLocalized,
} from "@/types/seatready";

const OPTIONS: OptionKey[] = ["A", "B", "C", "D"];

interface QuestionCardProps {
  question: ActiveAttemptQuestionDto;
  questionNumber: number;
  totalQuestions: number;
  selectedOption: OptionKey | null;
  isFlagged: boolean;
  lang: Language;
  onSelect: (questionId: string, option: OptionKey) => void;
  onClear: (questionId: string) => void;
  onToggleFlag: (questionId: string) => void;
  onPrev?: () => void;
  onNext?: () => void;
  enableKeyboardShortcuts?: boolean;
  compact?: boolean;
}

function getOptionText(
  question: ActiveAttemptQuestionDto,
  option: OptionKey,
  lang: Language
): string {
  switch (option) {
    case "A":
      return pickLocalized(lang, question.optionABn, question.optionAEn);
    case "B":
      return pickLocalized(lang, question.optionBBn, question.optionBEn);
    case "C":
      return pickLocalized(lang, question.optionCBn, question.optionCEn);
    case "D":
      return pickLocalized(lang, question.optionDBn, question.optionDEn);
  }
}

export function QuestionCard({
  question,
  questionNumber,
  totalQuestions,
  selectedOption,
  isFlagged,
  lang,
  onSelect,
  onClear,
  onToggleFlag,
  onPrev,
  onNext,
  enableKeyboardShortcuts = false,
  compact = false,
}: QuestionCardProps) {
  React.useEffect(() => {
    if (!enableKeyboardShortcuts) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key.toLowerCase();
      if (key === "1" || key === "a") {
        e.preventDefault();
        onSelect(question.id, "A");
      } else if (key === "2" || key === "b") {
        e.preventDefault();
        onSelect(question.id, "B");
      } else if (key === "3" || key === "c") {
        e.preventDefault();
        onSelect(question.id, "C");
      } else if (key === "4" || key === "d") {
        e.preventDefault();
        onSelect(question.id, "D");
      } else if (key === "f") {
        e.preventDefault();
        onToggleFlag(question.id);
      } else if (key === "arrowleft" && onPrev) {
        e.preventDefault();
        onPrev();
      } else if (key === "arrowright" && onNext) {
        e.preventDefault();
        onNext();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    enableKeyboardShortcuts,
    question.id,
    onSelect,
    onToggleFlag,
    onPrev,
    onNext,
  ]);

  const stem = pickLocalized(lang, question.questionTextBn, question.questionTextEn);
  const subjectName = pickLocalized(lang, question.subjectNameBn, question.subjectNameEn);
  const chapterName =
    question.chapterNameBn || question.chapterNameEn
      ? pickLocalized(lang, question.chapterNameBn, question.chapterNameEn)
      : null;

  return (
    <Card
      className={cn(
        "border-border bg-white shadow-sm",
        isFlagged && "border-exam-flagged/50"
      )}
    >
      <CardHeader
        className={cn(
          "flex flex-col gap-3 border-b border-border/80 sm:flex-row sm:items-start sm:justify-between",
          compact ? "p-4 pb-3" : "p-5 pb-4"
        )}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex h-7 items-center rounded-md bg-brand px-2.5 font-latin text-xs font-bold tabular-nums text-white">
            {pickLocalized(lang, "প্রশ্ন", "Q")}{" "}
            {formatBengaliNumber(questionNumber, lang)}
            {!compact && (
              <span className="ml-1 font-normal opacity-75">
                / {formatBengaliNumber(totalQuestions, lang)}
              </span>
            )}
          </span>
          <Badge className="bg-brand-tint text-[11px] font-medium text-brand hover:bg-brand-tint">
            {subjectName}
          </Badge>
          {chapterName && (
            <Badge variant="outline" className="text-[11px] font-normal text-brand-muted">
              {chapterName}
            </Badge>
          )}
          {question.sourceYear && (
            <Badge variant="outline" className="font-latin text-[11px] text-brand-muted">
              {question.sourceYear}
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onToggleFlag(question.id)}
            aria-pressed={isFlagged}
            className={cn(
              "h-8 gap-1.5 text-xs",
              isFlagged
                ? "border-exam-flagged bg-amber-50 text-exam-flagged hover:bg-amber-100"
                : "text-brand-muted hover:text-brand-ink"
            )}
          >
            <Flag className={cn("h-3.5 w-3.5", isFlagged && "fill-exam-flagged")} />
            {isFlagged
              ? pickLocalized(lang, "চিহ্নিত", "Flagged")
              : pickLocalized(lang, "রিভিউ চিহ্ন", "Flag")}
          </Button>
          {selectedOption && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onClear(question.id)}
              className="h-8 gap-1 text-xs text-brand-muted hover:text-exam-wrong"
            >
              <Eraser className="h-3.5 w-3.5" />
              {pickLocalized(lang, "মুছুন", "Clear")}
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className={cn("space-y-4", compact ? "p-4" : "p-5 sm:p-6")}>
        <p className="whitespace-pre-line text-base font-medium leading-relaxed text-brand-ink sm:text-[17px]">
          {stem}
        </p>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2" role="radiogroup">
          {OPTIONS.map((opt) => {
            const isSelected = selectedOption === opt;
            const text = getOptionText(question, opt, lang);
            return (
              <button
                key={opt}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => onSelect(question.id, opt)}
                className={cn(
                  "group flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-1 active:scale-[0.99]",
                  isSelected
                    ? "border-brand bg-brand text-white shadow-sm"
                    : "border-border bg-white text-brand-ink hover:border-brand/50 hover:bg-brand-tint/60"
                )}
              >
                <span
                  className={cn(
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border font-latin text-xs font-bold transition-colors",
                    isSelected
                      ? "border-white/40 bg-white text-brand"
                      : "border-border bg-exam-surface text-brand-ink group-hover:border-brand/40 group-hover:text-brand"
                  )}
                >
                  {opt}
                </span>
                <span className="flex-1 text-sm leading-snug sm:text-[15px]">{text}</span>
              </button>
            );
          })}
        </div>
      </CardContent>

      {enableKeyboardShortcuts && (onPrev || onNext) && (
        <CardFooter className="hidden items-center justify-between border-t border-border/70 bg-exam-surface/50 px-5 py-2.5 text-[11px] text-brand-muted sm:flex">
          <span>
            {pickLocalized(
              lang,
              "শর্টকাট: A–D / ১–৪ অপশন · F ফ্ল্যাগ · ← → পূর্ববর্তী/পরবর্তী",
              "Shortcuts: A–D / 1–4 select · F flag · ← → prev/next"
            )}
          </span>
        </CardFooter>
      )}
    </Card>
  );
}
