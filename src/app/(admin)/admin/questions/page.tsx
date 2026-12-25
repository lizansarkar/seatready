"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { Loader2, Plus, Trash2 } from "lucide-react";

import { BulkQuestionUpload } from "@/components/admin/BulkQuestionUpload";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type {
  AdminQuestionDto,
  ApiErrorResponse,
  Difficulty,
  OptionKey,
  UnitDto,
} from "@/types/seatready";

const EMPTY_FORM = {
  subjectId: "",
  chapterId: "",
  questionTextBn: "",
  questionTextEn: "",
  optionABn: "",
  optionAEn: "",
  optionBBn: "",
  optionBEn: "",
  optionCBn: "",
  optionCEn: "",
  optionDBn: "",
  optionDEn: "",
  correctOption: "A" as OptionKey,
  explanationBn: "",
  explanationEn: "",
  examTrapBn: "",
  examTrapEn: "",
  sourceYear: "",
  difficulty: "MEDIUM" as Difficulty,
};

function AdminQuestionsInner() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") === "bulk" ? "bulk" : "bank";

  const [tab, setTab] = React.useState(initialTab);
  const [units, setUnits] = React.useState<UnitDto[]>([]);
  const [questions, setQuestions] = React.useState<AdminQuestionDto[]>([]);
  const [total, setTotal] = React.useState(0);
  const [subjectFilter, setSubjectFilter] = React.useState("ALL");
  const [loading, setLoading] = React.useState(true);
  const [addOpen, setAddOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [form, setForm] = React.useState(EMPTY_FORM);

  const loadUnits = React.useCallback(async () => {
    try {
      const res = await fetch("/api/admin/units", { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as { units: UnitDto[] };
      setUnits(json.units ?? []);
    } catch {
      // handled silently
    }
  }, []);

  const loadQuestions = React.useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: "100" });
      if (subjectFilter !== "ALL") params.set("subjectId", subjectFilter);
      const res = await fetch(`/api/admin/questions?${params.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) throw new Error("Failed to load questions");
      const json = (await res.json()) as {
        questions: AdminQuestionDto[];
        pagination?: { total?: number };
      };
      setQuestions(json.questions ?? []);
      setTotal(json.pagination?.total ?? json.questions?.length ?? 0);
    } catch {
      toast.error("Failed to load question bank.");
    } finally {
      setLoading(false);
    }
  }, [subjectFilter]);

  React.useEffect(() => {
    void loadUnits();
  }, [loadUnits]);

  React.useEffect(() => {
    void loadQuestions();
  }, [loadQuestions]);

  const allSubjects = React.useMemo(
    () =>
      units.flatMap((u) =>
        (u.subjects ?? []).map((s) => ({ ...s, unitNameEn: u.nameEn }))
      ),
    [units]
  );

  const chaptersForFormSubject = React.useMemo(() => {
    const sub = allSubjects.find((s) => s.id === form.subjectId);
    return sub?.chapters ?? [];
  }, [allSubjects, form.subjectId]);

  const openAddDialog = () => {
    setForm({
      ...EMPTY_FORM,
      subjectId: subjectFilter !== "ALL" ? subjectFilter : allSubjects[0]?.id ?? "",
    });
    setAddOpen(true);
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          chapterId: form.chapterId || null,
          questionTextEn: form.questionTextEn || null,
          optionAEn: form.optionAEn || null,
          optionBEn: form.optionBEn || null,
          optionCEn: form.optionCEn || null,
          optionDEn: form.optionDEn || null,
          explanationBn: form.explanationBn || null,
          explanationEn: form.explanationEn || null,
          examTrapBn: form.examTrapBn || null,
          examTrapEn: form.examTrapEn || null,
          sourceYear: form.sourceYear || null,
        }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as ApiErrorResponse | null;
        throw new Error(err?.error ?? "Failed to create question");
      }
      toast.success("Question added to bank");
      setAddOpen(false);
      await loadQuestions();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save question");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this question permanently?")) return;
    try {
      const res = await fetch(`/api/admin/questions/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as ApiErrorResponse | null;
        throw new Error(err?.error ?? "Delete failed");
      }
      toast.success("Question deleted");
      await loadQuestions();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-brand-ink">
            Question Bank
          </h1>
          <p className="mt-0.5 text-sm text-brand-muted">
            Manage bilingual MCQs ({total} total) or bulk upload JSON / CSV files.
          </p>
        </div>
        <Button
          onClick={openAddDialog}
          disabled={allSubjects.length === 0}
          className="bg-brand text-white hover:bg-brand-hover"
        >
          <Plus className="h-4 w-4" />
          Add Question
        </Button>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="space-y-4">
        <TabsList className="bg-white border border-border">
          <TabsTrigger
            value="bank"
            className="data-[state=active]:bg-brand data-[state=active]:text-white"
          >
            Question List ({total})
          </TabsTrigger>
          <TabsTrigger
            value="bulk"
            className="data-[state=active]:bg-brand data-[state=active]:text-white"
          >
            Bulk Upload (JSON / CSV)
          </TabsTrigger>
        </TabsList>

        <TabsContent value="bank" className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <Select value={subjectFilter} onValueChange={setSubjectFilter}>
              <SelectTrigger className="w-72 bg-white">
                <SelectValue placeholder="Filter by subject" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Subjects</SelectItem>
                {allSubjects.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.unitNameEn} — {s.nameEn}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {loading ? (
            <Skeleton className="h-72 rounded-xl bg-white" />
          ) : (
            <Card className="border-border bg-white shadow-sm">
              <CardHeader className="border-b border-border pb-3">
                <CardTitle className="text-base font-semibold">
                  Showing {questions.length} of {total} questions
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-exam-surface">
                        <TableHead className="min-w-[260px]">Question (BN / EN)</TableHead>
                        <TableHead>Subject / Chapter</TableHead>
                        <TableHead className="text-center">Answer</TableHead>
                        <TableHead>Difficulty</TableHead>
                        <TableHead>Year</TableHead>
                        <TableHead className="text-right">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {questions.length === 0 ? (
                        <TableRow>
                          <TableCell
                            colSpan={6}
                            className="py-10 text-center text-sm text-brand-muted"
                          >
                            No questions found. Add a single question or use Bulk Upload.
                          </TableCell>
                        </TableRow>
                      ) : (
                        questions.map((q) => (
                          <TableRow key={q.id}>
                            <TableCell>
                              <p className="line-clamp-2 text-sm font-medium text-brand-ink">
                                {q.questionTextBn}
                              </p>
                              {q.questionTextEn && (
                                <p className="mt-0.5 line-clamp-1 text-xs text-brand-muted">
                                  {q.questionTextEn}
                                </p>
                              )}
                            </TableCell>
                            <TableCell className="text-xs">
                              <p className="font-medium text-brand-ink">{q.subjectNameEn}</p>
                              <p className="text-brand-muted">
                                {q.chapterNameEn ?? "—"}
                              </p>
                            </TableCell>
                            <TableCell className="text-center">
                              <Badge className="bg-brand-tint font-latin text-brand hover:bg-brand-tint">
                                {q.correctOption}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className="text-[11px]">
                                {q.difficulty}
                              </Badge>
                            </TableCell>
                            <TableCell className="font-latin text-xs text-brand-muted">
                              {q.sourceYear ?? "—"}
                            </TableCell>
                            <TableCell className="text-right">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-exam-wrong hover:bg-red-50 hover:text-exam-wrong"
                                onClick={() => void handleDelete(q.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="bulk">
          <BulkQuestionUpload
            units={units}
            onUploaded={() => {
              void loadQuestions();
              void loadUnits();
              setTab("bank");
            }}
          />
        </TabsContent>
      </Tabs>

      {/* Single Question Add Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto bg-white">
          <DialogHeader>
            <DialogTitle>Add Single Bilingual Question</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveQuestion} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Subject *</Label>
                <Select
                  value={form.subjectId}
                  onValueChange={(v) => setForm((f) => ({ ...f, subjectId: v, chapterId: "" }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select subject" />
                  </SelectTrigger>
                  <SelectContent>
                    {allSubjects.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.unitNameEn} — {s.nameEn}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Chapter (optional)</Label>
                <Select
                  value={form.chapterId || "__none__"}
                  onValueChange={(v) =>
                    setForm((f) => ({ ...f, chapterId: v === "__none__" ? "" : v }))
                  }
                  disabled={chaptersForFormSubject.length === 0}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="None" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">None</SelectItem>
                    {chaptersForFormSubject.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.nameEn}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Question Text (Bangla) *</Label>
              <Input
                required
                value={form.questionTextBn}
                onChange={(e) => setForm((f) => ({ ...f, questionTextBn: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Question Text (English)</Label>
              <Input
                value={form.questionTextEn}
                onChange={(e) => setForm((f) => ({ ...f, questionTextEn: e.target.value }))}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(["A", "B", "C", "D"] as OptionKey[]).map((k) => {
                const bnKey = `option${k}Bn` as keyof typeof form;
                const enKey = `option${k}En` as keyof typeof form;
                return (
                  <div key={k} className="space-y-1.5 rounded-lg border border-border p-3">
                    <Label className="text-xs font-bold">Option {k} *</Label>
                    <Input
                      required
                      placeholder={`Option ${k} (BN)`}
                      value={form[bnKey]}
                      onChange={(e) => setForm((f) => ({ ...f, [bnKey]: e.target.value }))}
                      className="h-9 text-sm"
                    />
                    <Input
                      placeholder={`Option ${k} (EN, optional)`}
                      value={form[enKey]}
                      onChange={(e) => setForm((f) => ({ ...f, [enKey]: e.target.value }))}
                      className="h-9 text-sm"
                    />
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Correct Option *</Label>
                <Select
                  value={form.correctOption}
                  onValueChange={(v) =>
                    setForm((f) => ({ ...f, correctOption: v as OptionKey }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="A">A</SelectItem>
                    <SelectItem value="B">B</SelectItem>
                    <SelectItem value="C">C</SelectItem>
                    <SelectItem value="D">D</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Difficulty</Label>
                <Select
                  value={form.difficulty}
                  onValueChange={(v) =>
                    setForm((f) => ({ ...f, difficulty: v as Difficulty }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="EASY">EASY</SelectItem>
                    <SelectItem value="MEDIUM">MEDIUM</SelectItem>
                    <SelectItem value="HARD">HARD</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Source Year</Label>
                <Input
                  placeholder="GST C 2025-26"
                  value={form.sourceYear}
                  onChange={(e) => setForm((f) => ({ ...f, sourceYear: e.target.value }))}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Explanation (BN)</Label>
                <Input
                  value={form.explanationBn}
                  onChange={(e) => setForm((f) => ({ ...f, explanationBn: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Explanation (EN)</Label>
                <Input
                  value={form.explanationEn}
                  onChange={(e) => setForm((f) => ({ ...f, explanationEn: e.target.value }))}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Exam Trap (BN)</Label>
                <Input
                  value={form.examTrapBn}
                  onChange={(e) => setForm((f) => ({ ...f, examTrapBn: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Exam Trap (EN)</Label>
                <Input
                  value={form.examTrapEn}
                  onChange={(e) => setForm((f) => ({ ...f, examTrapEn: e.target.value }))}
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="bg-brand text-white hover:bg-brand-hover"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Question
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function AdminQuestionsPage() {
  const { data: session } = useSession();
  const user = session?.user as
    | { name?: string | null; email?: string | null; role?: "STUDENT" | "ADMIN"; stream?: string | null }
    | undefined;

  return (
    <DashboardShell role="ADMIN" user={user ?? null}>
      <React.Suspense fallback={<Skeleton className="h-72 rounded-xl bg-white" />}>
        <AdminQuestionsInner />
      </React.Suspense>
    </DashboardShell>
  );
}
