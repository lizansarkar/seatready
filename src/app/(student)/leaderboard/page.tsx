"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { Award, Clock, Crown, Medal, RefreshCw, Trophy, Users } from "lucide-react";

import { DashboardShell } from "@/components/layout/DashboardShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  type ExamSummaryDto,
  type Language,
  type LeaderboardEntryDto,
  type LeaderboardResponse,
  type Stream,
  formatBengaliNumber,
  pickLocalized,
} from "@/types/seatready";

function formatTime(seconds: number | null, lang: Language): string {
  if (seconds === null || seconds === undefined) return "—";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${formatBengaliNumber(m, lang)}m ${formatBengaliNumber(String(s).padStart(2, "0"), lang)}s`;
}

function streamLabel(stream: Stream, lang: Language): string {
  if (stream === "SCIENCE") return pickLocalized(lang, "বিজ্ঞান", "Science");
  if (stream === "COMMERCE") return pickLocalized(lang, "ব্যবসায়", "Commerce");
  if (stream === "ARTS") return pickLocalized(lang, "মানবিক", "Arts");
  return pickLocalized(lang, "সকল", "All");
}

function PodiumCard({
  entry,
  position,
  lang,
}: {
  entry: LeaderboardEntryDto;
  position: 1 | 2 | 3;
  lang: Language;
}) {
  const styles =
    position === 1
      ? "border-brand/40 bg-brand text-white sm:-mt-3"
      : position === 2
      ? "border-border bg-white text-brand-ink"
      : "border-border bg-exam-surface/60 text-brand-ink";

  return (
    <Card className={cn("shadow-sm", styles)}>
      <CardContent className="flex flex-col items-center p-5 text-center">
        <div
          className={cn(
            "mb-2 flex h-10 w-10 items-center justify-center rounded-full",
            position === 1
              ? "bg-white/20 text-amber-300"
              : position === 2
              ? "bg-gray-100 text-gray-500"
              : "bg-amber-50 text-amber-700"
          )}
        >
          {position === 1 ? (
            <Crown className="h-5 w-5" />
          ) : (
            <Medal className="h-5 w-5" />
          )}
        </div>
        <span
          className={cn(
            "font-latin text-xs font-bold uppercase tracking-wider",
            position === 1 ? "text-white/80" : "text-brand-muted"
          )}
        >
          #{formatBengaliNumber(entry.rank, lang)}
        </span>
        <p className="mt-1 line-clamp-1 text-base font-bold">
          {entry.userName}
          {entry.isCurrentUser ? (
            <span className="ml-1 text-xs font-normal opacity-80">
              ({pickLocalized(lang, "আপনি", "You")})
            </span>
          ) : null}
        </p>
        <p
          className={cn(
            "text-xs",
            position === 1 ? "text-white/75" : "text-brand-muted"
          )}
        >
          {streamLabel(entry.stream, lang)}
        </p>
        <p className="mt-3 font-latin text-2xl font-bold tabular-nums">
          {formatBengaliNumber(entry.score.toFixed(2), lang)}
        </p>
        <p
          className={cn(
            "mt-0.5 text-[11px] font-latin tabular-nums",
            position === 1 ? "text-white/80" : "text-brand-muted"
          )}
        >
          {formatBengaliNumber(entry.correctCount, lang)}✓ /{" "}
          {formatBengaliNumber(entry.wrongCount, lang)}✗ ·{" "}
          {formatTime(entry.durationSeconds, lang)}
        </p>
      </CardContent>
    </Card>
  );
}

function LeaderboardInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { lang } = useLanguage();

  const [exams, setExams] = React.useState<ExamSummaryDto[]>([]);
  const [selectedExamId, setSelectedExamId] = React.useState<string>(
    searchParams.get("examId") ?? ""
  );
  const [leaderboard, setLeaderboard] = React.useState<LeaderboardResponse | null>(null);
  const [loadingExams, setLoadingExams] = React.useState(true);
  const [loadingBoard, setLoadingBoard] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    async function fetchExams() {
      setLoadingExams(true);
      try {
        const res = await fetch("/api/exams", { cache: "no-store" });
        if (!res.ok) throw new Error("Failed");
        const json = await res.json();
        const list: ExamSummaryDto[] = Array.isArray(json)
          ? json
          : Array.isArray(json?.exams)
          ? json.exams
          : [];
        if (cancelled) return;
        setExams(list);

        const paramId = searchParams.get("examId");
        const validParam = list.find((e) => e.id === paramId);
        if (validParam) {
          setSelectedExamId(validParam.id);
        } else if (list.length > 0) {
          setSelectedExamId(list[0]!.id);
        }
      } catch {
        if (!cancelled) {
          setError(
            pickLocalized(
              lang,
              "পরীক্ষার তালিকা লোড করা যায়নি।",
              "Failed to load exams for leaderboard."
            )
          );
        }
      } finally {
        if (!cancelled) setLoadingExams(false);
      }
    }
    void fetchExams();
    return () => {
      cancelled = true;
    };
  }, [searchParams, lang]);

  const loadBoard = React.useCallback(async (examId: string) => {
    if (!examId) return;
    setLoadingBoard(true);
    setError(null);
    try {
      const res = await fetch(`/api/exams/${examId}/leaderboard`, {
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`Status ${res.status}`);
      const json = (await res.json()) as LeaderboardResponse;
      setLeaderboard(json);
    } catch {
      setError(
        pickLocalized(
          lang,
          "লিডারবোর্ড লোড করা যায়নি। আবার চেষ্টা করুন।",
          "Could not load leaderboard. Please try again."
        )
      );
      setLeaderboard(null);
    } finally {
      setLoadingBoard(false);
    }
  }, [lang]);

  React.useEffect(() => {
    if (selectedExamId) {
      void loadBoard(selectedExamId);
    }
  }, [selectedExamId, loadBoard]);

  const handleExamChange = (examId: string) => {
    setSelectedExamId(examId);
    router.replace(`/leaderboard?examId=${examId}`, { scroll: false });
  };

  const topThree = leaderboard?.entries.slice(0, 3) ?? [];

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      {/* Header + Exam Selector */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-brand-ink">
            <Trophy className="h-6 w-6 text-brand" />
            {pickLocalized(lang, "মেধা তালিকা (Leaderboard)", "Merit Leaderboard")}
          </h1>
          <p className="mt-0.5 text-sm text-brand-muted">
            {pickLocalized(
              lang,
              "শুধুমাত্র প্রথম র‍্যাংকড প্রচেষ্টা মেধা তালিকায় গণ্য হয়।",
              "Only each student's first submitted attempt counts on the ranked leaderboard."
            )}
          </p>
        </div>

        <div className="w-full sm:w-80">
          {loadingExams ? (
            <Skeleton className="h-10 w-full rounded-md bg-white" />
          ) : (
            <Select value={selectedExamId} onValueChange={handleExamChange}>
              <SelectTrigger className="bg-white">
                <SelectValue
                  placeholder={pickLocalized(lang, "পরীক্ষা নির্বাচন করুন", "Select an exam")}
                />
              </SelectTrigger>
              <SelectContent>
                {exams.map((exam) => (
                  <SelectItem key={exam.id} value={exam.id}>
                    {pickLocalized(lang, exam.titleBn, exam.titleEn)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </div>

      {/* Error */}
      {error && (
        <Card className="border-exam-wrong/25 bg-red-50/70 p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-medium text-exam-wrong">{error}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => selectedExamId && void loadBoard(selectedExamId)}
            >
              <RefreshCw className="h-4 w-4" />
              {pickLocalized(lang, "আবার চেষ্টা", "Retry")}
            </Button>
          </div>
        </Card>
      )}

      {/* Loading */}
      {loadingBoard && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Skeleton className="h-40 rounded-xl bg-white" />
            <Skeleton className="h-44 rounded-xl bg-white" />
            <Skeleton className="h-40 rounded-xl bg-white" />
          </div>
          <Skeleton className="h-72 rounded-xl bg-white" />
        </div>
      )}

      {/* Empty */}
      {!loadingBoard && !error && leaderboard && leaderboard.entries.length === 0 && (
        <Card className="border-border bg-white p-12 text-center shadow-sm">
          <Award className="mx-auto mb-3 h-10 w-10 text-brand-muted/60" />
          <h3 className="text-base font-semibold text-brand-ink">
            {pickLocalized(
              lang,
              "এই পরীক্ষায় এখনো কোনো র‍্যাংকড অংশগ্রহণকারী নেই",
              "No ranked participants yet"
            )}
          </h3>
          <p className="mt-1 text-sm text-brand-muted">
            {pickLocalized(
              lang,
              "প্রথম শিক্ষার্থী হিসেবে পরীক্ষাটি সম্পন্ন করে শীর্ষস্থান দখল করুন!",
              "Be the first to complete this mock test and claim the #1 spot."
            )}
          </p>
          {selectedExamId && (
            <Button asChild className="mt-4 bg-brand text-white hover:bg-brand-hover">
              <Link href={`/exams/${selectedExamId}/take`}>
                {pickLocalized(lang, "পরীক্ষা শুরু করুন", "Take This Exam")}
              </Link>
            </Button>
          )}
        </Card>
      )}

      {/* Content */}
      {!loadingBoard && !error && leaderboard && leaderboard.entries.length > 0 && (
        <>
          {/* Current User Highlight */}
          {leaderboard.currentUserEntry && (
            <Card className="border-brand/30 bg-brand-tint shadow-sm">
              <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand font-latin text-sm font-bold text-white">
                    #{formatBengaliNumber(leaderboard.currentUserEntry.rank, lang)}
                  </div>
                  <div>
                    <p className="text-xs font-medium text-brand">
                      {pickLocalized(lang, "আপনার অবস্থান", "Your Standing")}
                    </p>
                    <p className="text-sm font-bold text-brand-ink">
                      {leaderboard.currentUserEntry.userName}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-5 text-right text-sm">
                  <div>
                    <p className="text-[11px] text-brand-muted">
                      {pickLocalized(lang, "স্কোর", "Score")}
                    </p>
                    <p className="font-latin font-bold tabular-nums text-brand">
                      {formatBengaliNumber(leaderboard.currentUserEntry.score.toFixed(2), lang)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-brand-muted">
                      {pickLocalized(lang, "সময়", "Time")}
                    </p>
                    <p className="font-latin font-semibold tabular-nums text-brand-ink">
                      {formatTime(leaderboard.currentUserEntry.durationSeconds, lang)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Top 3 Podium */}
          <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-3 sm:items-end">
            {topThree[1] && (
              <div className="order-2 sm:order-1">
                <PodiumCard entry={topThree[1]} position={2} lang={lang} />
              </div>
            )}
            {topThree[0] && (
              <div className="order-1 sm:order-2">
                <PodiumCard entry={topThree[0]} position={1} lang={lang} />
              </div>
            )}
            {topThree[2] && (
              <div className="order-3">
                <PodiumCard entry={topThree[2]} position={3} lang={lang} />
              </div>
            )}
          </div>

          {/* Full Rankings Table */}
          <Card className="border-border bg-white shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-3">
              <CardTitle className="text-base font-semibold text-brand-ink">
                {pickLocalized(lang, "পূর্ণাঙ্গ তালিকা", "Full Standings")}
              </CardTitle>
              <Badge variant="outline" className="gap-1 text-xs text-brand-muted">
                <Users className="h-3.5 w-3.5" />
                {formatBengaliNumber(leaderboard.totalParticipants, lang)}{" "}
                {pickLocalized(lang, "জন অংশগ্রহণকারী", "participants")}
              </Badge>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-exam-surface/70">
                      <TableHead className="w-16">
                        {pickLocalized(lang, "র‍্যাংক", "RANK")}
                      </TableHead>
                      <TableHead>{pickLocalized(lang, "শিক্ষার্থী", "Student")}</TableHead>
                      <TableHead className="hidden sm:table-cell">
                        {pickLocalized(lang, "বিভাগ", "Stream")}
                      </TableHead>
                      <TableHead className="text-right">
                        {pickLocalized(lang, "স্কোর", "Score")}
                      </TableHead>
                      <TableHead className="text-right">
                        {pickLocalized(lang, "সঠিক / ভুল", "C / W")}
                      </TableHead>
                      <TableHead className="hidden text-right md:table-cell">
                        {pickLocalized(lang, "সময়", "Time")}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {leaderboard.entries.map((entry) => (
                      <TableRow
                        key={`${entry.userId}-${entry.rank}`}
                        className={cn(
                          entry.isCurrentUser
                            ? "bg-brand-tint/70 font-medium hover:bg-brand-tint"
                            : "hover:bg-exam-surface/40"
                        )}
                      >
                        <TableCell className="font-latin font-bold tabular-nums text-brand-ink">
                          #{formatBengaliNumber(entry.rank, lang)}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-brand-ink">
                              {entry.userName}
                            </span>
                            {entry.isCurrentUser && (
                              <Badge className="bg-brand px-1.5 py-0 text-[10px] text-white hover:bg-brand">
                                {pickLocalized(lang, "আপনি", "You")}
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="hidden sm:table-cell">
                          <Badge variant="outline" className="text-[11px] font-normal">
                            {streamLabel(entry.stream, lang)}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-latin font-bold tabular-nums text-brand">
                          {formatBengaliNumber(entry.score.toFixed(2), lang)}
                        </TableCell>
                        <TableCell className="text-right font-latin text-xs tabular-nums">
                          <span className="font-semibold text-exam-correct">
                            {formatBengaliNumber(entry.correctCount, lang)}
                          </span>{" "}
                          /{" "}
                          <span className="font-semibold text-exam-wrong">
                            {formatBengaliNumber(entry.wrongCount, lang)}
                          </span>
                        </TableCell>
                        <TableCell className="hidden text-right font-latin text-xs tabular-nums text-brand-muted md:table-cell">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatTime(entry.durationSeconds, lang)}
                          </span>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

export default function LeaderboardPage() {
  const { data: session } = useSession();
  const user = session?.user as
    | { name?: string | null; email?: string | null; role?: "STUDENT" | "ADMIN"; stream?: string | null }
    | undefined;

  return (
    <DashboardShell role="STUDENT" user={user ?? null}>
      <React.Suspense
        fallback={
          <div className="mx-auto w-full max-w-5xl space-y-4">
            <Skeleton className="h-12 w-64 rounded-lg bg-white" />
            <Skeleton className="h-44 rounded-xl bg-white" />
            <Skeleton className="h-64 rounded-xl bg-white" />
          </div>
        }
      >
        <LeaderboardInner />
      </React.Suspense>
    </DashboardShell>
  );
}
