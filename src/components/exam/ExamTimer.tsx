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
        "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-latin text-sm font-bold tabular-nums transition-colors sm:px-4 sm:py-2 sm:text-base",
        isCritical
          ? "border-red-300 bg-red-50 text-[#dc2626]"
          : isWarning
            ? "border-amber-300 bg-amber-50 text-amber-800"
            : "border-[#16301c]/20 bg-[#eef5f0] text-[#16301c]",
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
