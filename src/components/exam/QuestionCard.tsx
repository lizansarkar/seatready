"use client";

import * as React from "react";
import { ArrowLeft, ArrowRight, Star, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  type ActiveAttemptQuestionDto,
  type Language,
  type OptionKey,
  formatBengaliNumber,
  pickLocalized,
} from "@/types/seatready";

const OPTIONS: OptionKey[] = ["A", "B", "C", "D"];

const OPTION_LABELS_BN: Record<OptionKey, string> = {
  A: "ক",
  B: "খ",
  C: "গ",
  D: "ঘ",
};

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
  onSubmit?: () => void;
  isFirst?: boolean;
  isLast?: boolean;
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
  onSubmit,
  isFirst = false,
  isLast = false,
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
    <article
      className={cn(
        "rounded-2xl border bg-white shadow-sm transition-colors",
        isFlagged ? "border-amber-300" : "border-[#e5e7eb]",
        compact ? "p-4 sm:p-5" : "p-5 sm:p-7"
      )}
    >
      {/* Top Metadata Row: Question Pill + Subject + Chapter | Right: Source Origin Pill */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex h-7 items-center rounded-full bg-[#16301c] px-3 text-xs font-bold tabular-nums text-white">
            {pickLocalized(lang, "প্রশ্ন", "Q")}{" "}
            {formatBengaliNumber(questionNumber, lang)}
            {!compact && (
              <span className="ml-1 font-medium text-white/80">
                / {formatBengaliNumber(totalQuestions, lang)}
              </span>
            )}
          </span>
          <span className="inline-flex h-7 items-center rounded-full border border-[#16301c]/15 bg-[#eef5f0] px-3 text-xs font-semibold text-[#16301c]">
            {subjectName}
          </span>
          {chapterName && (
            <span className="inline-flex h-7 items-center rounded-full border border-gray-200 bg-gray-50 px-3 text-xs font-medium text-[#4b5563]">
              {chapterName}
            </span>
          )}
        </div>

        {/* Exact Question Source Badge (matches reference image top-right pill) */}
        {question.sourceYear && (
          <span
            className="inline-flex h-7 items-center rounded-full border border-[#16301c]/15 bg-[#eef5f0] px-3 font-latin text-xs font-semibold text-[#16301c]"
            title={pickLocalized(lang, "প্রশ্নের উৎস", "Question source")}
          >
            {question.sourceYear}
          </span>
        )}
      </div>

      {/* Question Stem */}
      <h2 className="mt-5 whitespace-pre-line text-[1.0625rem] font-semibold leading-[1.68] text-[#0f1410] sm:text-[1.18rem]">
        {stem}
      </h2>

      {/* Vertical Full-Width Option Cards (matches reference screenshot cleanly) */}
      <div className="mt-6 space-y-3" role="radiogroup">
        {OPTIONS.map((opt) => {
          const isSelected = selectedOption === opt;
          const text = getOptionText(question, opt, lang);
          const displayKey = lang === "BN" ? OPTION_LABELS_BN[opt] : opt;

          return (
            <button
              key={opt}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelect(question.id, opt)}
              className={cn(
                "group flex w-full items-center gap-3.5 rounded-xl border px-4 py-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16301c] focus-visible:ring-offset-1",
                isSelected
                  ? "border-[#16301c] bg-[#eef5f0] text-[#0f1410] shadow-sm"
                  : "border-[#e5e7eb] bg-white text-[#0f1410] hover:border-[#16301c]/40 hover:bg-[#f8faf8]"
              )}
            >
              <span
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-bold transition-colors",
                  isSelected
                    ? "border-[#16301c] bg-[#16301c] text-white"
                    : "border-gray-300 bg-white text-[#4b5563] group-hover:border-[#16301c]/50 group-hover:text-[#16301c]"
                )}
              >
                {displayKey}
              </span>
              <span className="flex-1 text-[0.95rem] font-medium leading-snug sm:text-base">
                {text}
              </span>
            </button>
          );
        })}
      </div>

      {/* Bottom Action Bar inside Card (matches reference screenshot) */}
      {!compact ? (
        <div className="mt-7 flex flex-wrap items-center justify-between gap-2.5 border-t border-gray-100 pt-5">
          {/* Left: Previous */}
          <button
            type="button"
            onClick={onPrev}
            disabled={isFirst || !onPrev}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-gray-200 bg-gray-50 px-4 text-sm font-medium text-[#4b5563] transition-colors hover:border-[#16301c]/30 hover:bg-[#eef5f0] hover:text-[#16301c] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {pickLocalized(lang, "পূর্ববর্তী", "Previous")}
          </button>

          {/* Center: Review Later + Clear/Skip */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleFlag(question.id)}
              aria-pressed={isFlagged}
              className={cn(
                "inline-flex h-10 items-center gap-1.5 rounded-xl border px-3.5 text-sm font-medium transition-colors",
                isFlagged
                  ? "border-amber-400 bg-amber-100 text-amber-900"
                  : "border-amber-300/80 bg-amber-50 text-amber-800 hover:bg-amber-100"
              )}
            >
              <Star
                className={cn("h-4 w-4", isFlagged && "fill-amber-600 text-amber-600")}
                aria-hidden="true"
              />
              {isFlagged
                ? pickLocalized(lang, "চিহ্নিত", "Flagged")
                : pickLocalized(lang, "পরে দেখব", "Review later")}
            </button>

            <button
              type="button"
              onClick={() => onClear(question.id)}
              disabled={!selectedOption}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 text-sm font-medium text-rose-700 transition-colors hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              {pickLocalized(lang, "মুছুন (স্কিপ)", "Clear")}
            </button>
          </div>

          {/* Right: Next or Submit */}
          {isLast && onSubmit ? (
            <button
              type="button"
              onClick={onSubmit}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#16301c] px-5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#1f4227]"
            >
              {pickLocalized(lang, "জমা দিন", "Review & Submit")}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onNext}
              disabled={!onNext}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#16301c] px-5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#1f4227] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {pickLocalized(lang, "পরবর্তী", "Next")}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-gray-100 pt-3">
          <button
            type="button"
            onClick={() => onToggleFlag(question.id)}
            aria-pressed={isFlagged}
            className={cn(
              "inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition-colors",
              isFlagged
                ? "border-amber-400 bg-amber-100 text-amber-900"
                : "border-amber-300/80 bg-amber-50 text-amber-800 hover:bg-amber-100"
            )}
          >
            <Star
              className={cn("h-3.5 w-3.5", isFlagged && "fill-amber-600 text-amber-600")}
              aria-hidden="true"
            />
            {pickLocalized(lang, "পরে দেখব", "Flag")}
          </button>
          {selectedOption && (
            <button
              type="button"
              onClick={() => onClear(question.id)}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              {pickLocalized(lang, "মুছুন", "Clear")}
            </button>
          )}
        </div>
      )}
    </article>
  );
}
