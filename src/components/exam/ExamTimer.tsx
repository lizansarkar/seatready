"use client";

import * as React from "react";
import { Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatBengaliNumber, type Language } from "@/types/seatready";

interface ExamTimerProps {
  remainingSeconds: number;
  lang: Language;
  className?: string;
}

function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, "0");
}

export function ExamTimer({ remainingSeconds, lang, className }: ExamTimerProps) {
  const hours = Math.floor(remainingSeconds / 3600);
  const minutes = Math.floor((remainingSeconds % 3600) / 60);
  const seconds = remainingSeconds % 60;

  const formattedRaw =
    hours > 0
      ? `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`
      : `${pad2(minutes)}:${pad2(seconds)}`;
  const formatted = formatBengaliNumber(formattedRaw, lang);

  const isCritical = remainingSeconds <= 60;
  const isWarning = !isCritical && remainingSeconds <= 300;

  return (
    <div
      role="timer"
      aria-live="off"
      aria-label={`Time remaining ${formattedRaw}`}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-latin text-sm font-bold tabular-nums transition-colors sm:px-3 sm:text-base",
        isCritical
          ? "border-exam-wrong/40 bg-red-50 text-exam-wrong"
          : isWarning
          ? "border-exam-flagged/40 bg-amber-50 text-exam-flagged"
          : "border-brand/20 bg-brand-tint text-brand",
        className
      )}
    >
      <Clock
        className={cn("h-4 w-4 shrink-0", isCritical && "animate-pulse")}
        aria-hidden="true"
      />
      <span>{formatted}</span>
    </div>
  );
}
