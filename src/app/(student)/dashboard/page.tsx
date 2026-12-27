"use client";

import * as React from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpenCheck,
  CheckCircle2,
  Clock,
  Crown,
  PlayCircle,
  RefreshCw,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";

import { PracticeLauncher } from "@/components/exam/PracticeLauncher";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { FetchHttpError, cachedFetchJson } from "@/lib/client-cache";
import { useLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  type ExamSummaryDto,
  type StudentDashboardSummaryDto,
  formatBengaliNumber,
  pickLocalized,
} from "@/types/seatready";

function formatShortDate(iso: string | null, lang: "BN" | "EN"): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(lang === "BN" ? "bn-BD" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function StudentDashboardPage() {
  const { data: session } = useSession();
  const { lang } = useLanguage();

  const [summary, setSummary] = React.useState<StudentDashboardSummaryDto | null>(null);
  const [freeExam, setFreeExam] = React.useState<ExamSummaryDto | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [unauthorized, setUnauthorized] = React.useState(false);

  const sessionStream = (session?.user as { stream?: string } | undefined)?.stream;

  const loadData = React.useCallback(async (force = false) => {
    setLoading(true);
    setError(null);
    setUnauthorized(false);

    try {
      const [summaryData, examsJson] = await Promise.all([
        cachedFetchJson<StudentDashboardSummaryDto>("/api/student/summary", {
          ttlMs: 30_000,
          force,
        }),
        cachedFetchJson<{ exams?: ExamSummaryDto[] } | ExamSummaryDto[]>(
          "/api/exams",
          { ttlMs: 30_000, force }
        ).catch(() => null),
      ]);

      setSummary(summaryData);

      if (examsJson) {
        const examsList: ExamSummaryDto[] = Array.isArray(examsJson)
          ? examsJson
          : Array.isArray(examsJson?.exams)
          ? examsJson.exams
          : [];
        const streamExams = sessionStream
          ? examsList.filter((e) => e.unit.stream === sessionStream || e.unit.stream === "ALL")
          : examsList;
        const pool = streamExams.length > 0 ? streamExams : examsList;
        const candidate =
          pool.find((e) => e.isFree && e.activeAttemptId) ??
          pool.find((e) => e.isFree && e.questionCount > 0) ??
          pool[0] ??
          null;
        setFreeExam(candidate);
      }
    } catch (err) {
      if (err instanceof FetchHttpError && err.status === 401) {
        setUnauthorized(true);
        return;
      }
      setError(
        pickLocalized(
          lang,
          "ড্যাশবোর্ড তথ্য লোড করা যায়নি। আবার চেষ্টা করুন।",
          "Unable to load dashboard data. Please try again."
        )
      );
    } finally {
      setLoading(false);
    }
  }, [lang, sessionStream]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const user = session?.user as
    | { name?: string | null; email?: string | null; role?: "STUDENT" | "ADMIN"; stream?: string | null }
    | undefined;

  return (
    <DashboardShell role="STUDENT" user={user ?? null}>
      <div className="mx-auto w-full max-w-6xl space-y-6">
        {/* Header Row */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-brand-ink">
              {pickLocalized(lang, "শিক্ষার্থী ড্যাশবোর্ড", "Student Dashboard")}
              {user?.name ? (
                <span className="font-normal text-brand-muted">
                  {" "}
                  — {user.name.split(" ")[0]}
                </span>
              ) : null}
            </h1>
            <p className="mt-0.5 text-sm text-brand-muted">
              {pickLocalized(
                lang,
                "আপনার ভর্তি পরীক্ষার প্রস্তুতির সারাংশ এবং সাম্প্রতিক মক টেস্ট।",
                "Track your admission mock exam performance and active mistakes."
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {summary && (
              <Link href="/pricing">
                {summary.hasActiveSubscription ? (
                  <Badge className="gap-1.5 border border-exam-correct/25 bg-green-50 px-3 py-1.5 text-xs font-semibold text-exam-correct hover:bg-green-100">
                    <Crown className="h-3.5 w-3.5" />
                    {pickLocalized(lang, "প্রো প্ল্যান সক্রিয়", "Pro Active")}
                    {summary.activeSubscriptionExpiresAt && (
                      <span className="font-normal opacity-80">
                        · {formatShortDate(summary.activeSubscriptionExpiresAt, lang)}
                      </span>
                    )}
                  </Badge>
                ) : (
                  <Badge
                    variant="outline"
                    className="gap-1.5 border-brand/30 bg-brand-tint px-3 py-1.5 text-xs font-semibold text-brand hover:bg-brand-tint/80"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {pickLocalized(
                      lang,
                      "ফ্রি প্ল্যান · আপগ্রেড করুন",
                      "Free Plan · Upgrade"
                    )}
                  </Badge>
                )}
              </Link>
            )}

            <Button asChild variant="outline" size="sm">
              <Link href="/account/payments">
                {pickLocalized(lang, "পেমেন্টসমূহ", "Payments")}
              </Link>
            </Button>

            <Button
              asChild
              className="bg-brand text-white hover:bg-brand-hover active:bg-brand-active"
              size="sm"
            >
              <Link href="/exams">
                <PlayCircle className="h-4 w-4" />
                {pickLocalized(lang, "সকল পরীক্ষা", "Browse Exams")}
              </Link>
            </Button>
          </div>
        </div>

        {/* Auth Guard */}
        {unauthorized && (
          <Card className="border-border bg-white p-8 text-center">
            <h2 className="text-lg font-semibold text-brand-ink">
              {pickLocalized(lang, "প্রথমে লগইন করুন", "Please sign in first")}
            </h2>
            <p className="mt-1 text-sm text-brand-muted">
              {pickLocalized(
                lang,
                "আপনার ড্যাশবোর্ড দেখতে অ্যাকাউন্টে লগইন করতে হবে।",
                "Sign in to view your exam history and diagnostics."
              )}
            </p>
            <Button asChild className="mt-4 bg-brand text-white hover:bg-brand-hover">
              <Link href="/login?callbackUrl=/dashboard">
                {pickLocalized(lang, "লগইন করুন", "Sign In")}
              </Link>
            </Button>
          </Card>
        )}

        {/* 7-University Year & Time Practice Launcher (strictly locked to student's stream) */}
        {!unauthorized && <PracticeLauncher />}

        {/* Error State */}
        {error && !unauthorized && (
          <Card className="border-exam-wrong/25 bg-red-50/70 p-5">
            <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
              <p className="text-sm font-medium text-exam-wrong">{error}</p>
              <Button variant="outline" size="sm" onClick={() => void loadData(true)}>
                <RefreshCw className="h-4 w-4" />
                {pickLocalized(lang, "আবার চেষ্টা", "Retry")}
              </Button>
            </div>
          </Card>
        )}

        {/* Loading State */}
        {loading && !unauthorized && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-28 rounded-xl bg-white" />
              ))}
            </div>
            <Skeleton className="h-28 rounded-xl bg-white" />
            <Skeleton className="h-72 rounded-xl bg-white" />
          </div>
        )}

        {/* Loaded Content */}
        {!loading && !error && !unauthorized && summary && (
          <>
            {/* Quick-Start Free Exam Banner */}
            <Card className="overflow-hidden border-brand/20 bg-brand text-white shadow-sm">
              <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-medium text-white">
                    <Sparkles className="h-3 w-3" />
                    {freeExam?.activeAttemptId
                      ? pickLocalized(lang, "চলমান পরীক্ষা", "In Progress")
                      : pickLocalized(lang, "ফ্রি মক টেস্ট", "Quick-Start Free Exam")}
                  </div>
                  <h2 className="text-lg font-bold leading-snug sm:text-xl">
                    {freeExam
                      ? pickLocalized(lang, freeExam.titleBn, freeExam.titleEn)
                      : pickLocalized(
                          lang,
                          "আপনার প্রথম পূর্ণাঙ্গ ১০০-নম্বরের মক টেস্ট শুরু করুন",
                          "Start your first full timed mock exam"
                        )}
                  </h2>
                  <p className="text-xs text-white/80 sm:text-sm">
                    {freeExam ? (
                      <>
                        {pickLocalized(lang, freeExam.unit.nameBn, freeExam.unit.nameEn)} ·{" "}
                        {formatBengaliNumber(freeExam.questionCount || freeExam.totalQuestions, lang)}{" "}
                        {pickLocalized(lang, "প্রশ্ন", "MCQs")} ·{" "}
                        {formatBengaliNumber(freeExam.durationMinutes, lang)}{" "}
                        {pickLocalized(lang, "মিনিট", "min")} · -
                        {formatBengaliNumber(freeExam.negativeMark.toFixed(2), lang)}
                      </>
                    ) : (
                      pickLocalized(
                        lang,
                        "সার্ভার-সিঙ্কড টাইমার, OMR শিট ও স্বয়ংক্রিয় সেভ সুবিধাসহ।",
                        "Server-synced countdown, interactive OMR sheet, and offline auto-save."
                      )
                    )}
                  </p>
                </div>

                <Button
                  asChild
                  size="lg"
                  className="shrink-0 bg-white font-semibold text-brand hover:bg-brand-tint"
                >
                  <Link href={freeExam ? `/exams/${freeExam.id}/take` : "/exams"}>
                    {freeExam?.activeAttemptId
                      ? pickLocalized(lang, "পরীক্ষা চালিয়ে যান", "Resume Exam")
                      : pickLocalized(lang, "এখনই শুরু করুন", "Start Free Exam")}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </CardContent>
            </Card>

            {/* Progress Summary Strip */}
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              <Card className="border-border bg-white shadow-sm">
                <CardContent className="p-4 sm:p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-brand-muted sm:text-sm">
                      {pickLocalized(lang, "সমাধানকৃত প্রশ্ন", "Total Solved")}
                    </span>
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-tint text-brand">
                      <BookOpenCheck className="h-4 w-4" />
                    </div>
                  </div>
                  <p className="mt-2 font-latin text-2xl font-bold tabular-nums text-brand-ink sm:text-3xl">
                    {formatBengaliNumber(summary.totalQuestionsSolved, lang)}
                  </p>
                  <p className="mt-1 text-xs text-brand-muted">
                    {formatBengaliNumber(summary.totalAttempts, lang)}{" "}
                    {pickLocalized(lang, "টি পরীক্ষা সম্পন্ন", "exams completed")}
                  </p>
                </CardContent>
              </Card>

              <Card className="border-border bg-white shadow-sm">
                <CardContent className="p-4 sm:p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-brand-muted sm:text-sm">
                      {pickLocalized(lang, "গড় স্কোর", "Average Score")}
                    </span>
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-tint text-brand">
                      <TrendingUp className="h-4 w-4" />
                    </div>
                  </div>
                  <p className="mt-2 font-latin text-2xl font-bold tabular-nums text-brand-ink sm:text-3xl">
                    {formatBengaliNumber(summary.averageScore.toFixed(2), lang)}
                  </p>
                  <p className="mt-1 text-xs text-brand-muted">
                    {pickLocalized(lang, "নেগেটিভ মার্কসহ", "Net after negative mark")}
                  </p>
                </CardContent>
              </Card>

              <Card className="border-border bg-white shadow-sm">
                <CardContent className="p-4 sm:p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-brand-muted sm:text-sm">
                      {pickLocalized(lang, "সঠিকতার হার", "Accuracy")}
                    </span>
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-50 text-exam-correct">
                      <Target className="h-4 w-4" />
                    </div>
                  </div>
                  <p className="mt-2 font-latin text-2xl font-bold tabular-nums text-exam-correct sm:text-3xl">
                    {formatBengaliNumber(summary.accuracyPercent.toFixed(1), lang)}%
                  </p>
                  <p className="mt-1 text-xs text-brand-muted">
                    {formatBengaliNumber(summary.masteredMistakeCount, lang)}{" "}
                    {pickLocalized(lang, "টি ভুল আয়ত্তে", "mistakes mastered")}
                  </p>
                </CardContent>
              </Card>

              <Link href="/mistakes" className="group block">
                <Card className="h-full border-border bg-white shadow-sm transition-colors group-hover:border-exam-flagged/50">
                  <CardContent className="p-4 sm:p-5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-brand-muted sm:text-sm">
                        {pickLocalized(lang, "সক্রিয় ভুল", "Active Mistakes")}
                      </span>
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-exam-flagged">
                        <AlertTriangle className="h-4 w-4" />
                      </div>
                    </div>
                    <p className="mt-2 font-latin text-2xl font-bold tabular-nums text-exam-flagged sm:text-3xl">
                      {formatBengaliNumber(summary.activeMistakeCount, lang)}
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-brand group-hover:underline">
                      {pickLocalized(lang, "ভুলের খাতা দেখুন", "Open Mistake Logbook")}
                      <ArrowRight className="h-3 w-3" />
                    </p>
                  </CardContent>
                </Card>
              </Link>
            </div>

            {/* Recent Attempts Table */}
            <Card className="border-border bg-white shadow-sm">
              <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border pb-4">
                <div>
                  <CardTitle className="text-lg font-semibold text-brand-ink">
                    {pickLocalized(lang, "সাম্প্রতিক পরীক্ষাগুলো", "Recent Attempts")}
                  </CardTitle>
                  <CardDescription className="text-xs sm:text-sm">
                    {pickLocalized(
                      lang,
                      "ফলাফল পর্যালোচনা করুন অথবা অসম্পূর্ণ পরীক্ষা পুনরায় শুরু করুন।",
                      "Review graded answers or resume an exam in progress."
                    )}
                  </CardDescription>
                </div>
                <Button asChild variant="outline" size="sm">
                  <Link href="/leaderboard">
                    <Award className="h-4 w-4" />
                    {pickLocalized(lang, "লিডারবোর্ড", "Leaderboard")}
                  </Link>
                </Button>
              </CardHeader>

              <CardContent className="p-0">
                {summary.recentAttempts.length === 0 ? (
                  <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
                    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-brand-tint text-brand">
                      <Clock className="h-6 w-6" />
                    </div>
                    <h3 className="text-base font-semibold text-brand-ink">
                      {pickLocalized(
                        lang,
                        "এখনো কোনো পরীক্ষা দেওয়া হয়নি",
                        "No attempts yet"
                      )}
                    </h3>
                    <p className="mt-1 max-w-sm text-sm text-brand-muted">
                      {pickLocalized(
                        lang,
                        "প্রথম মক টেস্ট দিয়ে আপনার প্রস্তুতির অবস্থান যাচাই করুন।",
                        "Take your first mock test to unlock scores, rank, and chapter analytics."
                      )}
                    </p>
                    <Button asChild className="mt-4 bg-brand text-white hover:bg-brand-hover">
                      <Link href="/exams">
                        {pickLocalized(lang, "পরীক্ষা শুরু করুন", "Explore Exams")}
                      </Link>
                    </Button>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-exam-surface/70">
                          <TableHead className="min-w-[200px]">
                            {pickLocalized(lang, "পরীক্ষা", "Exam")}
                          </TableHead>
                          <TableHead>{pickLocalized(lang, "অবস্থা", "Status")}</TableHead>
                          <TableHead className="text-right">
                            {pickLocalized(lang, "স্কোর", "Score")}
                          </TableHead>
                          <TableHead className="text-right">
                            {pickLocalized(lang, "র‍্যাংক", "Rank")}
                          </TableHead>
                          <TableHead className="hidden sm:table-cell">
                            {pickLocalized(lang, "তারিখ", "Date")}
                          </TableHead>
                          <TableHead className="text-right">
                            {pickLocalized(lang, "অ্যাকশন", "Action")}
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {summary.recentAttempts.map((attempt) => {
                          const isInProgress = attempt.status === "IN_PROGRESS";
                          return (
                            <TableRow key={attempt.id} className="hover:bg-exam-surface/40">
                              <TableCell>
                                <div className="font-medium text-brand-ink">
                                  {pickLocalized(
                                    lang,
                                    attempt.examTitleBn,
                                    attempt.examTitleEn
                                  )}
                                </div>
                                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-brand-muted">
                                  <span>
                                    {pickLocalized(
                                      lang,
                                      attempt.unitNameBn,
                                      attempt.unitNameEn
                                    )}
                                  </span>
                                  {!isInProgress && !attempt.isRankedAttempt && (
                                    <Badge variant="outline" className="px-1.5 py-0 text-[10px]">
                                      {pickLocalized(lang, "প্র্যাকটিস", "Practice")}
                                    </Badge>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell>
                                {isInProgress ? (
                                  <Badge className="gap-1 bg-amber-100 text-amber-800 hover:bg-amber-100">
                                    <Clock className="h-3 w-3" />
                                    {pickLocalized(lang, "চলমান", "In Progress")}
                                  </Badge>
                                ) : (
                                  <Badge className="gap-1 bg-brand-tint text-brand hover:bg-brand-tint">
                                    <CheckCircle2 className="h-3 w-3" />
                                    {attempt.status === "AUTO_SUBMITTED"
                                      ? pickLocalized(lang, "অটো-সাবমিট", "Auto-Submitted")
                                      : pickLocalized(lang, "সম্পন্ন", "Submitted")}
                                  </Badge>
                                )}
                              </TableCell>
                              <TableCell className="text-right font-latin font-semibold tabular-nums text-brand-ink">
                                {isInProgress
                                  ? "—"
                                  : `${formatBengaliNumber(attempt.score.toFixed(2), lang)} / ${formatBengaliNumber(attempt.totalQuestions, lang)}`}
                              </TableCell>
                              <TableCell className="text-right font-latin tabular-nums text-brand-muted">
                                {attempt.rankCached
                                  ? `#${formatBengaliNumber(attempt.rankCached, lang)}`
                                  : "—"}
                              </TableCell>
                              <TableCell className="hidden text-xs text-brand-muted sm:table-cell">
                                {formatShortDate(attempt.submittedAt ?? attempt.startedAt, lang)}
                              </TableCell>
                              <TableCell className="text-right">
                                <Button
                                  asChild
                                  size="sm"
                                  variant={isInProgress ? "default" : "outline"}
                                  className={cn(
                                    isInProgress &&
                                      "bg-brand text-white hover:bg-brand-hover"
                                  )}
                                >
                                  <Link
                                    href={
                                      isInProgress
                                        ? `/exams/${attempt.examId}/take`
                                        : `/results/${attempt.id}`
                                    }
                                  >
                                    {isInProgress
                                      ? pickLocalized(lang, "চালিয়ে যান", "Resume")
                                      : pickLocalized(lang, "ফলাফল", "Result")}
                                  </Link>
                                </Button>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </DashboardShell>
  );
}
