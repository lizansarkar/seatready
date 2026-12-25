"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";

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
  ApiErrorResponse,
  ChapterDto,
  Stream,
  SubjectDto,
  UnitDto,
} from "@/types/seatready";

export default function AdminUnitsPage() {
  const { data: session } = useSession();

  const [units, setUnits] = React.useState<UnitDto[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  // Unit dialog
  const [unitOpen, setUnitOpen] = React.useState(false);
  const [editingUnit, setEditingUnit] = React.useState<UnitDto | null>(null);
  const [unitForm, setUnitForm] = React.useState({
    slug: "",
    nameBn: "",
    nameEn: "",
    universityGroup: "GST",
    stream: "COMMERCE" as Stream,
  });

  // Subject dialog
  const [subjectOpen, setSubjectOpen] = React.useState(false);
  const [editingSubject, setEditingSubject] = React.useState<SubjectDto | null>(null);
  const [subjectForm, setSubjectForm] = React.useState({
    unitId: "",
    nameBn: "",
    nameEn: "",
    orderIndex: "0",
  });

  // Chapter dialog
  const [chapterOpen, setChapterOpen] = React.useState(false);
  const [editingChapter, setEditingChapter] = React.useState<ChapterDto | null>(null);
  const [chapterForm, setChapterForm] = React.useState({
    subjectId: "",
    nameBn: "",
    nameEn: "",
  });

  const loadUnits = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/units", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load units");
      const json = (await res.json()) as { units: UnitDto[] };
      setUnits(json.units ?? []);
    } catch {
      toast.error("Failed to load units taxonomy.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadUnits();
  }, [loadUnits]);

  const allSubjects = React.useMemo(
    () =>
      units.flatMap((u) =>
        (u.subjects ?? []).map((s) => ({ ...s, unitNameEn: u.nameEn }))
      ),
    [units]
  );

  const allChapters = React.useMemo(
    () =>
      allSubjects.flatMap((s) =>
        (s.chapters ?? []).map((c) => ({
          ...c,
          subjectNameEn: s.nameEn,
          unitNameEn: s.unitNameEn,
        }))
      ),
    [allSubjects]
  );

  const openCreateUnit = () => {
    setEditingUnit(null);
    setUnitForm({
      slug: "",
      nameBn: "",
      nameEn: "",
      universityGroup: "GST",
      stream: "COMMERCE",
    });
    setUnitOpen(true);
  };

  const openEditUnit = (u: UnitDto) => {
    setEditingUnit(u);
    setUnitForm({
      slug: u.slug,
      nameBn: u.nameBn,
      nameEn: u.nameEn,
      universityGroup: u.universityGroup,
      stream: u.stream,
    });
    setUnitOpen(true);
  };

  const saveUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editingUnit ? `/api/admin/units/${editingUnit.id}` : "/api/admin/units";
      const res = await fetch(url, {
        method: editingUnit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(unitForm),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as ApiErrorResponse | null;
        throw new Error(err?.error ?? "Could not save unit");
      }
      toast.success(editingUnit ? "Unit updated" : "Unit created");
      setUnitOpen(false);
      await loadUnits();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save unit");
    } finally {
      setSaving(false);
    }
  };

  const deleteUnit = async (id: string) => {
    if (!window.confirm("Delete this unit and all nested subjects/chapters?")) return;
    try {
      const res = await fetch(`/api/admin/units/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as ApiErrorResponse | null;
        throw new Error(err?.error ?? "Failed to delete unit");
      }
      toast.success("Unit deleted");
      await loadUnits();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    }
  };

  const openCreateSubject = () => {
    setEditingSubject(null);
    setSubjectForm({
      unitId: units[0]?.id ?? "",
      nameBn: "",
      nameEn: "",
      orderIndex: "0",
    });
    setSubjectOpen(true);
  };

  const openEditSubject = (s: SubjectDto) => {
    setEditingSubject(s);
    setSubjectForm({
      unitId: s.unitId,
      nameBn: s.nameBn,
      nameEn: s.nameEn,
      orderIndex: String(s.orderIndex),
    });
    setSubjectOpen(true);
  };

  const saveSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editingSubject
        ? `/api/admin/subjects/${editingSubject.id}`
        : "/api/admin/subjects";
      const res = await fetch(url, {
        method: editingSubject ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...subjectForm,
          orderIndex: Number(subjectForm.orderIndex) || 0,
        }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as ApiErrorResponse | null;
        throw new Error(err?.error ?? "Could not save subject");
      }
      toast.success(editingSubject ? "Subject updated" : "Subject created");
      setSubjectOpen(false);
      await loadUnits();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save subject");
    } finally {
      setSaving(false);
    }
  };

  const deleteSubject = async (id: string) => {
    if (!window.confirm("Delete this subject?")) return;
    try {
      const res = await fetch(`/api/admin/subjects/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as ApiErrorResponse | null;
        throw new Error(err?.error ?? "Failed to delete subject");
      }
      toast.success("Subject deleted");
      await loadUnits();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    }
  };

  const openCreateChapter = () => {
    setEditingChapter(null);
    setChapterForm({
      subjectId: allSubjects[0]?.id ?? "",
      nameBn: "",
      nameEn: "",
    });
    setChapterOpen(true);
  };

  const openEditChapter = (c: ChapterDto) => {
    setEditingChapter(c);
    setChapterForm({
      subjectId: c.subjectId,
      nameBn: c.nameBn,
      nameEn: c.nameEn,
    });
    setChapterOpen(true);
  };

  const saveChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editingChapter
        ? `/api/admin/chapters/${editingChapter.id}`
        : "/api/admin/chapters";
      const res = await fetch(url, {
        method: editingChapter ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(chapterForm),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as ApiErrorResponse | null;
        throw new Error(err?.error ?? "Could not save chapter");
      }
      toast.success(editingChapter ? "Chapter updated" : "Chapter created");
      setChapterOpen(false);
      await loadUnits();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save chapter");
    } finally {
      setSaving(false);
    }
  };

  const deleteChapter = async (id: string) => {
    if (!window.confirm("Delete this chapter?")) return;
    try {
      const res = await fetch(`/api/admin/chapters/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as ApiErrorResponse | null;
        throw new Error(err?.error ?? "Failed to delete chapter");
      }
      toast.success("Chapter deleted");
      await loadUnits();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    }
  };

  const user = session?.user as
    | { name?: string | null; email?: string | null; role?: "STUDENT" | "ADMIN"; stream?: string | null }
    | undefined;

  return (
    <DashboardShell role="ADMIN" user={user ?? null}>
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-brand-ink">
            Units, Subjects & Chapters
          </h1>
          <p className="mt-0.5 text-sm text-brand-muted">
            Organize admission university units and syllabus taxonomy.
          </p>
        </div>

        {loading ? (
          <Skeleton className="h-72 rounded-xl bg-white" />
        ) : (
          <Tabs defaultValue="units" className="space-y-4">
            <TabsList className="bg-white border border-border">
              <TabsTrigger
                value="units"
                className="data-[state=active]:bg-brand data-[state=active]:text-white"
              >
                Units ({units.length})
              </TabsTrigger>
              <TabsTrigger
                value="subjects"
                className="data-[state=active]:bg-brand data-[state=active]:text-white"
              >
                Subjects ({allSubjects.length})
              </TabsTrigger>
              <TabsTrigger
                value="chapters"
                className="data-[state=active]:bg-brand data-[state=active]:text-white"
              >
                Chapters ({allChapters.length})
              </TabsTrigger>
            </TabsList>

            {/* UNITS TAB */}
            <TabsContent value="units">
              <Card className="border-border bg-white shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-4">
                  <CardTitle className="text-base font-semibold">Admission Units</CardTitle>
                  <Button
                    size="sm"
                    onClick={openCreateUnit}
                    className="bg-brand text-white hover:bg-brand-hover"
                  >
                    <Plus className="h-4 w-4" />
                    Add Unit
                  </Button>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-exam-surface">
                          <TableHead>Unit (EN / BN)</TableHead>
                          <TableHead>Slug</TableHead>
                          <TableHead>Group</TableHead>
                          <TableHead>Stream</TableHead>
                          <TableHead className="text-right">Subjects / Exams</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {units.map((u) => (
                          <TableRow key={u.id}>
                            <TableCell>
                              <p className="font-medium text-brand-ink">{u.nameEn}</p>
                              <p className="text-xs text-brand-muted">{u.nameBn}</p>
                            </TableCell>
                            <TableCell className="font-mono text-xs text-brand-muted">
                              {u.slug}
                            </TableCell>
                            <TableCell>
                              <Badge className="bg-brand-tint text-brand hover:bg-brand-tint">
                                {u.universityGroup}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className="text-xs">
                                {u.stream}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right text-xs text-brand-muted tabular-nums">
                              {u.subjects?.length ?? 0} sub · {u.examCount ?? 0} exams
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="inline-flex gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => openEditUnit(u)}
                                >
                                  <Pencil className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="text-exam-wrong hover:bg-red-50 hover:text-exam-wrong"
                                  onClick={() => void deleteUnit(u.id)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* SUBJECTS TAB */}
            <TabsContent value="subjects">
              <Card className="border-border bg-white shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-4">
                  <CardTitle className="text-base font-semibold">Subjects</CardTitle>
                  <Button
                    size="sm"
                    disabled={units.length === 0}
                    onClick={openCreateSubject}
                    className="bg-brand text-white hover:bg-brand-hover"
                  >
                    <Plus className="h-4 w-4" />
                    Add Subject
                  </Button>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-exam-surface">
                          <TableHead>Subject (EN / BN)</TableHead>
                          <TableHead>Unit</TableHead>
                          <TableHead className="text-right">Order</TableHead>
                          <TableHead className="text-right">Questions</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {allSubjects.map((s) => (
                          <TableRow key={s.id}>
                            <TableCell>
                              <p className="font-medium text-brand-ink">{s.nameEn}</p>
                              <p className="text-xs text-brand-muted">{s.nameBn}</p>
                            </TableCell>
                            <TableCell className="text-sm text-brand-muted">
                              {s.unitNameEn}
                            </TableCell>
                            <TableCell className="text-right font-latin text-xs tabular-nums">
                              {s.orderIndex}
                            </TableCell>
                            <TableCell className="text-right font-latin text-xs tabular-nums">
                              {s.questionCount ?? 0}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="inline-flex gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => openEditSubject(s)}
                                >
                                  <Pencil className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="text-exam-wrong hover:bg-red-50 hover:text-exam-wrong"
                                  onClick={() => void deleteSubject(s.id)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* CHAPTERS TAB */}
            <TabsContent value="chapters">
              <Card className="border-border bg-white shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-4">
                  <CardTitle className="text-base font-semibold">Chapters</CardTitle>
                  <Button
                    size="sm"
                    disabled={allSubjects.length === 0}
                    onClick={openCreateChapter}
                    className="bg-brand text-white hover:bg-brand-hover"
                  >
                    <Plus className="h-4 w-4" />
                    Add Chapter
                  </Button>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-exam-surface">
                          <TableHead>Chapter (EN / BN)</TableHead>
                          <TableHead>Subject</TableHead>
                          <TableHead>Unit</TableHead>
                          <TableHead className="text-right">Questions</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {allChapters.map((c) => (
                          <TableRow key={c.id}>
                            <TableCell>
                              <p className="font-medium text-brand-ink">{c.nameEn}</p>
                              <p className="text-xs text-brand-muted">{c.nameBn}</p>
                            </TableCell>
                            <TableCell className="text-sm text-brand-muted">
                              {c.subjectNameEn}
                            </TableCell>
                            <TableCell className="text-xs text-brand-muted">
                              {c.unitNameEn}
                            </TableCell>
                            <TableCell className="text-right font-latin text-xs tabular-nums">
                              {c.questionCount ?? 0}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="inline-flex gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => openEditChapter(c)}
                                >
                                  <Pencil className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="text-exam-wrong hover:bg-red-50 hover:text-exam-wrong"
                                  onClick={() => void deleteChapter(c.id)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        )}
      </div>

      {/* Unit Dialog */}
      <Dialog open={unitOpen} onOpenChange={setUnitOpen}>
        <DialogContent className="bg-white">
          <DialogHeader>
            <DialogTitle>{editingUnit ? "Edit Unit" : "Create Unit"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={saveUnit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Slug (lowercase-hyphen)</Label>
                <Input
                  required
                  value={unitForm.slug}
                  onChange={(e) => setUnitForm((f) => ({ ...f, slug: e.target.value }))}
                  placeholder="gst-c-unit"
                />
              </div>
              <div className="space-y-1.5">
                <Label>University Group</Label>
                <Input
                  required
                  value={unitForm.universityGroup}
                  onChange={(e) =>
                    setUnitForm((f) => ({ ...f, universityGroup: e.target.value.toUpperCase() }))
                  }
                  placeholder="GST"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Name (English)</Label>
              <Input
                required
                value={unitForm.nameEn}
                onChange={(e) => setUnitForm((f) => ({ ...f, nameEn: e.target.value }))}
                placeholder="GST C Unit"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Name (Bangla)</Label>
              <Input
                required
                value={unitForm.nameBn}
                onChange={(e) => setUnitForm((f) => ({ ...f, nameBn: e.target.value }))}
                placeholder="গুচ্ছ গ ইউনিট"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Stream</Label>
              <Select
                value={unitForm.stream}
                onValueChange={(v) => setUnitForm((f) => ({ ...f, stream: v as Stream }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="SCIENCE">SCIENCE</SelectItem>
                  <SelectItem value="COMMERCE">COMMERCE</SelectItem>
                  <SelectItem value="ARTS">ARTS</SelectItem>
                  <SelectItem value="ALL">ALL</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setUnitOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="bg-brand text-white hover:bg-brand-hover"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Subject Dialog */}
      <Dialog open={subjectOpen} onOpenChange={setSubjectOpen}>
        <DialogContent className="bg-white">
          <DialogHeader>
            <DialogTitle>{editingSubject ? "Edit Subject" : "Create Subject"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={saveSubject} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Unit</Label>
              <Select
                value={subjectForm.unitId}
                onValueChange={(v) => setSubjectForm((f) => ({ ...f, unitId: v }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {units.map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      {u.nameEn}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Name (English)</Label>
              <Input
                required
                value={subjectForm.nameEn}
                onChange={(e) => setSubjectForm((f) => ({ ...f, nameEn: e.target.value }))}
                placeholder="Accounting"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Name (Bangla)</Label>
              <Input
                required
                value={subjectForm.nameBn}
                onChange={(e) => setSubjectForm((f) => ({ ...f, nameBn: e.target.value }))}
                placeholder="হিসাববিজ্ঞান"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Order Index</Label>
              <Input
                type="number"
                value={subjectForm.orderIndex}
                onChange={(e) => setSubjectForm((f) => ({ ...f, orderIndex: e.target.value }))}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setSubjectOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="bg-brand text-white hover:bg-brand-hover"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Chapter Dialog */}
      <Dialog open={chapterOpen} onOpenChange={setChapterOpen}>
        <DialogContent className="bg-white">
          <DialogHeader>
            <DialogTitle>{editingChapter ? "Edit Chapter" : "Create Chapter"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={saveChapter} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Subject</Label>
              <Select
                value={chapterForm.subjectId}
                onValueChange={(v) => setChapterForm((f) => ({ ...f, subjectId: v }))}
              >
                <SelectTrigger>
                  <SelectValue />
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
              <Label>Name (English)</Label>
              <Input
                required
                value={chapterForm.nameEn}
                onChange={(e) => setChapterForm((f) => ({ ...f, nameEn: e.target.value }))}
                placeholder="Accounting Equation"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Name (Bangla)</Label>
              <Input
                required
                value={chapterForm.nameBn}
                onChange={(e) => setChapterForm((f) => ({ ...f, nameBn: e.target.value }))}
                placeholder="হিসাব সমীকরণ"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setChapterOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="bg-brand text-white hover:bg-brand-hover"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </DashboardShell>
  );
}
