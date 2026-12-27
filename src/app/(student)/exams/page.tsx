"use client";

import * as React from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  Award,
  Clock,
  FileText,
  Lock,
  MinusCircle,
  PlayCircle,
  RefreshCw,
  RotateCcw,
  Trophy,
} from "lucide-react";

import { PracticeLauncher } from "@/components/exam/PracticeLauncher";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  type ExamSummaryDto,
  type Stream,
  formatBengaliNumber,
  pickLocalized,
} from "@/types/seatready";

const STREAM_TABS: { value: "ALL" | Stream; labelBn: string; labelEn: string }[] = [
  { value: "ALL", labelBn: "সব বিভাগ", labelEn: "All" },
  { value: "SCIENCE", labelBn: "বিজ্ঞান", labelEn: "Science" },
  { value: "COMMERCE", labelBn: "ব্যবসায় শিক্ষা", labelEn: "Commerce" },
  { value: "ARTS", labelBn: "মানবিক", labelEn: "Arts" },
];

const ENG_GROUPS = new Set(["BUET", "CUET", "KUET", "RUET"]);
const UNIVERSITY_GROUPS = [
  "ALL", "GST", "DU", "RU", "CU", "JU", "HSTU", "BUP",
  "BUET", "CUET", "KUET", "RUET",
] as const;

function streamBadgeLabel(stream: Stream, lang: "BN" | "EN"): string {
  switch (stream) {
    case "SCIENCE":
      return pickLocalized(lang, "বিজ্ঞান", "Science");
    case "COMMERCE":
      return pickLocalized(lang, "ব্যবসায়", "Commerce");
    case "ARTS":
      return pickLocalized(lang, "মানবিক", "Arts");
    default:
      return pickLocalized(lang, "সকল", "All");
  }
}

export default function ExamCatalogPage() {
  const { data: session } = useSession();
  const { lang } = useLanguage();

  const isStudent = session?.user?.role === "STUDENT";
  const studentStream = isStudent ? (session.user.stream as Stream) : null;

  const [stream, setStream] = React.useState<"ALL" | Stream>("ALL");
  const [universityGroup, setUniversityGroup] = React.useState<string>("ALL");
  const [exams, setExams] = React.useState<ExamSummaryDto[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadExams = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (!isStudent && stream !== "ALL") params.set("stream", stream);
      if (universityGroup !== "ALL") params.set("universityGroup", universityGroup);
      const query = params.toString();
      const res = await fetch(`/api/exams${query ? `?${query}` : ""}`, {
        cache: "no-store",
      });

      if (!res.ok) {
        throw new Error(`Failed to fetch exams (${res.status})`);
      }

      const data = await res.json();
      const list: ExamSummaryDto[] = Array.isArray(data)
        ? data
        : Array.isArray(data?.exams)
        ? data.exams
        : [];
      setExams(list);
    } catch {
      setError(
        pickLocalized(
          lang,
          "পরীক্ষার তালিকা লোড করা যায়নি। আবার চেষ্টা করুন।",
          "Could not load exam catalog. Please try again."
        )
      );
    } finally {
      setLoading(false);
    }
  }, [isStudent, stream, universityGroup, lang]);

  React.useEffect(() => {
    void loadExams();
  }, [loadExams]);

  const user = session?.user as
    | { name?: string | null; email?: string | null; role?: "STUDENT" | "ADMIN"; stream?: string | null }
    | undefined;

  return (
    <DashboardShell role="STUDENT" user={user ?? null}>
      <div className="mx-auto w-full max-w-6xl space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-brand-ink">
              {pickLocalized(lang, "মক টেস্ট ক্যাটালগ", "Mock Exam Catalog")}
            </h1>
            <p className="mt-0.5 text-sm text-brand-muted">
              {pickLocalized(
                lang,
                "বিভাগ ও বিশ্ববিদ্যালয় অনুযায়ী টাইমড ১০০-MCQ ভর্তি পরীক্ষা নির্বাচন করুন।",
                "Choose a timed MCQ admission mock exam by stream and university group."
              )}
            </p>
          </div>
          <p className="text-xs font-medium text-brand-muted">
            {formatBengaliNumber(exams.length, lang)}{" "}
            {pickLocalized(lang, "টি পরীক্ষা পাওয়া গেছে", "exams available")}
          </p>
        </div>

        {/* 7-University Year & Time Practice Launcher (visible on /exams too!) */}
        {session?.user?.id && <PracticeLauncher />}

        {/* Filters */}
        <div className="space-y-3 rounded-xl border border-border bg-white p-4 shadow-sm">
          {isStudent && studentStream ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#16301c]/15 bg-[#eef5f0] px-3.5 py-2 text-xs font-semibold text-[#16301c]">
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5" />
                {pickLocalized(
                  lang,
                  `শুধু আপনার বিভাগের পরীক্ষা দেখানো হচ্ছে: ${streamBadgeLabel(studentStream, lang)}`,
                  `Showing exams strictly for your stream: ${streamBadgeLabel(studentStream, lang)}`
                )}
              </span>
            </div>
          ) : (
            <Tabs
              value={stream}
              onValueChange={(val) => setStream(val as "ALL" | Stream)}
            >
              <TabsList className="grid w-full grid-cols-2 gap-1 bg-exam-surface p-1 sm:inline-flex sm:w-auto">
                {STREAM_TABS.map((tab) => (
                  <TabsTrigger
                    key={tab.value}
                    value={tab.value}
                    className="text-xs font-medium data-[state=active]:bg-brand data-[state=active]:text-white sm:px-4 sm:text-sm"
                  >
                    {pickLocalized(lang, tab.labelBn, tab.labelEn)}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs font-medium text-brand-muted">
              {pickLocalized(lang, "বিশ্ববিদ্যালয়:", "Group:")}
            </span>
            {UNIVERSITY_GROUPS.filter(
              (grp) =>
                !studentStream || studentStream === "SCIENCE" || !ENG_GROUPS.has(grp)
            ).map((grp) => {
              const active = universityGroup === grp;
              return (
                <button
                  key={grp}
                  type="button"
                  onClick={() => setUniversityGroup(grp)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                    active
                      ? "border-brand bg-brand text-white"
                      : "border-border bg-white text-brand-muted hover:border-brand/40 hover:text-brand-ink"
                  )}
                >
                  {grp === "ALL" ? pickLocalized(lang, "সকল", "ALL") : grp}
                </button>
              );
            })}
          </div>
        </div>

        {/* Error */}
        {error && (
          <Card className="border-exam-wrong/25 bg-red-50/70 p-5">
            <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
              <p className="text-sm font-medium text-exam-wrong">{error}</p>
              <Button variant="outline" size="sm" onClick={() => void loadExams()}>
                <RefreshCw className="h-4 w-4" />
                {pickLocalized(lang, "আবার চেষ্টা", "Retry")}
              </Button>
            </div>
          </Card>
        )}

        {/* Loading */}
        {loading && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-60 rounded-xl bg-white" />
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && exams.length === 0 && (
          <Card className="border-border bg-white p-12 text-center shadow-sm">
            <FileText className="mx-auto mb-3 h-10 w-10 text-brand-muted/60" />
            <h3 className="text-base font-semibold text-brand-ink">
              {pickLocalized(
                lang,
                "এই ফিল্টারে কোনো পরীক্ষা পাওয়া যায়নি",
                "No exams match your filters"
              )}
            </h3>
            <p className="mt-1 text-sm text-brand-muted">
              {pickLocalized(
                lang,
                "অন্য বিভাগ বা বিশ্ববিদ্যালয় নির্বাচন করে দেখুন।",
                "Try switching stream or university group to view all mock tests."
              )}
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => {
                setStream("ALL");
                setUniversityGroup("ALL");
              }}
            >
              {pickLocalized(lang, "ফিল্টার রিসেট করুন", "Reset Filters")}
            </Button>
          </Card>
        )}

        {/* Exam Grid */}
        {!loading && !error && exams.length > 0 && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {exams.map((exam) => {
              const isLocked = !exam.isFree && Boolean(exam.locked);
              const hasActive = Boolean(exam.activeAttemptId);
              const hasResult = Boolean(exam.latestSubmittedAttemptId);
              const count = exam.questionCount || exam.totalQuestions;

              return (
                <Card
                  key={exam.id}
                  className={cn(
                    "flex flex-col border-border bg-white shadow-sm transition-shadow hover:shadow-md",
                    isLocked && "bg-exam-surface/40"
                  )}
                >
                  <CardHeader className="space-y-2.5 pb-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge className="bg-brand-tint text-[11px] font-semibold text-brand hover:bg-brand-tint">
                          {exam.unit.universityGroup}
                        </Badge>
                        <Badge variant="outline" className="text-[11px] font-medium">
                          {streamBadgeLabel(exam.unit.stream, lang)}
                        </Badge>
                      </div>

                      {exam.isFree ? (
                        <Badge className="bg-green-50 text-[11px] font-semibold text-exam-correct hover:bg-green-50">
                          {pickLocalized(lang, "ফ্রি", "FREE")}
                        </Badge>
                      ) : isLocked ? (
                        <Badge className="gap-1 bg-amber-50 text-[11px] font-semibold text-exam-flagged hover:bg-amber-50">
                          <Lock className="h-3 w-3" />
                          {pickLocalized(lang, "প্রিমিয়াম", "PRO")}
                        </Badge>
                      ) : (
                        <Badge className="bg-brand text-[11px] font-semibold text-white hover:bg-brand">
                          {pickLocalized(lang, "প্রিমিয়াম", "PRO")}
                        </Badge>
                      )}
                    </div>

                    <div>
                      <h2 className="line-clamp-2 text-base font-bold leading-snug text-brand-ink">
                        {pickLocalized(lang, exam.titleBn, exam.titleEn)}
                      </h2>
                      <p className="mt-0.5 text-xs text-brand-muted">
                        {pickLocalized(lang, exam.unit.nameBn, exam.unit.nameEn)}
                      </p>
                    </div>
                  </CardHeader>

                  <CardContent className="flex-1 space-y-3 pb-4">
                    {/* Meta Specs */}
                    <div className="grid grid-cols-3 gap-2 rounded-lg border border-border/80 bg-exam-surface/60 p-2.5 text-center">
                      <div>
                        <div className="flex items-center justify-center gap-1 text-[10px] text-brand-muted">
                          <FileText className="h-3 w-3" />
                          {pickLocalized(lang, "প্রশ্ন", "MCQs")}
                        </div>
                        <p className="mt-0.5 font-latin text-sm font-bold tabular-nums text-brand-ink">
                          {formatBengaliNumber(count, lang)}
                        </p>
                      </div>
                      <div className="border-x border-border/80">
                        <div className="flex items-center justify-center gap-1 text-[10px] text-brand-muted">
                          <Clock className="h-3 w-3" />
                          {pickLocalized(lang, "সময়", "Time")}
                        </div>
                        <p className="mt-0.5 font-latin text-sm font-bold tabular-nums text-brand-ink">
                          {formatBengaliNumber(exam.durationMinutes, lang)}m
                        </p>
                      </div>
                      <div>
                        <div className="flex items-center justify-center gap-1 text-[10px] text-brand-muted">
                          <MinusCircle className="h-3 w-3 text-exam-wrong" />
                          {pickLocalized(lang, "নেগেটিভ", "Neg.")}
                        </div>
                        <p className="mt-0.5 font-latin text-sm font-bold tabular-nums text-exam-wrong">
                          -{formatBengaliNumber(exam.negativeMark.toFixed(2), lang)}
                        </p>
                      </div>
                    </div>

                    {/* Previous Score / Rank */}
                    {(exam.latestScore !== null && exam.latestScore !== undefined) && (
                      <div className="flex items-center justify-between rounded-lg border border-brand/15 bg-brand-tint/60 px-3 py-2 text-xs">
                        <span className="font-medium text-brand-ink">
                          {pickLocalized(lang, "সর্বশেষ স্কোর:", "Last Score:")}{" "}
                          <strong className="font-latin tabular-nums">
                            {formatBengaliNumber(exam.latestScore.toFixed(2), lang)}
                          </strong>
                        </span>
                        {exam.latestRank ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-brand">
                            <Trophy className="h-3 w-3" />#
                            {formatBengaliNumber(exam.latestRank, lang)}
                          </span>
                        ) : null}
                      </div>
                    )}
                  </CardContent>

                  <CardFooter className="flex flex-col gap-2 border-t border-border/80 bg-exam-surface/40 p-3">
                    {isLocked ? (
                      <Button
                        asChild
                        className="w-full bg-brand text-white hover:bg-brand-hover"
                        size="sm"
                      >
                        <Link href="/pricing">
                          <Lock className="h-4 w-4" />
                          {pickLocalized(
                            lang,
                            "প্ল্যান আনলক করুন",
                            "Unlock with Pro"
                          )}
                        </Link>
                      </Button>
                    ) : hasActive ? (
                      <Button
                        asChild
                        className="w-full bg-exam-flagged text-white hover:bg-amber-700"
                        size="sm"
                      >
                        <Link href={`/exams/${exam.id}/take`}>
                          <PlayCircle className="h-4 w-4" />
                          {pickLocalized(lang, "পরীক্ষা চালিয়ে যান", "Resume Exam")}
                        </Link>
                      </Button>
                    ) : hasResult ? (
                      <div className="grid w-full grid-cols-2 gap-2">
                        <Button asChild variant="outline" size="sm">
                          <Link href={`/results/${exam.latestSubmittedAttemptId}`}>
                            <Award className="h-4 w-4" />
                            {pickLocalized(lang, "ফলাফল", "View Result")}
                          </Link>
                        </Button>
                        <Button
                          asChild
                          size="sm"
                          className="bg-brand text-white hover:bg-brand-hover"
                        >
                          <Link href={`/exams/${exam.id}/take`}>
                            <RotateCcw className="h-4 w-4" />
                            {pickLocalized(lang, "পুনরায়", "Retake")}
                          </Link>
                        </Button>
                      </div>
                    ) : (
                      <Button
                        asChild
                        className="w-full bg-brand text-white hover:bg-brand-hover active:bg-brand-active"
                        size="sm"
                      >
                        <Link href={`/exams/${exam.id}/take`}>
                          <PlayCircle className="h-4 w-4" />
                          {pickLocalized(lang, "পরীক্ষা শুরু করুন", "Start Exam")}
                        </Link>
                      </Button>
                    )}

                    <Link
                      href={`/leaderboard?examId=${exam.id}`}
                      className="text-center text-xs font-medium text-brand-muted hover:text-brand hover:underline"
                    >
                      {pickLocalized(lang, "মেধা তালিকা দেখুন", "View Leaderboard")}
                    </Link>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
