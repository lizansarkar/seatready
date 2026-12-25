"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import {
  ArrowDown,
  ArrowUp,
  ListChecks,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";

import { DashboardShell } from "@/components/layout/DashboardShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { cn } from "@/lib/utils";
import type {
  AdminQuestionDto,
  ApiErrorResponse,
  ExamStatus,
  ExamSummaryDto,
  UnitDto,
} from "@/types/seatready";

export default function AdminExamsPage() {
  const { data: session } = useSession();

  const [exams, setExams] = React.useState<ExamSummaryDto[]>([]);
  const [units, setUnits] = React.useState<UnitDto[]>([]);
  const [questions, setQuestions] = React.useState<AdminQuestionDto[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  // Exam create/edit dialog
  const [examDialogOpen, setExamDialogOpen] = React.useState(false);
  const [editingExam, setEditingExam] = React.useState<ExamSummaryDto | null>(null);
  const [examForm, setExamForm] = React.useState({
    unitId: "",
    titleBn: "",
    titleEn: "",
    totalQuestions: "100",
    durationMinutes: "60",
    negativeMark: "0.25",
    passMark: "30",
    isFree: true,
    status: "DRAFT" as ExamStatus,
  });

  // Attach questions dialog
  const [attachOpen, setAttachOpen] = React.useState(false);
  const [attachExam, setAttachExam] = React.useState<ExamSummaryDto | null>(null);
  const [attachLoading, setAttachLoading] = React.useState(false);
  const [selectedQuestionIds, setSelectedQuestionIds] = React.useState<string[]>([]);
  const [questionFilterUnit, setQuestionFilterUnit] = React.useState<string>("ALL");
  const [questionSearch, setQuestionSearch] = React.useState<string>("");

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const [examsRes, unitsRes, qRes] = await Promise.all([
        fetch("/api/admin/exams", { cache: "no-store" }),
        fetch("/api/admin/units", { cache: "no-store" }),
        fetch("/api/admin/questions?limit=200", { cache: "no-store" }),
      ]);
      if (!examsRes.ok || !unitsRes.ok || !qRes.ok) {
        throw new Error("Failed to load exam management data");
      }
      const examsJson = (await examsRes.json()) as { exams: ExamSummaryDto[] };
      const unitsJson = (await unitsRes.json()) as { units: UnitDto[] };
      const qJson = (await qRes.json()) as { questions: AdminQuestionDto[] };
      setExams(examsJson.exams ?? []);
      setUnits(unitsJson.units ?? []);
      setQuestions(qJson.questions ?? []);
    } catch {
      toast.error("Could not load admin exams data.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const openCreateExam = () => {
    setEditingExam(null);
    setExamForm({
      unitId: units[0]?.id ?? "",
      titleBn: "",
      titleEn: "",
      totalQuestions: "100",
      durationMinutes: "60",
      negativeMark: "0.25",
      passMark: "30",
      isFree: true,
      status: "DRAFT",
    });
    setExamDialogOpen(true);
  };

  const openEditExam = (exam: ExamSummaryDto) => {
    setEditingExam(exam);
    setExamForm({
      unitId: exam.unitId,
      titleBn: exam.titleBn,
      titleEn: exam.titleEn,
      totalQuestions: String(exam.totalQuestions),
      durationMinutes: String(exam.durationMinutes),
      negativeMark: String(exam.negativeMark),
      passMark: String(exam.passMark),
      isFree: exam.isFree,
      status: exam.status,
    });
    setExamDialogOpen(true);
  };

  const saveExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editingExam
        ? `/api/admin/exams/${editingExam.id}`
        : "/api/admin/exams";
      const res = await fetch(url, {
        method: editingExam ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          unitId: examForm.unitId,
          titleBn: examForm.titleBn,
          titleEn: examForm.titleEn,
          totalQuestions: Number(examForm.totalQuestions) || 100,
          durationMinutes: Number(examForm.durationMinutes) || 60,
          negativeMark: Number(examForm.negativeMark) || 0,
          passMark: Number(examForm.passMark) || 0,
          isFree: examForm.isFree,
          status: examForm.status,
        }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as ApiErrorResponse | null;
        throw new Error(err?.error ?? "Failed to save exam");
      }
      toast.success(editingExam ? "Exam updated" : "Exam created");
      setExamDialogOpen(false);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save exam");
    } finally {
      setSaving(false);
    }
  };

  const quickPatchExam = async (
    exam: ExamSummaryDto,
    patch: { isFree?: boolean; status?: ExamStatus }
  ) => {
    try {
      const res = await fetch(`/api/admin/exams/${exam.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as ApiErrorResponse | null;
        throw new Error(err?.error ?? "Update failed");
      }
      toast.success("Exam updated");
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    }
  };

  const deleteExam = async (id: string) => {
    if (!window.confirm("Delete this exam permanently?")) return;
    try {
      const res = await fetch(`/api/admin/exams/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as ApiErrorResponse | null;
        throw new Error(err?.error ?? "Delete failed");
      }
      toast.success("Exam deleted");
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    }
  };

  const openAttachQuestions = async (exam: ExamSummaryDto) => {
    setAttachExam(exam);
    setQuestionFilterUnit(exam.unitId);
    setQuestionSearch("");
    setAttachOpen(true);
    setAttachLoading(true);
    try {
      const res = await fetch(`/api/admin/exams/${exam.id}`, { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to fetch exam questions");
      const json = (await res.json()) as { exam?: { questionIds?: string[] } };
      setSelectedQuestionIds(json.exam?.questionIds ?? []);
    } catch {
      toast.error("Failed to load currently attached questions.");
      setSelectedQuestionIds([]);
    } finally {
      setAttachLoading(false);
    }
  };

  const toggleQuestionId = (qId: string) => {
    setSelectedQuestionIds((prev) =>
      prev.includes(qId) ? prev.filter((id) => id !== qId) : [...prev, qId]
    );
  };

  const moveQuestionOrder = (qId: string, dir: -1 | 1) => {
    setSelectedQuestionIds((prev) => {
      const idx = prev.indexOf(qId);
      if (idx === -1) return prev;
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item!);
      return copy;
    });
  };

  const saveAttachedQuestions = async () => {
    if (!attachExam) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/exams/${attachExam.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionIds: selectedQuestionIds }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as ApiErrorResponse | null;
        throw new Error(err?.error ?? "Failed to attach questions");
      }
      toast.success(`Saved ${selectedQuestionIds.length} ordered questions to exam.`);
      setAttachOpen(false);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const filteredQuestions = React.useMemo(() => {
    const q = questionSearch.trim().toLowerCase();
    return questions.filter((item) => {
      if (questionFilterUnit !== "ALL" && item.unitId !== questionFilterUnit) return false;
      if (q) {
        const hay = `${item.questionTextBn} ${item.questionTextEn ?? ""} ${item.subjectNameEn} ${item.sourceYear ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [questions, questionFilterUnit, questionSearch]);

  const user = session?.user as
    | { name?: string | null; email?: string | null; role?: "STUDENT" | "ADMIN"; stream?: string | null }
    | undefined;

  return (
    <DashboardShell role="ADMIN" user={user ?? null}>
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-brand-ink">
              Exams Management
            </h1>
            <p className="mt-0.5 text-sm text-brand-muted">
              Create exams, manage Free/Paid gating, publish status, and order attached MCQs.
            </p>
          </div>
          <Button
            onClick={openCreateExam}
            disabled={units.length === 0}
            className="bg-brand text-white hover:bg-brand-hover"
          >
            <Plus className="h-4 w-4" />
            Create Exam
          </Button>
        </div>

        {loading ? (
          <Skeleton className="h-72 rounded-xl bg-white" />
        ) : (
          <Card className="border-border bg-white shadow-sm">
            <CardHeader className="border-b border-border pb-3">
              <CardTitle className="text-base font-semibold">
                All Exams ({exams.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-exam-surface">
                      <TableHead className="min-w-[220px]">Exam (EN / BN)</TableHead>
                      <TableHead>Unit</TableHead>
                      <TableHead className="text-center">MCQs</TableHead>
                      <TableHead>Access</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {exams.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="py-10 text-center text-sm text-brand-muted">
                          No exams yet. Create your first mock test above.
                        </TableCell>
                      </TableRow>
                    ) : (
                      exams.map((exam) => (
                        <TableRow key={exam.id}>
                          <TableCell>
                            <p className="font-medium text-brand-ink">{exam.titleEn}</p>
                            <p className="text-xs text-brand-muted">{exam.titleBn}</p>
                            <p className="mt-0.5 text-[11px] text-brand-muted">
                              {exam.durationMinutes}m · -{exam.negativeMark.toFixed(2)} neg · Pass{" "}
                              {exam.passMark}
                            </p>
                          </TableCell>
                          <TableCell className="text-xs">
                            <Badge className="bg-brand-tint text-brand hover:bg-brand-tint">
                              {exam.unit.universityGroup}
                            </Badge>
                            <p className="mt-1 text-brand-muted">{exam.unit.nameEn}</p>
                          </TableCell>
                          <TableCell className="text-center font-latin text-sm font-semibold tabular-nums">
                            {exam.questionCount} / {exam.totalQuestions}
                          </TableCell>
                          <TableCell>
                            <button
                              type="button"
                              onClick={() => void quickPatchExam(exam, { isFree: !exam.isFree })}
                              className="cursor-pointer"
                            >
                              {exam.isFree ? (
                                <Badge className="bg-green-50 text-exam-correct hover:bg-green-100">
                                  FREE
                                </Badge>
                              ) : (
                                <Badge className="bg-brand text-white hover:bg-brand-hover">
                                  PRO
                                </Badge>
                              )}
                            </button>
                          </TableCell>
                          <TableCell>
                            <Select
                              value={exam.status}
                              onValueChange={(v) =>
                                void quickPatchExam(exam, { status: v as ExamStatus })
                              }
                            >
                              <SelectTrigger className="h-8 w-32 text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="DRAFT">DRAFT</SelectItem>
                                <SelectItem value="PUBLISHED">PUBLISHED</SelectItem>
                                <SelectItem value="ARCHIVED">ARCHIVED</SelectItem>
                              </SelectContent>
                            </Select>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="inline-flex items-center gap-1">
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 gap-1 text-xs"
                                onClick={() => void openAttachQuestions(exam)}
                              >
                                <ListChecks className="h-3.5 w-3.5" />
                                Questions
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => openEditExam(exam)}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-exam-wrong hover:bg-red-50 hover:text-exam-wrong"
                                onClick={() => void deleteExam(exam.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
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
      </div>

      {/* Create / Edit Exam Dialog */}
      <Dialog open={examDialogOpen} onOpenChange={setExamDialogOpen}>
        <DialogContent className="max-w-lg bg-white">
          <DialogHeader>
            <DialogTitle>{editingExam ? "Edit Exam" : "Create New Exam"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={saveExam} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Unit</Label>
              <Select
                value={examForm.unitId}
                onValueChange={(v) => setExamForm((f) => ({ ...f, unitId: v }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {units.map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      {u.universityGroup} — {u.nameEn}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Title (English)</Label>
              <Input
                required
                value={examForm.titleEn}
                onChange={(e) => setExamForm((f) => ({ ...f, titleEn: e.target.value }))}
                placeholder="GST C Unit Full Mock 01"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Title (Bangla)</Label>
              <Input
                required
                value={examForm.titleBn}
                onChange={(e) => setExamForm((f) => ({ ...f, titleBn: e.target.value }))}
                placeholder="গুচ্ছ গ ইউনিট পূর্ণাঙ্গ মক টেস্ট ০১"
              />
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="space-y-1">
                <Label className="text-xs">Total MCQs</Label>
                <Input
                  type="number"
                  min={1}
                  value={examForm.totalQuestions}
                  onChange={(e) =>
                    setExamForm((f) => ({ ...f, totalQuestions: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Minutes</Label>
                <Input
                  type="number"
                  min={1}
                  value={examForm.durationMinutes}
                  onChange={(e) =>
                    setExamForm((f) => ({ ...f, durationMinutes: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Neg. Mark</Label>
                <Input
                  type="number"
                  step="0.05"
                  min={0}
                  value={examForm.negativeMark}
                  onChange={(e) =>
                    setExamForm((f) => ({ ...f, negativeMark: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Pass Mark</Label>
                <Input
                  type="number"
                  step="0.5"
                  min={0}
                  value={examForm.passMark}
                  onChange={(e) => setExamForm((f) => ({ ...f, passMark: e.target.value }))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Access</Label>
                <Select
                  value={examForm.isFree ? "free" : "pro"}
                  onValueChange={(v) => setExamForm((f) => ({ ...f, isFree: v === "free" }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="free">Free for all students</SelectItem>
                    <SelectItem value="pro">Pro (Subscription Required)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select
                  value={examForm.status}
                  onValueChange={(v) =>
                    setExamForm((f) => ({ ...f, status: v as ExamStatus }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="DRAFT">DRAFT</SelectItem>
                    <SelectItem value="PUBLISHED">PUBLISHED</SelectItem>
                    <SelectItem value="ARCHIVED">ARCHIVED</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setExamDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="bg-brand text-white hover:bg-brand-hover"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Exam
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Attach Ordered Questions Dialog */}
      <Dialog open={attachOpen} onOpenChange={setAttachOpen}>
        <DialogContent className="flex max-h-[90vh] max-w-4xl flex-col bg-white">
          <DialogHeader>
            <DialogTitle>
              Attach Questions — {attachExam?.titleEn}
            </DialogTitle>
            <DialogDescription>
              Select questions below to include them in this exam. Checked order defines question position (1, 2, 3...).
            </DialogDescription>
          </DialogHeader>

          {attachLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-brand" />
            </div>
          ) : (
            <div className="grid flex-1 grid-cols-1 gap-4 overflow-hidden md:grid-cols-12">
              {/* Left: Question Picker */}
              <div className="flex flex-col gap-2.5 overflow-hidden md:col-span-7">
                <div className="flex gap-2">
                  <Input
                    value={questionSearch}
                    onChange={(e) => setQuestionSearch(e.target.value)}
                    placeholder="Search text, subject, year..."
                    className="h-9"
                  />
                  <Select value={questionFilterUnit} onValueChange={setQuestionFilterUnit}>
                    <SelectTrigger className="h-9 w-44">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All Units</SelectItem>
                      {units.map((u) => (
                        <SelectItem key={u.id} value={u.id}>
                          {u.nameEn}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="max-h-96 flex-1 space-y-1.5 overflow-y-auto rounded-lg border border-border p-2">
                  {filteredQuestions.map((q) => {
                    const checked = selectedQuestionIds.includes(q.id);
                    const orderPos = checked ? selectedQuestionIds.indexOf(q.id) + 1 : null;
                    return (
                      <label
                        key={q.id}
                        className={cn(
                          "flex cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 text-xs transition-colors",
                          checked
                            ? "border-brand/40 bg-brand-tint/60"
                            : "border-transparent hover:bg-exam-surface"
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleQuestionId(q.id)}
                          className="mt-0.5 h-4 w-4 accent-[#16301c]"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-2 font-medium text-brand-ink">
                            {orderPos ? (
                              <span className="mr-1.5 font-latin font-bold text-brand">
                                #{orderPos}
                              </span>
                            ) : null}
                            {q.questionTextBn}
                          </p>
                          <p className="mt-0.5 text-[11px] text-brand-muted">
                            {q.subjectNameEn} · Ans: {q.correctOption} · {q.difficulty}
                          </p>
                        </div>
                      </label>
                    );
                  })}
                  {filteredQuestions.length === 0 && (
                    <p className="py-8 text-center text-xs text-brand-muted">
                      No matching questions found.
                    </p>
                  )}
                </div>
              </div>

              {/* Right: Selected Order */}
              <div className="flex flex-col gap-2 overflow-hidden md:col-span-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-brand-ink">
                    Selected Order ({selectedQuestionIds.length})
                  </p>
                  {selectedQuestionIds.length > 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-[11px] text-exam-wrong"
                      onClick={() => setSelectedQuestionIds([])}
                    >
                      Clear all
                    </Button>
                  )}
                </div>
                <div className="max-h-96 flex-1 space-y-1 overflow-y-auto rounded-lg border border-border bg-exam-surface/50 p-2">
                  {selectedQuestionIds.map((qId, idx) => {
                    const q = questions.find((item) => item.id === qId);
                    return (
                      <div
                        key={qId}
                        className="flex items-center gap-2 rounded border border-border bg-white px-2.5 py-1.5 text-xs"
                      >
                        <span className="w-6 shrink-0 font-latin font-bold text-brand">
                          {idx + 1}.
                        </span>
                        <span className="min-w-0 flex-1 truncate text-brand-ink">
                          {q ? q.questionTextBn : qId}
                        </span>
                        <div className="flex shrink-0 items-center">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveQuestionOrder(qId, -1)}
                            className="p-0.5 text-brand-muted hover:text-brand disabled:opacity-30"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === selectedQuestionIds.length - 1}
                            onClick={() => moveQuestionOrder(qId, 1)}
                            className="p-0.5 text-brand-muted hover:text-brand disabled:opacity-30"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  {selectedQuestionIds.length === 0 && (
                    <p className="py-8 text-center text-xs text-brand-muted">
                      Check questions on the left to build this exam paper.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setAttachOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={saving || attachLoading}
              onClick={() => void saveAttachedQuestions()}
              className="bg-brand text-white hover:bg-brand-hover"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Order ({selectedQuestionIds.length})
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardShell>
  );
}
