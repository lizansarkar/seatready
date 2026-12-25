"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  Upload,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  ApiErrorResponse,
  BulkQuestionInput,
  BulkQuestionUploadResponse,
  ChapterDto,
  Difficulty,
  OptionKey,
  SubjectDto,
  UnitDto,
} from "@/types/seatready";

interface ParsedRow {
  rowNumber: number;
  raw: Record<string, unknown>;
  normalized: BulkQuestionInput | null;
  errors: string[];
}

interface BulkQuestionUploadProps {
  units: UnitDto[];
  onUploaded?: (insertedCount: number) => void;
}

const VALID_OPTIONS = new Set<OptionKey>(["A", "B", "C", "D"]);
const VALID_DIFFICULTIES = new Set<Difficulty>(["EASY", "MEDIUM", "HARD"]);

const SAMPLE_JSON = [
  {
    questionTextBn: "বাংলাদেশের প্রথম বিশ্ববিদ্যালয় কোনটি?",
    questionTextEn: "Which is the first university in Bangladesh?",
    optionABn: "রাজশাহী বিশ্ববিদ্যালয়",
    optionAEn: "Rajshahi University",
    optionBBn: "ঢাকা বিশ্ববিদ্যালয়",
    optionBEn: "University of Dhaka",
    optionCBn: "চট্টগ্রাম বিশ্ববিদ্যালয়",
    optionCEn: "University of Chittagong",
    optionDBn: "জাহাঙ্গীরনগর বিশ্ববিদ্যালয়",
    optionDEn: "Jahangirnagar University",
    correctOption: "B",
    explanationBn: "ঢাকা বিশ্ববিদ্যালয় ১৯২১ সালের ১ জুলাই প্রতিষ্ঠিত হয়।",
    explanationEn: "The University of Dhaka was established on July 1, 1921.",
    examTrapBn: "কলকাতা বিশ্ববিদ্যালয় অবিভক্ত বাংলার হলেও বাংলাদেশের প্রথম নয়।",
    examTrapEn: "Do not confuse with Calcutta University.",
    sourceYear: "GST B 2024-25",
    difficulty: "EASY",
  },
  {
    questionTextBn: "হিসাব সমীকরণ অনুযায়ী সম্পদ = দায় + _____।",
    questionTextEn: "According to the accounting equation, Assets = Liabilities + _____.",
    optionABn: "আয়",
    optionAEn: "Revenue",
    optionBBn: "মালিকানা স্বত্ব",
    optionBEn: "Owner's Equity",
    optionCBn: "ব্যয়",
    optionCEn: "Expense",
    optionDBn: "উত্তোলন",
    optionDEn: "Drawings",
    correctOption: "B",
    explanationBn: "মৌলিক হিসাব সমীকরণ হলো A = L + OE (Assets = Liabilities + Owner's Equity)।",
    explanationEn: "The basic accounting equation is Assets = Liabilities + Owner's Equity.",
    sourceYear: "GST C 2025-26",
    difficulty: "MEDIUM",
  },
];

/**
 * RFC-4180 compliant CSV parser handling quoted commas, escaped quotes (""),
 * CRLF/LF line endings, and multiline fields.
 */
function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      currentRow.push(currentField);
      currentField = "";
    } else if (ch === "\r" && next === "\n") {
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = "";
      i += 1;
    } else if (ch === "\n" || ch === "\r") {
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = "";
    } else {
      currentField += ch;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  const nonEmptyRows = rows.filter((r) => r.some((cell) => cell.trim().length > 0));
  if (nonEmptyRows.length < 2) return [];

  const headers = nonEmptyRows[0]!.map((h) => h.trim());
  return nonEmptyRows.slice(1).map((values) => {
    const obj: Record<string, string> = {};
    headers.forEach((header, idx) => {
      if (header) {
        obj[header] = (values[idx] ?? "").trim();
      }
    });
    return obj;
  });
}

function readString(obj: Record<string, unknown>, key: string): string {
  const val = obj[key];
  if (typeof val === "string") return val.trim();
  if (val === null || val === undefined) return "";
  return String(val).trim();
}

function readOptionalString(obj: Record<string, unknown>, key: string): string | null {
  const val = readString(obj, key);
  return val.length > 0 ? val : null;
}

function validateRow(
  raw: Record<string, unknown>,
  rowNumber: number,
  defaultSubjectId: string,
  defaultChapterId: string,
  validSubjectIds: Set<string>,
  chapterToSubjectMap: Map<string, string>
): ParsedRow {
  const errors: string[] = [];

  const subjectId = readString(raw, "subjectId") || defaultSubjectId;
  const chapterIdRaw = readOptionalString(raw, "chapterId");
  const chapterId =
    chapterIdRaw || (subjectId === defaultSubjectId && defaultChapterId ? defaultChapterId : null);

  if (!subjectId) {
    errors.push("Missing subjectId");
  } else if (!validSubjectIds.has(subjectId)) {
    errors.push(`Unknown subjectId: ${subjectId}`);
  }

  if (chapterId) {
    const ownerSub = chapterToSubjectMap.get(chapterId);
    if (!ownerSub) {
      errors.push(`Unknown chapterId: ${chapterId}`);
    } else if (ownerSub !== subjectId) {
      errors.push("chapterId does not belong to subjectId");
    }
  }

  const questionTextBn = readString(raw, "questionTextBn");
  const optionABn = readString(raw, "optionABn");
  const optionBBn = readString(raw, "optionBBn");
  const optionCBn = readString(raw, "optionCBn");
  const optionDBn = readString(raw, "optionDBn");

  if (!questionTextBn) errors.push("questionTextBn required");
  if (!optionABn) errors.push("optionABn required");
  if (!optionBBn) errors.push("optionBBn required");
  if (!optionCBn) errors.push("optionCBn required");
  if (!optionDBn) errors.push("optionDBn required");

  const correctRaw = readString(raw, "correctOption").toUpperCase() as OptionKey;
  if (!VALID_OPTIONS.has(correctRaw)) {
    errors.push("correctOption must be A, B, C, or D");
  }

  const diffRaw = (readString(raw, "difficulty") || "MEDIUM").toUpperCase() as Difficulty;
  if (!VALID_DIFFICULTIES.has(diffRaw)) {
    errors.push("difficulty must be EASY, MEDIUM, or HARD");
  }

  const normalized: BulkQuestionInput | null =
    errors.length === 0
      ? {
          subjectId,
          chapterId,
          questionTextBn,
          questionTextEn: readOptionalString(raw, "questionTextEn"),
          optionABn,
          optionAEn: readOptionalString(raw, "optionAEn"),
          optionBBn,
          optionBEn: readOptionalString(raw, "optionBEn"),
          optionCBn,
          optionCEn: readOptionalString(raw, "optionCEn"),
          optionDBn,
          optionDEn: readOptionalString(raw, "optionDEn"),
          correctOption: correctRaw,
          explanationBn: readOptionalString(raw, "explanationBn"),
          explanationEn: readOptionalString(raw, "explanationEn"),
          examTrapBn: readOptionalString(raw, "examTrapBn"),
          examTrapEn: readOptionalString(raw, "examTrapEn"),
          sourceYear: readOptionalString(raw, "sourceYear"),
          difficulty: diffRaw,
        }
      : null;

  return { rowNumber, raw, normalized, errors };
}

export function BulkQuestionUpload({ units, onUploaded }: BulkQuestionUploadProps) {
  const [rawInput, setRawInput] = React.useState("");
  const [sourceFormat, setSourceFormat] = React.useState<"json" | "csv">("json");
  const [parseError, setParseError] = React.useState<string | null>(null);
  const [defaultSubjectId, setDefaultSubjectId] = React.useState<string>("");
  const [defaultChapterId, setDefaultChapterId] = React.useState<string>("");
  const [uploading, setUploading] = React.useState(false);

  const allSubjects = React.useMemo(() => {
    const list: (SubjectDto & { unitName: string })[] = [];
    for (const u of units) {
      for (const s of u.subjects ?? []) {
        list.push({ ...s, unitName: u.nameEn });
      }
    }
    return list;
  }, [units]);

  const validSubjectIds = React.useMemo(
    () => new Set(allSubjects.map((s) => s.id)),
    [allSubjects]
  );

  const chapterToSubjectMap = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const s of allSubjects) {
      for (const c of s.chapters ?? []) {
        map.set(c.id, s.id);
      }
    }
    return map;
  }, [allSubjects]);

  const chaptersForSelectedSubject: ChapterDto[] = React.useMemo(() => {
    const sub = allSubjects.find((s) => s.id === defaultSubjectId);
    return sub?.chapters ?? [];
  }, [allSubjects, defaultSubjectId]);

  React.useEffect(() => {
    setDefaultChapterId("");
  }, [defaultSubjectId]);

  const parsedRecords = React.useMemo<{
    records: Record<string, unknown>[];
    error: string | null;
  }>(() => {
    const trimmed = rawInput.trim();
    if (!trimmed) return { records: [], error: null };

    if (sourceFormat === "csv") {
      try {
        const rows = parseCsv(trimmed);
        if (rows.length === 0) {
          return {
            records: [],
            error: "CSV must include a header row and at least one data row.",
          };
        }
        return { records: rows, error: null };
      } catch (e) {
        return {
          records: [],
          error: e instanceof Error ? e.message : "Failed to parse CSV.",
        };
      }
    }

    try {
      const json = JSON.parse(trimmed);
      if (Array.isArray(json)) {
        return {
          records: json.filter((item): item is Record<string, unknown> =>
            Boolean(item && typeof item === "object")
          ),
          error: null,
        };
      }
      if (json && typeof json === "object" && Array.isArray((json as { questions?: unknown }).questions)) {
        const qs = (json as { questions: unknown[] }).questions;
        return {
          records: qs.filter((item): item is Record<string, unknown> =>
            Boolean(item && typeof item === "object")
          ),
          error: null,
        };
      }
      return {
        records: [],
        error: 'Expected a JSON array of question objects (or { "questions": [...] }).',
      };
    } catch (e) {
      return {
        records: [],
        error: e instanceof Error ? `Invalid JSON: ${e.message}` : "Invalid JSON syntax.",
      };
    }
  }, [rawInput, sourceFormat]);

  React.useEffect(() => {
    setParseError(parsedRecords.error);
  }, [parsedRecords.error]);

  const validatedRows: ParsedRow[] = React.useMemo(() => {
    return parsedRecords.records.map((raw, idx) =>
      validateRow(
        raw,
        idx + 1,
        defaultSubjectId,
        defaultChapterId,
        validSubjectIds,
        chapterToSubjectMap
      )
    );
  }, [
    parsedRecords.records,
    defaultSubjectId,
    defaultChapterId,
    validSubjectIds,
    chapterToSubjectMap,
  ]);

  const validRows = validatedRows.filter((r) => r.normalized !== null);
  const invalidRows = validatedRows.filter((r) => r.errors.length > 0);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const isCsv = file.name.toLowerCase().endsWith(".csv");
    setSourceFormat(isCsv ? "csv" : "json");
    setRawInput(text);
    e.target.value = "";
  };

  const handleDownloadSampleJson = () => {
    const blob = new Blob([JSON.stringify(SAMPLE_JSON, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "seatready-questions-sample.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleUpload = async () => {
    if (validRows.length === 0 || invalidRows.length > 0) return;

    setUploading(true);
    try {
      const payload = {
        questions: validRows.map((r) => r.normalized!),
      };
      const res = await fetch("/api/admin/questions/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as ApiErrorResponse | null;
        throw new Error(err?.error ?? `Bulk upload failed (${res.status})`);
      }

      const data = (await res.json()) as BulkQuestionUploadResponse;
      toast.success(`Successfully uploaded ${data.insertedCount} questions!`);
      setRawInput("");
      onUploaded?.(data.insertedCount);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to upload questions.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <Card className="border-border bg-white shadow-sm">
      <CardHeader className="border-b border-border pb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg font-semibold text-brand-ink">
              <FileSpreadsheet className="h-5 w-5 text-brand" />
              Bulk Question Upload (JSON / CSV)
            </CardTitle>
            <CardDescription className="mt-0.5 text-xs sm:text-sm">
              Paste a JSON array or upload a `.json` / `.csv` file. Select default Subject/Chapter if rows omit IDs.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleDownloadSampleJson}
            className="shrink-0"
          >
            <Download className="h-4 w-4" />
            Sample JSON
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-5 pt-5">
        {/* Default Subject / Chapter Selectors */}
        <div className="grid grid-cols-1 gap-4 rounded-lg border border-border bg-exam-surface/60 p-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Default Subject (used if row omits subjectId)</Label>
            <Select value={defaultSubjectId} onValueChange={setDefaultSubjectId}>
              <SelectTrigger className="bg-white">
                <SelectValue placeholder="Choose default subject..." />
              </SelectTrigger>
              <SelectContent>
                {allSubjects.map((sub) => (
                  <SelectItem key={sub.id} value={sub.id}>
                    {sub.unitName} — {sub.nameEn}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Default Chapter (optional)</Label>
            <Select
              value={defaultChapterId || "__none__"}
              onValueChange={(v) => setDefaultChapterId(v === "__none__" ? "" : v)}
              disabled={!defaultSubjectId || chaptersForSelectedSubject.length === 0}
            >
              <SelectTrigger className="bg-white">
                <SelectValue placeholder="None (optional)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">None</SelectItem>
                {chaptersForSelectedSubject.map((ch) => (
                  <SelectItem key={ch.id} value={ch.id}>
                    {ch.nameEn}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Format Toggle + File Upload */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-lg border border-border bg-exam-surface p-0.5 text-xs font-medium">
            <button
              type="button"
              onClick={() => setSourceFormat("json")}
              className={cn(
                "rounded-md px-3 py-1.5 transition-colors",
                sourceFormat === "json"
                  ? "bg-brand text-white"
                  : "text-brand-muted hover:text-brand-ink"
              )}
            >
              JSON Format
            </button>
            <button
              type="button"
              onClick={() => setSourceFormat("csv")}
              className={cn(
                "rounded-md px-3 py-1.5 transition-colors",
                sourceFormat === "csv"
                  ? "bg-brand text-white"
                  : "text-brand-muted hover:text-brand-ink"
              )}
            >
              CSV Format
            </button>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-brand/30 bg-brand-tint px-3 py-1.5 text-xs font-semibold text-brand hover:bg-brand-tint/80">
            <Upload className="h-3.5 w-3.5" />
            Upload .json / .csv file
            <input
              type="file"
              accept=".json,.csv,application/json,text/csv"
              className="hidden"
              onChange={(e) => void handleFileChange(e)}
            />
          </label>
        </div>

        {/* Textarea Input */}
        <div className="space-y-1.5">
          <Label htmlFor="bulk-input">
            {sourceFormat === "json"
              ? "Paste JSON array of questions"
              : "Paste CSV (header: questionTextBn,questionTextEn,optionABn,optionBBn,optionCBn,optionDBn,correctOption,difficulty,sourceYear,...)"}
          </Label>
          <textarea
            id="bulk-input"
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            rows={7}
            spellCheck={false}
            placeholder={
              sourceFormat === "json"
                ? '[{"questionTextBn":"...","optionABn":"...","optionBBn":"...","optionCBn":"...","optionDBn":"...","correctOption":"B","difficulty":"MEDIUM"}]'
                : "questionTextBn,optionABn,optionBBn,optionCBn,optionDBn,correctOption,difficulty"
            }
            className="w-full rounded-lg border border-input bg-white p-3 font-mono text-xs leading-relaxed text-brand-ink focus:outline-none focus:ring-2 focus:ring-brand"
          />
        </div>

        {parseError && (
          <div className="flex items-start gap-2 rounded-lg border border-exam-wrong/25 bg-red-50 px-3.5 py-2.5 text-xs text-exam-wrong">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{parseError}</span>
          </div>
        )}

        {/* Validation Summary & Preview Table */}
        {validatedRows.length > 0 && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Badge className="bg-green-50 text-exam-correct hover:bg-green-50">
                  <CheckCircle2 className="mr-1 h-3 w-3" />
                  {validRows.length} valid
                </Badge>
                {invalidRows.length > 0 && (
                  <Badge className="bg-red-50 text-exam-wrong hover:bg-red-50">
                    <AlertCircle className="mr-1 h-3 w-3" />
                    {invalidRows.length} invalid
                  </Badge>
                )}
                <span className="text-brand-muted">
                  Total parsed: {validatedRows.length}
                </span>
              </div>

              <Button
                type="button"
                disabled={uploading || validRows.length === 0 || invalidRows.length > 0}
                onClick={() => void handleUpload()}
                className="bg-brand text-white hover:bg-brand-hover"
              >
                {uploading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Importing...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4" />
                    Import {validRows.length} Questions
                  </>
                )}
              </Button>
            </div>

            <div className="max-h-96 overflow-auto rounded-lg border border-border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-exam-surface">
                    <TableHead className="w-12">#</TableHead>
                    <TableHead className="min-w-[220px]">Question (BN / EN)</TableHead>
                    <TableHead>Options</TableHead>
                    <TableHead className="w-16 text-center">Ans</TableHead>
                    <TableHead className="w-24">Difficulty</TableHead>
                    <TableHead className="min-w-[160px]">Status / Errors</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {validatedRows.map((row) => {
                    const bn = readString(row.raw, "questionTextBn");
                    const en = readString(row.raw, "questionTextEn");
                    const opts = ["A", "B", "C", "D"]
                      .map((k) => `${k}: ${readString(row.raw, `option${k}Bn`) || "—"}`)
                      .join(" · ");
                    return (
                      <TableRow
                        key={row.rowNumber}
                        className={cn(row.errors.length > 0 && "bg-red-50/40")}
                      >
                        <TableCell className="font-latin text-xs tabular-nums">
                          {row.rowNumber}
                        </TableCell>
                        <TableCell>
                          <p className="line-clamp-2 text-xs font-medium text-brand-ink">
                            {bn || "—"}
                          </p>
                          {en && (
                            <p className="mt-0.5 line-clamp-1 text-[11px] text-brand-muted">
                              {en}
                            </p>
                          )}
                        </TableCell>
                        <TableCell>
                          <p className="line-clamp-2 text-[11px] text-brand-muted">{opts}</p>
                        </TableCell>
                        <TableCell className="text-center font-latin text-xs font-bold text-brand">
                          {readString(row.raw, "correctOption").toUpperCase() || "—"}
                        </TableCell>
                        <TableCell className="text-xs">
                          {readString(row.raw, "difficulty").toUpperCase() || "MEDIUM"}
                        </TableCell>
                        <TableCell>
                          {row.errors.length === 0 ? (
                            <Badge className="bg-green-50 text-[10px] text-exam-correct hover:bg-green-50">
                              Ready
                            </Badge>
                          ) : (
                            <p className="text-[11px] font-medium text-exam-wrong">
                              {row.errors.join("; ")}
                            </p>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
