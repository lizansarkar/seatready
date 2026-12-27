"use client";

import * as React from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  ArrowRight,
  ClipboardList,
  CreditCard,
  Database,
  Layers,
  RefreshCw,
  Upload,
} from "lucide-react";

import { DashboardShell } from "@/components/layout/DashboardShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { ExamSummaryDto, UnitDto } from "@/types/seatready";

interface AdminStats {
  units: number;
  subjects: number;
  chapters: number;
  exams: number;
  publishedExams: number;
  questions: number;
  pendingPayments: number;
}

export default function AdminOverviewPage() {
  const { data: session } = useSession();
  const [stats, setStats] = React.useState<AdminStats | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadStats = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [unitsRes, examsRes, questionsRes, paymentsRes] = await Promise.all([
        fetch("/api/admin/units", { cache: "no-store" }),
        fetch("/api/admin/exams", { cache: "no-store" }),
        fetch("/api/admin/questions?limit=1", { cache: "no-store" }),
        fetch("/api/admin/payments?status=PENDING", { cache: "no-store" }),
      ]);

      if (!unitsRes.ok || !examsRes.ok || !questionsRes.ok) {
        throw new Error("Admin access required or failed to load stats.");
      }

      const unitsJson = (await unitsRes.json()) as { units: UnitDto[] };
      const examsJson = (await examsRes.json()) as { exams: ExamSummaryDto[] };
      const questionsJson = (await questionsRes.json()) as {
        pagination?: { total?: number };
        questions?: unknown[];
      };
      const paymentsJson = paymentsRes.ok
        ? ((await paymentsRes.json()) as { pendingCount?: number })
        : { pendingCount: 0 };

      const unitsList = unitsJson.units ?? [];
      let subjectsCount = 0;
      let chaptersCount = 0;
      for (const u of unitsList) {
        const subs = u.subjects ?? [];
        subjectsCount += subs.length;
        for (const s of subs) {
          chaptersCount += (s.chapters ?? []).length;
        }
      }

      const examsList = examsJson.exams ?? [];
      setStats({
        units: unitsList.length,
        subjects: subjectsCount,
        chapters: chaptersCount,
        exams: examsList.length,
        publishedExams: examsList.filter((e) => e.status === "PUBLISHED").length,
        questions: questionsJson.pagination?.total ?? questionsJson.questions?.length ?? 0,
        pendingPayments: paymentsJson.pendingCount ?? 0,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load admin overview.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadStats();
  }, [loadStats]);

  const user = session?.user as
    | { name?: string | null; email?: string | null; role?: "STUDENT" | "ADMIN"; stream?: string | null }
    | undefined;

  return (
    <DashboardShell role="ADMIN" user={user ?? null}>
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-brand-ink">
            SeatReady Admin Panel
          </h1>
          <p className="mt-0.5 text-sm text-brand-muted">
            Manage university units, subjects, chapters, bilingual question bank, and mock exams.
          </p>
        </div>

        {error && (
          <Card className="border-exam-wrong/25 bg-red-50/70 p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium text-exam-wrong">{error}</p>
              <Button variant="outline" size="sm" onClick={() => void loadStats()}>
                <RefreshCw className="h-4 w-4" />
                Retry
              </Button>
            </div>
          </Card>
        )}

        {loading && (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-xl bg-white" />
            ))}
          </div>
        )}

        {!loading && stats && (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Card className="border-border bg-white shadow-sm">
              <CardContent className="p-5">
                <p className="text-xs font-medium text-brand-muted">Units</p>
                <p className="mt-1 font-latin text-3xl font-bold tabular-nums text-brand-ink">
                  {stats.units}
                </p>
                <p className="mt-1 text-xs text-brand-muted">
                  {stats.subjects} subjects · {stats.chapters} chapters
                </p>
              </CardContent>
            </Card>
            <Card className="border-border bg-white shadow-sm">
              <CardContent className="p-5">
                <p className="text-xs font-medium text-brand-muted">Total Exams</p>
                <p className="mt-1 font-latin text-3xl font-bold tabular-nums text-brand-ink">
                  {stats.exams}
                </p>
                <p className="mt-1 text-xs text-exam-correct">
                  {stats.publishedExams} published
                </p>
              </CardContent>
            </Card>
            <Card className="border-border bg-white shadow-sm">
              <CardContent className="p-5">
                <p className="text-xs font-medium text-brand-muted">Question Bank</p>
                <p className="mt-1 font-latin text-3xl font-bold tabular-nums text-brand">
                  {stats.questions}
                </p>
                <p className="mt-1 text-xs text-brand-muted">Bilingual MCQs</p>
              </CardContent>
            </Card>
            <Card className="border-brand/20 bg-brand text-white shadow-sm">
              <CardContent className="flex h-full flex-col justify-between p-5">
                <div>
                  <p className="text-xs font-medium text-white/80">Quick Action</p>
                  <p className="mt-1 text-base font-bold">Bulk Upload MCQs</p>
                </div>
                <Button
                  asChild
                  size="sm"
                  className="mt-3 w-fit bg-white text-brand hover:bg-brand-tint"
                >
                  <Link href="/admin/questions?tab=bulk">
                    <Upload className="h-3.5 w-3.5" />
                    Import JSON / CSV
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Quick Navigation Cards */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="border-border bg-white shadow-sm transition-shadow hover:shadow-md">
            <CardHeader>
              <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-brand-tint text-brand">
                <Layers className="h-5 w-5" />
              </div>
              <CardTitle className="text-base font-bold text-brand-ink">
                Units, Subjects & Chapters
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm">
                Structure admission groups (GST, DU, RU, CU, JU, HSTU) and syllabus chapters.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline" size="sm" className="w-full justify-between">
                <Link href="/admin/units">
                  Manage Taxonomy <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="border-border bg-white shadow-sm transition-shadow hover:shadow-md">
            <CardHeader>
              <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-brand-tint text-brand">
                <ClipboardList className="h-5 w-5" />
              </div>
              <CardTitle className="text-base font-bold text-brand-ink">
                Mock Exams Builder
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm">
                Create timed exams, toggle Free/Pro, publish drafts, and attach ordered questions.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline" size="sm" className="w-full justify-between">
                <Link href="/admin/exams">
                  Manage Exams <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="border-border bg-white shadow-sm transition-shadow hover:shadow-md">
            <CardHeader>
              <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-brand-tint text-brand">
                <Database className="h-5 w-5" />
              </div>
              <CardTitle className="text-base font-bold text-brand-ink">
                Question Bank & Bulk Import
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm">
                Add single bilingual questions, filter by subject, or batch import JSON / CSV.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline" size="sm" className="w-full justify-between">
                <Link href="/admin/questions">
                  Open Question Bank <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="border-border bg-white shadow-sm transition-shadow hover:shadow-md">
            <CardHeader>
              <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-brand-tint text-brand">
                <CreditCard className="h-5 w-5" />
              </div>
              <CardTitle className="text-base font-bold text-brand-ink">
                Manual Payments Approval
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm">
                {stats && stats.pendingPayments > 0
                  ? `${stats.pendingPayments} pending Nagad/bKash payment(s) awaiting review.`
                  : "Review Nagad / bKash TrxID submissions and approve subscriptions."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline" size="sm" className="w-full justify-between">
                <Link href="/admin/payments">
                  Review Payments <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardShell>
  );
}
