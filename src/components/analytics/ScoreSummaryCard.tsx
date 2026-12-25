"use client";

import * as React from "react";
import {
  CheckCircle2,
  Clock,
  MinusCircle,
  SkipForward,
  Target,
  Trophy,
  XCircle,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  type AttemptResultDto,
  type Language,
  formatBengaliNumber,
  pickLocalized,
} from "@/types/seatready";

function formatDuration(seconds: number | null, lang: Language): string {
  if (seconds === null || seconds === undefined || seconds < 0) return "—";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  if (m >= 60) {
    const h = Math.floor(m / 60);
    const remM = m % 60;
    return `${formatBengaliNumber(h, lang)}${pickLocalized(lang, "ঘ ", "h ")}${formatBengaliNumber(remM, lang)}${pickLocalized(lang, "মি", "m")}`;
  }
  return `${formatBengaliNumber(m, lang)}${pickLocalized(lang, "মি ", "m ")}${formatBengaliNumber(s, lang)}${pickLocalized(lang, "সে", "s")}`;
}

interface ScoreSummaryCardProps {
  result: AttemptResultDto;
  lang: Language;
}

export function ScoreSummaryCard({ result, lang }: ScoreSummaryCardProps) {
  const { attempt, exam } = result;
  const percentOfMax =
    attempt.maxScore > 0 ? Math.max(0, Math.min(100, (attempt.score / attempt.maxScore) * 100)) : 0;

  return (
    <Card className="overflow-hidden border-border bg-white shadow-sm">
      {/* Top Band */}
      <div className="bg-brand px-5 py-6 text-white sm:px-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                className={cn(
                  "text-xs font-semibold",
                  attempt.passed
                    ? "bg-green-500/20 text-green-100 hover:bg-green-500/20"
                    : "bg-red-500/20 text-red-100 hover:bg-red-500/20"
                )}
              >
                {attempt.passed
                  ? pickLocalized(lang, "উত্তীর্ণ (PASS)", "PASSED")
                  : pickLocalized(lang, "অনুত্তীর্ণ (FAIL)", "BELOW PASS MARK")}
              </Badge>
              {attempt.isRankedAttempt ? (
                <Badge className="bg-white/15 text-xs text-white hover:bg-white/15">
                  {pickLocalized(lang, "র‍্যাংকড পরীক্ষা", "Ranked Attempt")}
                </Badge>
              ) : (
                <Badge className="bg-white/15 text-xs text-white/90 hover:bg-white/15">
                  {pickLocalized(lang, "প্র্যাকটিস রিটেক", "Practice Retake")}
                </Badge>
              )}
              {attempt.status === "AUTO_SUBMITTED" && (
                <Badge className="bg-amber-500/25 text-xs text-amber-100 hover:bg-amber-500/25">
                  {pickLocalized(lang, "সময় শেষে অটো-সাবমিট", "Auto-Submitted")}
                </Badge>
              )}
            </div>

            <h1 className="text-xl font-bold leading-snug sm:text-2xl">
              {pickLocalized(lang, exam.titleBn, exam.titleEn)}
            </h1>
            <p className="text-xs text-white/80 sm:text-sm">
              {pickLocalized(lang, exam.unitNameBn, exam.unitNameEn)} ·{" "}
              {pickLocalized(lang, "পাস মার্ক", "Pass mark")}:{" "}
              {formatBengaliNumber(exam.passMark.toFixed(2), lang)} ·{" "}
              {pickLocalized(lang, "নেগেটিভ", "Negative")}: -
              {formatBengaliNumber(exam.negativeMark.toFixed(2), lang)}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-5 rounded-xl bg-white/10 px-5 py-3.5 backdrop-blur-sm">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-white/75">
                {pickLocalized(lang, "চূড়ান্ত স্কোর", "Net Score")}
              </p>
              <p className="mt-0.5 font-latin text-3xl font-bold tabular-nums leading-none sm:text-4xl">
                {formatBengaliNumber(attempt.score.toFixed(2), lang)}
                <span className="ml-1 text-base font-normal text-white/70">
                  / {formatBengaliNumber(attempt.maxScore, lang)}
                </span>
              </p>
            </div>
            {attempt.rankCached !== null && (
              <div className="border-l border-white/20 pl-5">
                <p className="flex items-center gap-1 text-[11px] font-medium uppercase tracking-wider text-white/75">
                  <Trophy className="h-3 w-3" />
                  {pickLocalized(lang, "মেধা অবস্থান", "Rank")}
                </p>
                <p className="mt-0.5 font-latin text-2xl font-bold tabular-nums leading-none sm:text-3xl">
                  #{formatBengaliNumber(attempt.rankCached, lang)}
                </p>
                <p className="mt-0.5 text-[11px] text-white/75">
                  {pickLocalized(lang, "মোট", "of")}{" "}
                  {formatBengaliNumber(attempt.totalRankedParticipants, lang)}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Score Bar */}
        <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-white/15">
          <div
            className="h-full rounded-full bg-white transition-all duration-500"
            style={{ width: `${percentOfMax}%` }}
          />
        </div>
      </div>

      {/* Diagnostic Metric Tiles */}
      <CardContent className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 sm:p-5 lg:grid-cols-6">
        <div className="rounded-lg border border-exam-correct/20 bg-green-50/70 p-3">
          <div className="flex items-center gap-1.5 text-xs font-medium text-exam-correct">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {pickLocalized(lang, "সঠিক", "Correct")}
          </div>
          <p className="mt-1 font-latin text-xl font-bold tabular-nums text-exam-correct">
            {formatBengaliNumber(attempt.correctCount, lang)}
          </p>
        </div>

        <div className="rounded-lg border border-exam-wrong/20 bg-red-50/70 p-3">
          <div className="flex items-center gap-1.5 text-xs font-medium text-exam-wrong">
            <XCircle className="h-3.5 w-3.5" />
            {pickLocalized(lang, "ভুল", "Wrong")}
          </div>
          <p className="mt-1 font-latin text-xl font-bold tabular-nums text-exam-wrong">
            {formatBengaliNumber(attempt.wrongCount, lang)}
          </p>
        </div>

        <div className="rounded-lg border border-border bg-exam-surface p-3">
          <div className="flex items-center gap-1.5 text-xs font-medium text-brand-muted">
            <SkipForward className="h-3.5 w-3.5" />
            {pickLocalized(lang, "উত্তর না দেওয়া", "Skipped")}
          </div>
          <p className="mt-1 font-latin text-xl font-bold tabular-nums text-brand-ink">
            {formatBengaliNumber(attempt.skippedCount, lang)}
          </p>
        </div>

        <div className="rounded-lg border border-exam-wrong/20 bg-red-50/40 p-3">
          <div className="flex items-center gap-1.5 text-xs font-medium text-exam-wrong">
            <MinusCircle className="h-3.5 w-3.5" />
            {pickLocalized(lang, "নেগেটিভ ক্ষতি", "Neg. Loss")}
          </div>
          <p className="mt-1 font-latin text-xl font-bold tabular-nums text-exam-wrong">
            -{formatBengaliNumber(attempt.negativeLoss.toFixed(2), lang)}
          </p>
        </div>

        <div className="rounded-lg border border-brand/15 bg-brand-tint/60 p-3">
          <div className="flex items-center gap-1.5 text-xs font-medium text-brand">
            <Target className="h-3.5 w-3.5" />
            {pickLocalized(lang, "সঠিকতা", "Accuracy")}
          </div>
          <p className="mt-1 font-latin text-xl font-bold tabular-nums text-brand">
            {formatBengaliNumber(attempt.accuracyPercent.toFixed(1), lang)}%
          </p>
        </div>

        <div className="rounded-lg border border-border bg-exam-surface p-3">
          <div className="flex items-center gap-1.5 text-xs font-medium text-brand-muted">
            <Clock className="h-3.5 w-3.5" />
            {pickLocalized(lang, "ব্যবহৃত সময়", "Time Taken")}
          </div>
          <p className="mt-1 font-latin text-base font-bold tabular-nums text-brand-ink sm:text-lg">
            {formatDuration(attempt.durationSeconds, lang)}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
