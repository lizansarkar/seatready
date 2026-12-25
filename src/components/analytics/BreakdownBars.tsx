"use client";

import * as React from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import {
  type ChapterBreakdownDto,
  type Language,
  type SubjectBreakdownDto,
  formatBengaliNumber,
  pickLocalized,
} from "@/types/seatready";

interface BreakdownBarsProps {
  subjectBreakdown: SubjectBreakdownDto[];
  chapterBreakdown: ChapterBreakdownDto[];
  lang: Language;
}

function StackedBar({
  total,
  correct,
  wrong,
  skipped,
}: {
  total: number;
  correct: number;
  wrong: number;
  skipped: number;
}) {
  const safeTotal = Math.max(1, total);
  const cPct = (correct / safeTotal) * 100;
  const wPct = (wrong / safeTotal) * 100;
  const sPct = (skipped / safeTotal) * 100;

  return (
    <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
      {cPct > 0 && (
        <div
          className="h-full bg-exam-correct transition-all duration-300"
          style={{ width: `${cPct}%` }}
        />
      )}
      {wPct > 0 && (
        <div
          className="h-full bg-exam-wrong transition-all duration-300"
          style={{ width: `${wPct}%` }}
        />
      )}
      {sPct > 0 && (
        <div
          className="h-full bg-gray-200 transition-all duration-300"
          style={{ width: `${sPct}%` }}
        />
      )}
    </div>
  );
}

export function BreakdownBars({
  subjectBreakdown,
  chapterBreakdown,
  lang,
}: BreakdownBarsProps) {
  const sortedChapters = React.useMemo(
    () =>
      [...chapterBreakdown].sort((a, b) => {
        if (a.wrong !== b.wrong) return b.wrong - a.wrong;
        return a.accuracyPercent - b.accuracyPercent;
      }),
    [chapterBreakdown]
  );

  return (
    <Card className="border-border bg-white shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-lg font-semibold text-brand-ink">
              {pickLocalized(lang, "দুর্বলতা বিশ্লেষণ", "Performance Breakdown")}
            </CardTitle>
            <CardDescription className="text-xs sm:text-sm">
              {pickLocalized(
                lang,
                "বিষয় ও অধ্যায়ভিত্তিক সঠিকতা এবং নেগেটিভ মার্ক ক্ষতির চিত্র।",
                "Subject-wise and chapter-wise accuracy across this attempt."
              )}
            </CardDescription>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-brand-muted">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm bg-exam-correct" />
              {pickLocalized(lang, "সঠিক", "Correct")}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm bg-exam-wrong" />
              {pickLocalized(lang, "ভুল", "Wrong")}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm bg-gray-200" />
              {pickLocalized(lang, "বাকি", "Skipped")}
            </span>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <Tabs defaultValue="subjects">
          <TabsList className="mb-4 bg-exam-surface">
            <TabsTrigger
              value="subjects"
              className="data-[state=active]:bg-brand data-[state=active]:text-white"
            >
              {pickLocalized(lang, "বিষয়ভিত্তিক", "By Subject")} (
              {formatBengaliNumber(subjectBreakdown.length, lang)})
            </TabsTrigger>
            <TabsTrigger
              value="chapters"
              className="data-[state=active]:bg-brand data-[state=active]:text-white"
            >
              {pickLocalized(lang, "অধ্যায়ভিত্তিক", "Weak Chapters")} (
              {formatBengaliNumber(sortedChapters.length, lang)})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="subjects" className="space-y-4">
            {subjectBreakdown.length === 0 ? (
              <p className="py-6 text-center text-sm text-brand-muted">
                {pickLocalized(lang, "কোনো তথ্য পাওয়া যায়নি।", "No subject breakdown available.")}
              </p>
            ) : (
              subjectBreakdown.map((sub) => (
                <div
                  key={sub.subjectId}
                  className="space-y-1.5 rounded-lg border border-border/70 bg-exam-surface/40 p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-brand-ink">
                      {pickLocalized(lang, sub.nameBn, sub.nameEn)}
                    </span>
                    <div className="flex items-center gap-3 text-xs">
                      <span className="font-latin font-semibold tabular-nums text-brand">
                        {pickLocalized(lang, "স্কোর:", "Score:")}{" "}
                        {formatBengaliNumber(sub.score.toFixed(2), lang)}
                      </span>
                      <span
                        className={cn(
                          "rounded px-1.5 py-0.5 font-latin font-bold tabular-nums",
                          sub.accuracyPercent >= 70
                            ? "bg-green-50 text-exam-correct"
                            : sub.accuracyPercent >= 45
                            ? "bg-amber-50 text-exam-flagged"
                            : "bg-red-50 text-exam-wrong"
                        )}
                      >
                        {formatBengaliNumber(sub.accuracyPercent.toFixed(0), lang)}%
                      </span>
                    </div>
                  </div>
                  <StackedBar
                    total={sub.total}
                    correct={sub.correct}
                    wrong={sub.wrong}
                    skipped={sub.skipped}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-brand-muted">
                    <span>
                      {pickLocalized(lang, "সঠিক", "Correct")}{" "}
                      <strong className="font-latin text-exam-correct">
                        {formatBengaliNumber(sub.correct, lang)}
                      </strong>{" "}
                      · {pickLocalized(lang, "ভুল", "Wrong")}{" "}
                      <strong className="font-latin text-exam-wrong">
                        {formatBengaliNumber(sub.wrong, lang)}
                      </strong>{" "}
                      · {pickLocalized(lang, "বাকি", "Skipped")}{" "}
                      <strong className="font-latin text-brand-ink">
                        {formatBengaliNumber(sub.skipped, lang)}
                      </strong>
                    </span>
                    {sub.negativeLoss > 0 && (
                      <span className="font-latin font-medium text-exam-wrong">
                        -{formatBengaliNumber(sub.negativeLoss.toFixed(2), lang)}{" "}
                        {pickLocalized(lang, "কাটা", "lost")}
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </TabsContent>

          <TabsContent value="chapters" className="space-y-3">
            {sortedChapters.length === 0 ? (
              <p className="py-6 text-center text-sm text-brand-muted">
                {pickLocalized(lang, "কোনো অধ্যায় তথ্য পাওয়া যায়নি।", "No chapter data available.")}
              </p>
            ) : (
              sortedChapters.map((ch, idx) => (
                <div
                  key={`${ch.subjectId}-${ch.chapterId ?? idx}`}
                  className="space-y-1.5 rounded-lg border border-border/70 p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium text-brand-ink">
                        {pickLocalized(lang, ch.nameBn, ch.nameEn)}
                      </p>
                      <p className="text-[11px] text-brand-muted">
                        {pickLocalized(lang, ch.subjectNameBn, ch.subjectNameEn)}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "rounded px-2 py-0.5 font-latin text-xs font-bold tabular-nums",
                        ch.accuracyPercent >= 70
                          ? "bg-green-50 text-exam-correct"
                          : ch.accuracyPercent >= 45
                          ? "bg-amber-50 text-exam-flagged"
                          : "bg-red-50 text-exam-wrong"
                      )}
                    >
                      {formatBengaliNumber(ch.accuracyPercent.toFixed(0), lang)}%
                    </span>
                  </div>
                  <StackedBar
                    total={ch.total}
                    correct={ch.correct}
                    wrong={ch.wrong}
                    skipped={ch.skipped}
                  />
                  <p className="text-[11px] text-brand-muted">
                    {formatBengaliNumber(ch.correct, lang)}/{formatBengaliNumber(ch.total, lang)}{" "}
                    {pickLocalized(lang, "সঠিক", "correct")}
                    {ch.wrong > 0 && (
                      <span className="ml-2 font-medium text-exam-wrong">
                        ({formatBengaliNumber(ch.wrong, lang)}{" "}
                        {pickLocalized(lang, "টি ভুল", "wrong")})
                      </span>
                    )}
                  </p>
                </div>
              ))
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
