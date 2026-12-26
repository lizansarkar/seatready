"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import type {
  ActiveAttemptQuestionDto,
  AnswerPatchItem,
  ApiErrorResponse,
  OptionKey,
  SaveAnswersResponse,
  StartExamResponse,
  SubmitAttemptResponse,
} from "@/types/seatready";

export type SyncStatus = "saved" | "syncing" | "offline" | "error";
export type ExamViewMode = "single" | "list";
export type ExamErrorCode = "UNAUTHORIZED" | "SUBSCRIPTION_REQUIRED" | "NOT_FOUND" | "UNKNOWN";

export interface LocalAnswerState {
  selectedOption: OptionKey | null;
  isFlagged: boolean;
  updatedAt: number;
}

interface StoredAttemptPayload {
  answers: Record<string, LocalAnswerState>;
  dirtyIds: string[];
  updatedAt: number;
}

function storageKey(attemptId: string): string {
  return `seatready_attempt_${attemptId}`;
}

function readLocalAttempt(attemptId: string): StoredAttemptPayload | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(storageKey(attemptId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredAttemptPayload;
    if (!parsed || typeof parsed !== "object" || !parsed.answers) return null;
    return {
      answers: parsed.answers,
      dirtyIds: Array.isArray(parsed.dirtyIds) ? parsed.dirtyIds : [],
      updatedAt: typeof parsed.updatedAt === "number" ? parsed.updatedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

function writeLocalAttempt(
  attemptId: string,
  answers: Record<string, LocalAnswerState>,
  dirtyIds: string[]
) {
  if (typeof window === "undefined") return;
  try {
    const payload: StoredAttemptPayload = {
      answers,
      dirtyIds,
      updatedAt: Date.now(),
    };
    window.localStorage.setItem(storageKey(attemptId), JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors gracefully on low-end devices
  }
}

function clearLocalAttempt(attemptId: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(storageKey(attemptId));
  } catch {
    // Ignore
  }
}

export function useExamSession(examId: string) {
  const router = useRouter();

  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [errorCode, setErrorCode] = React.useState<ExamErrorCode | null>(null);

  const [attemptId, setAttemptId] = React.useState<string | null>(null);
  const [exam, setExam] = React.useState<StartExamResponse["exam"] | null>(null);
  const [questions, setQuestions] = React.useState<ActiveAttemptQuestionDto[]>([]);
  const [answers, setAnswers] = React.useState<Record<string, LocalAnswerState>>({});
  const [resumed, setResumed] = React.useState(false);

  const [remainingSeconds, setRemainingSeconds] = React.useState<number>(0);
  const [isPaused, setIsPaused] = React.useState(false);
  const [isPauseBusy, setIsPauseBusy] = React.useState(false);
  const [syncStatus, setSyncStatus] = React.useState<SyncStatus>("saved");
  const [lastSavedAt, setLastSavedAt] = React.useState<Date | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const [currentIndex, setCurrentIndex] = React.useState(0);
  const [viewMode, setViewMode] = React.useState<ExamViewMode>("single");

  // Authoritative refs for timers and batched sync without stale closures
  const startRequestRef = React.useRef<{
    examId: string;
    promise: Promise<{ status: number; body: unknown }>;
  } | null>(null);
  const attemptIdRef = React.useRef<string | null>(null);
  const answersRef = React.useRef<Record<string, LocalAnswerState>>({});
  const dirtyRef = React.useRef<Set<string>>(new Set());
  const isFlushingRef = React.useRef(false);
  const isSubmittingRef = React.useRef(false);
  const isPausedRef = React.useRef(false);
  const autoSubmitTriggeredRef = React.useRef(false);
  const clockOffsetMsRef = React.useRef(0);
  const expiresAtMsRef = React.useRef<number | null>(null);

  const flushDirtyAnswers = React.useCallback(async (opts?: { keepalive?: boolean }) => {
    const id = attemptIdRef.current;
    if (!id || isSubmittingRef.current || isPausedRef.current) return;
    if (dirtyRef.current.size === 0) return;

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setSyncStatus("offline");
      return;
    }

    if (isFlushingRef.current && !opts?.keepalive) return;

    const idsToSend = Array.from(dirtyRef.current);
    const batch: AnswerPatchItem[] = idsToSend.map((qId) => {
      const current = answersRef.current[qId];
      return {
        questionId: qId,
        selectedOption: current?.selectedOption ?? null,
        isFlagged: current?.isFlagged ?? false,
      };
    });

    const sentTimestamps: Record<string, number> = {};
    for (const qId of idsToSend) {
      sentTimestamps[qId] = answersRef.current[qId]?.updatedAt ?? 0;
    }

    isFlushingRef.current = true;
    setSyncStatus("syncing");

    try {
      const res = await fetch(`/api/attempts/${id}/answers`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: batch }),
        keepalive: Boolean(opts?.keepalive),
      });

      if (!res.ok) {
        if (res.status === 409) {
          // Server says attempt already submitted or expired
          setSyncStatus("saved");
          return;
        }
        throw new Error(`Sync failed (${res.status})`);
      }

      const data = (await res.json()) as SaveAnswersResponse;
      if (data.serverNow) {
        clockOffsetMsRef.current = new Date(data.serverNow).getTime() - Date.now();
      }
      if (data.expiresAt) {
        expiresAtMsRef.current = new Date(data.expiresAt).getTime();
      }

      // Only remove IDs that weren't modified again while in flight
      for (const qId of idsToSend) {
        const latestUpdatedAt = answersRef.current[qId]?.updatedAt ?? 0;
        if (latestUpdatedAt <= (sentTimestamps[qId] ?? 0)) {
          dirtyRef.current.delete(qId);
        }
      }

      writeLocalAttempt(id, answersRef.current, Array.from(dirtyRef.current));
      setLastSavedAt(new Date());
      setSyncStatus(dirtyRef.current.size === 0 ? "saved" : "syncing");
    } catch {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        setSyncStatus("offline");
      } else {
        setSyncStatus("error");
      }
    } finally {
      isFlushingRef.current = false;
    }
  }, []);

  const submitExam = React.useCallback(
    async (mode: "MANUAL" | "AUTO" = "MANUAL") => {
      const id = attemptIdRef.current;
      if (!id || isSubmittingRef.current) return;

      isSubmittingRef.current = true;
      setIsSubmitting(true);

      try {
        // Attempt final flush of any dirty answers before submitting
        if (dirtyRef.current.size > 0) {
          try {
            const batch: AnswerPatchItem[] = Array.from(dirtyRef.current).map((qId) => {
              const current = answersRef.current[qId];
              return {
                questionId: qId,
                selectedOption: current?.selectedOption ?? null,
                isFlagged: current?.isFlagged ?? false,
              };
            });
            await fetch(`/api/attempts/${id}/answers`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ answers: batch }),
            });
          } catch {
            // Proceed to submit even if flush had a transient issue
          }
        }

        const res = await fetch(`/api/attempts/${id}/submit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ autoSubmit: mode === "AUTO" }),
        });

        if (!res.ok) {
          const errData = (await res.json().catch(() => null)) as ApiErrorResponse | null;
          throw new Error(errData?.error ?? `Submit failed (${res.status})`);
        }

        const data = (await res.json()) as SubmitAttemptResponse;
        clearLocalAttempt(id);

        if (mode === "AUTO") {
          toast.info("Time is up! Your exam was submitted automatically.");
        } else {
          toast.success("Exam submitted successfully!");
        }

        router.replace(`/results/${data.attemptId || id}`);
      } catch (err) {
        isSubmittingRef.current = false;
        setIsSubmitting(false);
        const msg =
          err instanceof Error ? err.message : "Failed to submit exam. Please try again.";
        toast.error(msg);
      }
    },
    [router]
  );

  // Start or resume attempt on mount (React 19 Strict-Mode safe: reuses in-flight promise, never deadlocks!)
  React.useEffect(() => {
    if (!examId) return;

    let cancelled = false;

    if (!startRequestRef.current || startRequestRef.current.examId !== examId) {
      const promise = fetch(`/api/exams/${examId}/start`, {
        method: "POST",
        cache: "no-store",
      }).then(async (res) => {
        const body = await res.json().catch(() => null);
        return { status: res.status, body };
      });
      startRequestRef.current = { examId, promise };
    }

    const activePromise = startRequestRef.current.promise;

    async function startExam() {
      setLoading(true);
      setError(null);
      setErrorCode(null);

      try {
        const { status, body: rawBody } = await activePromise;

        if (cancelled) return;

        if (status === 401) {
          startRequestRef.current = null;
          setErrorCode("UNAUTHORIZED");
          setError("Please sign in to start this exam.");
          setLoading(false);
          return;
        }

        if (status === 403) {
          startRequestRef.current = null;
          const body = rawBody as ApiErrorResponse | null;
          if (body?.code === "SUBSCRIPTION_REQUIRED") {
            setErrorCode("SUBSCRIPTION_REQUIRED");
            setError(body.error || "An active subscription is required for this exam.");
          } else {
            setErrorCode("UNKNOWN");
            setError(body?.error || "Access denied for this exam.");
          }
          setLoading(false);
          return;
        }

        if (status === 404) {
          startRequestRef.current = null;
          setErrorCode("NOT_FOUND");
          setError("Exam not found or not published.");
          setLoading(false);
          return;
        }

        if (status < 200 || status >= 300 || !rawBody) {
          startRequestRef.current = null;
          const body = rawBody as ApiErrorResponse | null;
          setErrorCode("UNKNOWN");
          setError(body?.error || "Unable to start exam right now.");
          setLoading(false);
          return;
        }

        const data = rawBody as StartExamResponse;

        if (data.status === "SUBMITTED" || data.status === "AUTO_SUBMITTED") {
          router.replace(`/results/${data.attemptId}`);
          return;
        }

        // Compute server clock offset
        const serverNowMs = new Date(data.serverNow).getTime();
        const expiresAtMs = new Date(data.expiresAt).getTime();
        clockOffsetMsRef.current = serverNowMs - Date.now();
        expiresAtMsRef.current = expiresAtMs;

        // Hydrate saved answers from server
        const mergedAnswers: Record<string, LocalAnswerState> = {};
        for (const item of data.savedAnswers ?? []) {
          mergedAnswers[item.questionId] = {
            selectedOption: item.selectedOption,
            isFlagged: Boolean(item.isFlagged),
            updatedAt: new Date(item.updatedAt).getTime() || 0,
          };
        }

        // Merge unsynced local backup (offline resilience)
        const local = readLocalAttempt(data.attemptId);
        const restoredDirty = new Set<string>();
        if (local) {
          for (const qId of local.dirtyIds) {
            const localAns = local.answers[qId];
            if (!localAns) continue;
            const serverAns = mergedAnswers[qId];
            if (!serverAns || localAns.updatedAt >= serverAns.updatedAt) {
              mergedAnswers[qId] = localAns;
              restoredDirty.add(qId);
            }
          }
        }

        attemptIdRef.current = data.attemptId;
        answersRef.current = mergedAnswers;
        dirtyRef.current = restoredDirty;

        setAttemptId(data.attemptId);
        setExam(data.exam);
        setQuestions(data.questions ?? []);
        setAnswers({ ...mergedAnswers });
        setResumed(Boolean(data.resumed));

        const serverPausedAtMs = data.pausedAt ? new Date(data.pausedAt).getTime() : null;
        const initiallyPaused = serverPausedAtMs !== null;
        isPausedRef.current = initiallyPaused;
        setIsPaused(initiallyPaused);

        const initialRemaining = Math.max(
          0,
          Math.ceil(
            (expiresAtMs -
              (initiallyPaused && serverPausedAtMs
                ? serverPausedAtMs
                : Date.now() + clockOffsetMsRef.current)) /
              1000
          )
        );
        setRemainingSeconds(initialRemaining);
        setSyncStatus(
          typeof navigator !== "undefined" && !navigator.onLine
            ? "offline"
            : restoredDirty.size > 0
            ? "syncing"
            : "saved"
        );
        setLastSavedAt(new Date());
        setLoading(false);

        if (restoredDirty.size > 0) {
          void flushDirtyAnswers();
        }
      } catch {
        startRequestRef.current = null;
        if (!cancelled) {
          setErrorCode("UNKNOWN");
          setError("Network error while starting exam. Please retry.");
          setLoading(false);
        }
      }
    }

    void startExam();

    return () => {
      cancelled = true;
    };
  }, [examId, router, flushDirtyAnswers]);

  // Server-synced countdown timer (freezes cleanly while paused!)
  React.useEffect(() => {
    if (!attemptId || loading || isSubmitting || isPaused) return;

    const tick = () => {
      if (isPausedRef.current) return;
      const expiresAtMs = expiresAtMsRef.current;
      if (!expiresAtMs) return;
      const syncedNow = Date.now() + clockOffsetMsRef.current;
      const secondsLeft = Math.max(0, Math.ceil((expiresAtMs - syncedNow) / 1000));
      setRemainingSeconds(secondsLeft);

      if (secondsLeft <= 0 && !autoSubmitTriggeredRef.current && !isSubmittingRef.current) {
        autoSubmitTriggeredRef.current = true;
        void submitExam("AUTO");
      }
    };

    tick();
    const timer = window.setInterval(tick, 500);
    return () => window.clearInterval(timer);
  }, [attemptId, loading, isSubmitting, isPaused, submitExam]);

  // 4-second periodic batch sync + online / visibilitychange / beforeunload hooks
  React.useEffect(() => {
    if (!attemptId || loading) return;

    const syncInterval = window.setInterval(() => {
      if (dirtyRef.current.size > 0) {
        void flushDirtyAnswers();
      }
    }, 4000);

    const handleOnline = () => {
      if (dirtyRef.current.size > 0) {
        void flushDirtyAnswers();
      } else {
        setSyncStatus("saved");
      }
    };

    const handleOffline = () => {
      setSyncStatus("offline");
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden" && dirtyRef.current.size > 0) {
        void flushDirtyAnswers({ keepalive: true });
      }
    };

    const handleBeforeUnload = () => {
      if (dirtyRef.current.size > 0) {
        void flushDirtyAnswers({ keepalive: true });
      }
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.clearInterval(syncInterval);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [attemptId, loading, flushDirtyAnswers]);

  const mutateAnswer = React.useCallback(
    (questionId: string, updater: (prev: LocalAnswerState) => LocalAnswerState) => {
      const id = attemptIdRef.current;
      if (!id || isSubmittingRef.current) return;

      const prev = answersRef.current[questionId] ?? {
        selectedOption: null,
        isFlagged: false,
        updatedAt: 0,
      };
      const next = { ...updater(prev), updatedAt: Date.now() };
      const updatedMap = { ...answersRef.current, [questionId]: next };
      answersRef.current = updatedMap;
      dirtyRef.current.add(questionId);

      // Instant localStorage persistence
      writeLocalAttempt(id, updatedMap, Array.from(dirtyRef.current));
      setAnswers(updatedMap);

      if (typeof navigator !== "undefined" && !navigator.onLine) {
        setSyncStatus("offline");
      } else {
        setSyncStatus("syncing");
      }
    },
    []
  );

  const selectOption = React.useCallback(
    (questionId: string, option: OptionKey) => {
      mutateAnswer(questionId, (prev) => ({
        ...prev,
        selectedOption: option,
      }));
    },
    [mutateAnswer]
  );

  const clearOption = React.useCallback(
    (questionId: string) => {
      mutateAnswer(questionId, (prev) => ({
        ...prev,
        selectedOption: null,
      }));
    },
    [mutateAnswer]
  );

  const toggleFlag = React.useCallback(
    (questionId: string) => {
      mutateAnswer(questionId, (prev) => ({
        ...prev,
        isFlagged: !prev.isFlagged,
      }));
    },
    [mutateAnswer]
  );

  const counts = React.useMemo(() => {
    let answered = 0;
    let flagged = 0;
    for (const q of questions) {
      const state = answers[q.id];
      if (state?.selectedOption) answered += 1;
      if (state?.isFlagged) flagged += 1;
    }
    const total = questions.length;
    const skipped = Math.max(0, total - answered);
    return { answered, flagged, skipped, total };
  }, [questions, answers]);

  const retrySync = React.useCallback(() => {
    void flushDirtyAnswers();
  }, [flushDirtyAnswers]);

  const togglePause = React.useCallback(async () => {
    const id = attemptIdRef.current;
    if (!id || isSubmittingRef.current || isPauseBusy) return;

    const targetAction: "pause" | "resume" = isPausedRef.current ? "resume" : "pause";
    setIsPauseBusy(true);

    if (targetAction === "pause") {
      // Save any pending clicks first, while immediately freezing UI timer (0ms lag!)
      if (dirtyRef.current.size > 0) {
        await flushDirtyAnswers();
      }
      isPausedRef.current = true;
      setIsPaused(true);

      try {
        const res = await fetch(`/api/attempts/${id}/pause`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "pause" }),
        });
        if (!res.ok) {
          throw new Error("Could not pause exam");
        }
        const data = (await res.json()) as {
          expiresAt: string;
          serverNow: string;
        };
        clockOffsetMsRef.current = new Date(data.serverNow).getTime() - Date.now();
        expiresAtMsRef.current = new Date(data.expiresAt).getTime();
      } catch {
        isPausedRef.current = false;
        setIsPaused(false);
        toast.error("Could not pause timer right now. Please try again.");
      } finally {
        setIsPauseBusy(false);
      }
      return;
    }

    // Resume: ask server for extended expiresAt so exact paused time is restored
    try {
      const res = await fetch(`/api/attempts/${id}/pause`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "resume" }),
      });
      if (!res.ok) {
        throw new Error("Could not resume exam");
      }
      const data = (await res.json()) as {
        expiresAt: string;
        serverNow: string;
      };
      const serverNowMs = new Date(data.serverNow).getTime();
      const newExpiresMs = new Date(data.expiresAt).getTime();
      clockOffsetMsRef.current = serverNowMs - Date.now();
      expiresAtMsRef.current = newExpiresMs;
      setRemainingSeconds(Math.max(0, Math.ceil((newExpiresMs - serverNowMs) / 1000)));
      isPausedRef.current = false;
      setIsPaused(false);
    } catch {
      toast.error("Could not resume exam. Check your connection and try again.");
    } finally {
      setIsPauseBusy(false);
    }
  }, [flushDirtyAnswers, isPauseBusy]);

  return {
    loading,
    error,
    errorCode,
    attemptId,
    exam,
    questions,
    answers,
    resumed,
    remainingSeconds,
    isPaused,
    isPauseBusy,
    syncStatus,
    lastSavedAt,
    isSubmitting,
    currentIndex,
    setCurrentIndex,
    viewMode,
    setViewMode,
    counts,
    selectOption,
    clearOption,
    toggleFlag,
    submitExam,
    retrySync,
    togglePause,
  };
}
