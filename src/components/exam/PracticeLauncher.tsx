"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Clock,
  GraduationCap,
  Loader2,
  Lock,
} from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  type Stream,
  formatBengaliNumber,
  pickLocalized,
} from "@/types/seatready";

interface UniversityStat {
  code: string;
  nameBn: string;
  nameEn: string;
  questionCount: number;
  yearCount: number;
}

interface YearStat {
  year: number;
  totalQuestions: number;
  subjects: {
    subjectId: string;
    nameBn: string;
    nameEn: string;
    count: number;
  }[];
}

interface TimePreset {
  durationMinutes: 10 | 15 | 30 | 60;
  targetQuestions: number;
}

const STREAM_LABELS: Record<string, { bn: string; en: string }> = {
  COMMERCE: { bn: "ব্যবসায় শিক্ষা (Commerce)", en: "Commerce" },
  SCIENCE: { bn: "বিজ্ঞান (Science)", en: "Science" },
  ARTS: { bn: "মানবিক (Arts)", en: "Arts" },
};

const DEFAULT_PRESETS: TimePreset[] = [
  { durationMinutes: 10, targetQuestions: 15 },
  { durationMinutes: 15, targetQuestions: 25 },
  { durationMinutes: 30, targetQuestions: 50 },
  { durationMinutes: 60, targetQuestions: 100 },
];

export function PracticeLauncher() {
  const router = useRouter();
  const { lang } = useLanguage();

  const [stream, setStream] = React.useState<Stream | null>(null);
  const [universities, setUniversities] = React.useState<UniversityStat[]>([]);
  const [loadingUnis, setLoadingUnis] = React.useState(true);

  const [selectedGroup, setSelectedGroup] = React.useState<string | null>(null);
  const [years, setYears] = React.useState<YearStat[]>([]);
  const [loadingYears, setLoadingYears] = React.useState(false);

  const [selectedYear, setSelectedYear] = React.useState<number | null>(null);
  const [durationMinutes, setDurationMinutes] = React.useState<10 | 15 | 30 | 60>(30);
  const [timePresets, setTimePresets] = React.useState<TimePreset[]>(DEFAULT_PRESETS);

  const [starting, setStarting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  // 1. Load ONLY the student's stream summary counts (tiny <1KB aggregate)
  React.useEffect(() => {
    let active = true;
    setLoadingUnis(true);
    fetch("/api/practice/options", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to load universities");
        return (await res.json()) as {
          stream: Stream;
          universities: UniversityStat[];
          timePresets: TimePreset[];
        };
      })
      .then((json) => {
        if (!active) return;
        setStream(json.stream);
        setUniversities(json.universities);
        if (json.timePresets?.length) setTimePresets(json.timePresets);

        // Pre-select the first university that has questions (e.g., GST for Commerce)
        const best =
          json.universities.find((u) => u.code === "GST" && u.questionCount > 0) ??
          json.universities.find((u) => u.questionCount > 0) ??
          json.universities[0];
        if (best) {
          setSelectedGroup(best.code);
        }
      })
      .catch(() => {
        if (active) {
          setError("Could not load university options.");
        }
      })
      .finally(() => {
        if (active) setLoadingUnis(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // 2. When university changes, fetch ONLY tiny year counts for THAT university + stream
  React.useEffect(() => {
    if (!selectedGroup) return;
    let active = true;
    setLoadingYears(true);
    setSelectedYear(null); // Require explicit year selection before enabling Start!
    setError(null);

    fetch(`/api/practice/options?universityGroup=${encodeURIComponent(selectedGroup)}`, {
      cache: "no-store",
    })
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to load years");
        return (await res.json()) as {
          years: YearStat[];
          timePresets: TimePreset[];
        };
      })
      .then((json) => {
        if (!active) return;
        setYears(json.years ?? []);
        if (json.timePresets?.length) setTimePresets(json.timePresets);
      })
      .catch(() => {
        if (active) {
          setYears([]);
          setError("Could not load available years.");
        }
      })
      .finally(() => {
        if (active) setLoadingYears(false);
      });

    return () => {
      active = false;
    };
  }, [selectedGroup]);

  const activeYearStat = years.find((y) => y.year === selectedYear) ?? null;
  const activePreset =
    timePresets.find((p) => p.durationMinutes === durationMinutes) ?? DEFAULT_PRESETS[2];
  const actualQuestionCount = activeYearStat
    ? Math.min(activeYearStat.totalQuestions, activePreset.targetQuestions)
    : activePreset.targetQuestions;

  const canStart = Boolean(selectedGroup && selectedYear && activeYearStat && actualQuestionCount > 0 && !starting);

  const handleStart = async () => {
    if (!canStart || !selectedGroup || !selectedYear) return;
    setStarting(true);
    setError(null);
    try {
      const res = await fetch("/api/practice/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          universityGroup: selectedGroup,
          year: selectedYear,
          durationMinutes,
        }),
      });
      const body = (await res.json()) as { examId?: string; error?: string };
      if (!res.ok || !body.examId) {
        const msg =
          body.error ??
          pickLocalized(lang, "পরীক্ষা শুরু করা যায়নি।", "Could not start practice exam.");
        setError(msg);
        toast.error(msg);
        return;
      }
      router.push(`/exams/${body.examId}/take`);
    } catch {
      const msg = pickLocalized(
        lang,
        "নেটওয়ার্ক সমস্যা হয়েছে। আবার চেষ্টা করুন।",
        "Network error while starting exam."
      );
      setError(msg);
      toast.error(msg);
    } finally {
      setStarting(false);
    }
  };

  const streamLabel = stream
    ? pickLocalized(
        lang,
        STREAM_LABELS[stream]?.bn ?? stream,
        STREAM_LABELS[stream]?.en ?? stream
      )
    : "";

  return (
    <section
      aria-labelledby="practice-launcher-heading"
      className="rounded-2xl border border-[#16301c]/15 bg-white p-5 shadow-sm sm:p-6"
    >
      {/* Header + Locked Stream Badge */}
      <div className="flex flex-col gap-3 border-b border-gray-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            id="practice-launcher-heading"
            className="flex items-center gap-2 text-lg font-bold text-[#0f1410]"
          >
            <GraduationCap className="h-5 w-5 text-[#16301c]" />
            {pickLocalized(
              lang,
              "বিশ্ববিদ্যালয় ও সালভিত্তিক লাইভ মক পরীক্ষা",
              "University & Year-wise Practice Exam"
            )}
          </h2>
          <p className="mt-0.5 text-xs text-[#4b5563]">
            {pickLocalized(
              lang,
              "শুধু নির্বাচিত সাল ও সময়ের প্রশ্নই লোড হবে — সুপার ফাস্ট এবং ডেটা-সাশ্রয়ী।",
              "Loads only the selected year & question count — ultra-fast and data-friendly."
            )}
          </p>
        </div>

        {stream && (
          <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-[#16301c]/20 bg-[#eef5f0] px-3 py-1.5 text-xs font-semibold text-[#16301c] sm:self-auto">
            <Lock className="h-3.5 w-3.5" />
            {pickLocalized(lang, "শুধু আপনার বিভাগ:", "Locked Stream:")} {streamLabel}
          </span>
        )}
      </div>

      {/* Step 1: 7 Universities */}
      <div className="mt-5">
        <p className="mb-2.5 text-xs font-bold uppercase tracking-wide text-[#4b5563]">
          {pickLocalized(lang, "১. বিশ্ববিদ্যালয় নির্বাচন করুন", "1. Select University")}
        </p>

        {loadingUnis ? (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
            {[1, 2, 3, 4, 5, 6, 7].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-xl bg-[#eef5f0]" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
            {universities.map((uni) => {
              const active = selectedGroup === uni.code;
              const hasQs = uni.questionCount > 0;
              return (
                <button
                  key={uni.code}
                  type="button"
                  onClick={() => setSelectedGroup(uni.code)}
                  className={cn(
                    "flex flex-col items-center justify-center rounded-xl border px-2 py-3 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16301c]",
                    active
                      ? "border-[#16301c] bg-[#16301c] text-white shadow-sm"
                      : hasQs
                        ? "border-[#e5e7eb] bg-white text-[#0f1410] hover:border-[#16301c]/50 hover:bg-[#eef5f0]"
                        : "border-dashed border-gray-200 bg-gray-50/70 text-[#4b5563] hover:border-[#16301c]/30"
                  )}
                >
                  <span className="font-latin text-sm font-extrabold tracking-tight">
                    {uni.code}
                  </span>
                  <span
                    className={cn(
                      "mt-0.5 text-[11px] font-medium tabular-nums",
                      active ? "text-white/80" : hasQs ? "text-[#16301c]" : "text-gray-400"
                    )}
                  >
                    {hasQs
                      ? `${formatBengaliNumber(uni.questionCount, lang)} ${pickLocalized(lang, "প্রশ্ন", "Qs")}`
                      : pickLocalized(lang, "শীঘ্রই", "Soon")}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Step 2: Required Exam Year */}
      <div className="mt-5">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#4b5563]">
            <Calendar className="h-3.5 w-3.5 text-[#16301c]" />
            {pickLocalized(lang, "২. পরীক্ষার সাল নির্বাচন করুন (বাধ্যতামূলক)", "2. Select Exam Year (Required)")}
          </p>
          {!selectedYear && !loadingYears && years.length > 0 && (
            <span className="text-xs font-medium text-amber-800">
              {pickLocalized(
                lang,
                "শুরু করতে অন্তত একটি সাল সিলেক্ট করুন",
                "Pick a year to enable Start Exam"
              )}
            </span>
          )}
        </div>

        {loadingYears ? (
          <div className="flex flex-wrap gap-2.5">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-14 w-28 animate-pulse rounded-xl bg-[#eef5f0]" />
            ))}
          </div>
        ) : years.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 bg-[#f8faf8] px-4 py-4 text-sm text-[#4b5563]">
            {pickLocalized(
              lang,
              `${selectedGroup ?? ""} (${streamLabel}) এর প্রশ্নব্যাংক শীঘ্রই যুক্ত হচ্ছে। এখন GST সিলেক্ট করে ৫ বছরের ৫০০টি প্রশ্ন প্র্যাকটিস করুন।`,
              `Question bank for ${selectedGroup ?? ""} (${streamLabel}) is coming soon.`
            )}
          </div>
        ) : (
          <div className="flex flex-wrap gap-2.5">
            {years.map((ys) => {
              const active = selectedYear === ys.year;
              return (
                <button
                  key={ys.year}
                  type="button"
                  onClick={() => setSelectedYear(ys.year)}
                  aria-pressed={active}
                  className={cn(
                    "min-w-[104px] rounded-xl border px-4 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16301c]",
                    active
                      ? "border-[#16301c] bg-[#eef5f0] text-[#16301c] ring-2 ring-[#16301c]/25"
                      : "border-[#e5e7eb] bg-white text-[#0f1410] hover:border-[#16301c]/40 hover:bg-[#f8faf8]"
                  )}
                >
                  <div className="font-latin text-sm font-extrabold tabular-nums">
                    {formatBengaliNumber(ys.year, lang)}
                  </div>
                  <div className="text-[11px] font-medium text-[#4b5563] tabular-nums">
                    {formatBengaliNumber(ys.totalQuestions, lang)}{" "}
                    {pickLocalized(lang, "প্রশ্ন", "MCQs")}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Step 3: Time Selector (auto-scales question count!) */}
      <div className="mt-5">
        <p className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#4b5563]">
          <Clock className="h-3.5 w-3.5 text-[#16301c]" />
          {pickLocalized(
            lang,
            "৩. সময় নির্বাচন করুন (সময় অনুযায়ী প্রশ্নসংখ্যা কমবে/বাড়বে)",
            "3. Choose Duration (Question count scales automatically)"
          )}
        </p>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {timePresets.map((preset) => {
            const active = durationMinutes === preset.durationMinutes;
            const effectiveCount = activeYearStat
              ? Math.min(activeYearStat.totalQuestions, preset.targetQuestions)
              : preset.targetQuestions;
            return (
              <button
                key={preset.durationMinutes}
                type="button"
                onClick={() => setDurationMinutes(preset.durationMinutes)}
                aria-pressed={active}
                className={cn(
                  "rounded-xl border px-3.5 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16301c]",
                  active
                    ? "border-[#16301c] bg-[#eef5f0] text-[#16301c] ring-2 ring-[#16301c]/20"
                    : "border-[#e5e7eb] bg-white text-[#0f1410] hover:border-[#16301c]/40 hover:bg-[#f8faf8]"
                )}
              >
                <div className="text-sm font-bold tabular-nums">
                  {formatBengaliNumber(preset.durationMinutes, lang)}{" "}
                  {pickLocalized(lang, "মিনিট", "min")}
                </div>
                <div className="text-[11px] font-medium text-[#4b5563] tabular-nums">
                  {formatBengaliNumber(effectiveCount, lang)}{" "}
                  {pickLocalized(lang, "টি প্রশ্ন", "questions")}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Subject distribution preview for selected year */}
      {activeYearStat && activeYearStat.subjects.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-[#f8faf8] px-3.5 py-2.5 text-xs text-[#4b5563] ring-1 ring-[#e5e7eb]">
          <span className="font-semibold text-[#0f1410]">
            {formatBengaliNumber(activeYearStat.year, lang)}{" "}
            {pickLocalized(lang, "প্রশ্নবিন্যাস:", "Breakdown:")}
          </span>
          {activeYearStat.subjects.map((sub) => (
            <span
              key={sub.subjectId}
              className="rounded-full border border-gray-200 bg-white px-2.5 py-0.5 font-medium text-[#0f1410] tabular-nums"
            >
              {pickLocalized(lang, sub.nameBn, sub.nameEn)}:{" "}
              {formatBengaliNumber(sub.count, lang)}
            </span>
          ))}
        </div>
      )}

      {error && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#dc2626]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Action Footer */}
      <div className="mt-5 flex flex-col gap-3 border-t border-gray-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-[#4b5563]">
          {selectedYear && activeYearStat ? (
            <>
              <span className="font-semibold text-[#0f1410]">
                {selectedGroup} • {formatBengaliNumber(selectedYear, lang)}
              </span>{" "}
              • {formatBengaliNumber(durationMinutes, lang)}{" "}
              {pickLocalized(lang, "মিনিট", "min")} •{" "}
              <strong className="text-[#16301c]">
                {formatBengaliNumber(actualQuestionCount, lang)}{" "}
                {pickLocalized(lang, "টি প্রশ্ন", "MCQs")}
              </strong>{" "}
              • {pickLocalized(lang, "নেগেটিভ -০.২৫", "Negative -0.25")}
            </>
          ) : (
            pickLocalized(
              lang,
              "পরীক্ষা শুরু করতে ওপর থেকে একটি সাল নির্বাচন করুন।",
              "Select an exam year above to unlock the Start button."
            )
          )}
        </p>

        <button
          type="button"
          disabled={!canStart}
          onClick={() => void handleStart()}
          className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#16301c] px-6 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#1f4227] disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500 disabled:shadow-none"
        >
          {starting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              {pickLocalized(lang, "প্রশ্ন প্রস্তুত হচ্ছে...", "Loading Exam...")}
            </>
          ) : (
            <>
              {pickLocalized(lang, "পরীক্ষা শুরু করুন", "Start Exam")}
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </div>
    </section>
  );
}
