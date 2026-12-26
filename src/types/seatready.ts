/**
 * Shared read-only TypeScript contract for SeatReady.
 * Used across Agent 1 (Design System), Agent 2 (Backend/API), and Agent 3 (Exam Engine/UI).
 */

export type Role = "STUDENT" | "ADMIN";
export type Stream = "SCIENCE" | "COMMERCE" | "ARTS" | "ALL";
export type StudentStream = Exclude<Stream, "ALL">;
export type Language = "BN" | "EN";
export type Difficulty = "EASY" | "MEDIUM" | "HARD";
export type OptionKey = "A" | "B" | "C" | "D";
export type ExamStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";
export type AttemptStatus = "IN_PROGRESS" | "SUBMITTED" | "AUTO_SUBMITTED";
export type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "CANCELLED" | "REFUNDED";
export type SubscriptionStatus = "ACTIVE" | "EXPIRED" | "CANCELLED";

// ============================================================================
// Localization Helpers
// ============================================================================

export function pickLocalized(
  lang: Language,
  bn: string | null | undefined,
  en: string | null | undefined
): string {
  if (lang === "EN") {
    return (en && en.trim().length > 0 ? en : bn) ?? "";
  }
  return (bn && bn.trim().length > 0 ? bn : en) ?? "";
}

export function formatBengaliNumber(value: number | string, lang: Language): string {
  const str = String(value);
  if (lang !== "BN") return str;
  const map: Record<string, string> = {
    "0": "০",
    "1": "১",
    "2": "২",
    "3": "৩",
    "4": "৪",
    "5": "৫",
    "6": "৬",
    "7": "৭",
    "8": "৮",
    "9": "৯",
  };
  return str.replace(/[0-9]/g, (d) => map[d] ?? d);
}

// ============================================================================
// Generic API Error & Pagination
// ============================================================================

export interface ApiErrorResponse {
  error: string;
  code?: string;
  details?: Record<string, string[] | undefined>;
}

// ============================================================================
// Auth & User DTOs
// ============================================================================

export interface UserProfileDto {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  stream: Stream;
  preferredLanguage: Language;
  hasActiveSubscription?: boolean;
  createdAt: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  phone?: string;
  password: string;
  stream: StudentStream;
  preferredLanguage: Language;
}

export interface RegisterResponse {
  user: UserProfileDto;
}

// ============================================================================
// Catalog DTOs (Units, Subjects, Chapters, Exams)
// ============================================================================

export interface ChapterDto {
  id: string;
  subjectId: string;
  nameBn: string;
  nameEn: string;
  questionCount?: number;
}

export interface SubjectDto {
  id: string;
  unitId: string;
  nameBn: string;
  nameEn: string;
  orderIndex: number;
  chapters?: ChapterDto[];
  questionCount?: number;
}

export interface UnitDto {
  id: string;
  slug: string;
  nameBn: string;
  nameEn: string;
  universityGroup: string;
  stream: Stream;
  subjects?: SubjectDto[];
  examCount?: number;
}

export interface ExamSummaryDto {
  id: string;
  unitId: string;
  titleBn: string;
  titleEn: string;
  totalQuestions: number;
  questionCount: number;
  durationMinutes: number;
  negativeMark: number;
  passMark: number;
  isFree: boolean;
  startsAt: string | null;
  endsAt: string | null;
  status: ExamStatus;
  createdAt: string;
  unit: {
    id: string;
    slug: string;
    nameBn: string;
    nameEn: string;
    universityGroup: string;
    stream: Stream;
  };
  activeAttemptId?: string | null;
  latestSubmittedAttemptId?: string | null;
  latestScore?: number | null;
  latestRank?: number | null;
  attemptCount?: number;
  locked?: boolean;
}

export interface ExamDetailDto extends ExamSummaryDto {
  subjects: {
    id: string;
    nameBn: string;
    nameEn: string;
    questionCount: number;
  }[];
}

// ============================================================================
// Question DTOs
// ============================================================================

/**
 * STRICT SECURITY CONTRACT:
 * Used ONLY during active (`IN_PROGRESS`) exam attempts.
 * Never add `correctOption`, `explanation*`, or `examTrap*` here.
 */
export interface ActiveAttemptQuestionDto {
  id: string;
  position: number;
  subjectId: string;
  subjectNameBn: string;
  subjectNameEn: string;
  chapterId: string | null;
  chapterNameBn: string | null;
  chapterNameEn: string | null;
  questionTextBn: string;
  questionTextEn: string | null;
  optionABn: string;
  optionAEn: string | null;
  optionBBn: string;
  optionBEn: string | null;
  optionCBn: string;
  optionCEn: string | null;
  optionDBn: string;
  optionDEn: string | null;
  sourceYear: string | null;
  difficulty: Difficulty;
}

/**
 * Used ONLY in graded results, mistake logbook, and admin views.
 */
export interface ReviewedQuestionDto extends ActiveAttemptQuestionDto {
  correctOption: OptionKey;
  explanationBn: string | null;
  explanationEn: string | null;
  examTrapBn: string | null;
  examTrapEn: string | null;
  selectedOption: OptionKey | null;
  isFlagged: boolean;
  isCorrect: boolean | null;
  isMastered: boolean;
  answerId: string | null;
}

export interface AdminQuestionDto {
  id: string;
  subjectId: string;
  chapterId: string | null;
  subjectNameBn: string;
  subjectNameEn: string;
  chapterNameBn: string | null;
  chapterNameEn: string | null;
  unitId: string;
  unitNameEn: string;
  questionTextBn: string;
  questionTextEn: string | null;
  optionABn: string;
  optionAEn: string | null;
  optionBBn: string;
  optionBEn: string | null;
  optionCBn: string;
  optionCEn: string | null;
  optionDBn: string;
  optionDEn: string | null;
  correctOption: OptionKey;
  explanationBn: string | null;
  explanationEn: string | null;
  examTrapBn: string | null;
  examTrapEn: string | null;
  sourceYear: string | null;
  difficulty: Difficulty;
  createdAt: string;
}

export interface BulkQuestionInput {
  subjectId: string;
  chapterId?: string | null;
  questionTextBn: string;
  questionTextEn?: string | null;
  optionABn: string;
  optionAEn?: string | null;
  optionBBn: string;
  optionBEn?: string | null;
  optionCBn: string;
  optionCEn?: string | null;
  optionDBn: string;
  optionDEn?: string | null;
  correctOption: OptionKey;
  explanationBn?: string | null;
  explanationEn?: string | null;
  examTrapBn?: string | null;
  examTrapEn?: string | null;
  sourceYear?: string | null;
  difficulty?: Difficulty;
}

export interface BulkQuestionUploadResponse {
  insertedCount: number;
  questionIds: string[];
}

// ============================================================================
// Attempt & Server-Authoritative Exam Engine DTOs
// ============================================================================

export interface SavedAnswerState {
  questionId: string;
  selectedOption: OptionKey | null;
  isFlagged: boolean;
  updatedAt: string;
}

export interface StartExamResponse {
  attemptId: string;
  resumed: boolean;
  status: AttemptStatus;
  startedAt: string;
  expiresAt: string;
  pausedAt?: string | null;
  serverNow: string;
  exam: {
    id: string;
    unitId: string;
    titleBn: string;
    titleEn: string;
    unitNameBn: string;
    unitNameEn: string;
    universityGroup: string;
    stream: Stream;
    totalQuestions: number;
    durationMinutes: number;
    negativeMark: number;
    passMark: number;
    isFree: boolean;
  };
  questions: ActiveAttemptQuestionDto[];
  savedAnswers: SavedAnswerState[];
}

export interface AnswerPatchItem {
  questionId: string;
  selectedOption: OptionKey | null;
  isFlagged?: boolean;
}

export interface SaveAnswersRequest {
  answers: AnswerPatchItem[];
}

export interface SaveAnswersResponse {
  attemptId: string;
  savedCount: number;
  serverNow: string;
  expiresAt: string;
}

export interface SubmitAttemptResponse {
  attemptId: string;
  examId: string;
  status: AttemptStatus;
  score: number;
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  negativeLoss: number;
  durationSeconds: number;
  isRankedAttempt: boolean;
  rankCached: number | null;
  submittedAt: string;
  alreadySubmitted: boolean;
}

// ============================================================================
// Results, Analytics & Leaderboard DTOs
// ============================================================================

export interface SubjectBreakdownDto {
  subjectId: string;
  nameBn: string;
  nameEn: string;
  total: number;
  correct: number;
  wrong: number;
  skipped: number;
  negativeLoss: number;
  score: number;
  accuracyPercent: number;
}

export interface ChapterBreakdownDto {
  chapterId: string | null;
  subjectId: string;
  subjectNameBn: string;
  subjectNameEn: string;
  nameBn: string;
  nameEn: string;
  total: number;
  correct: number;
  wrong: number;
  skipped: number;
  accuracyPercent: number;
}

export interface AttemptResultDto {
  attempt: {
    id: string;
    examId: string;
    status: AttemptStatus;
    startedAt: string;
    expiresAt: string;
    submittedAt: string | null;
    durationSeconds: number | null;
    score: number;
    correctCount: number;
    wrongCount: number;
    skippedCount: number;
    negativeLoss: number;
    maxScore: number;
    accuracyPercent: number;
    passed: boolean;
    isRankedAttempt: boolean;
    rankCached: number | null;
    totalRankedParticipants: number;
  };
  exam: {
    id: string;
    titleBn: string;
    titleEn: string;
    unitId: string;
    unitNameBn: string;
    unitNameEn: string;
    universityGroup: string;
    stream: Stream;
    totalQuestions: number;
    durationMinutes: number;
    negativeMark: number;
    passMark: number;
  };
  subjectBreakdown: SubjectBreakdownDto[];
  chapterBreakdown: ChapterBreakdownDto[];
  questions: ReviewedQuestionDto[];
}

export interface LeaderboardEntryDto {
  rank: number;
  userId: string;
  userName: string;
  stream: Stream;
  score: number;
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  durationSeconds: number | null;
  submittedAt: string;
  isCurrentUser: boolean;
}

export interface LeaderboardResponse {
  exam: {
    id: string;
    titleBn: string;
    titleEn: string;
    unitNameBn: string;
    unitNameEn: string;
    totalQuestions: number;
    negativeMark: number;
  };
  totalParticipants: number;
  currentUserEntry: LeaderboardEntryDto | null;
  entries: LeaderboardEntryDto[];
  cachedAt: string;
}

export interface MonthlyLeaderboardEntryDto {
  rank: number;
  userId: string;
  userName: string;
  stream: Stream;
  unitNameBn: string | null;
  unitNameEn: string | null;
  totalScore: number;
  examsTaken: number;
  isCurrentUser: boolean;
}

export interface StudentDashboardSummaryDto {
  totalAttempts: number;
  totalQuestionsSolved: number;
  averageScore: number;
  accuracyPercent: number;
  activeMistakeCount: number;
  masteredMistakeCount: number;
  hasActiveSubscription: boolean;
  activeSubscriptionExpiresAt: string | null;
  recentAttempts: {
    id: string;
    examId: string;
    examTitleBn: string;
    examTitleEn: string;
    unitNameBn: string;
    unitNameEn: string;
    score: number;
    totalQuestions: number;
    rankCached: number | null;
    status: AttemptStatus;
    isRankedAttempt: boolean;
    submittedAt: string | null;
    startedAt: string;
  }[];
}

// ============================================================================
// Mistake Logbook DTOs
// ============================================================================

export interface MistakeItemDto {
  answerId: string;
  attemptId: string;
  examId: string;
  examTitleBn: string;
  examTitleEn: string;
  questionId: string;
  subjectId: string;
  subjectNameBn: string;
  subjectNameEn: string;
  chapterId: string | null;
  chapterNameBn: string | null;
  chapterNameEn: string | null;
  questionTextBn: string;
  questionTextEn: string | null;
  optionABn: string;
  optionAEn: string | null;
  optionBBn: string;
  optionBEn: string | null;
  optionCBn: string;
  optionCEn: string | null;
  optionDBn: string;
  optionDEn: string | null;
  selectedOption: OptionKey | null;
  correctOption: OptionKey;
  explanationBn: string | null;
  explanationEn: string | null;
  examTrapBn: string | null;
  examTrapEn: string | null;
  sourceYear: string | null;
  difficulty: Difficulty;
  isMastered: boolean;
  updatedAt: string;
}

export interface MistakeGroupDto {
  subjectId: string;
  subjectNameBn: string;
  subjectNameEn: string;
  totalCount: number;
  unmasteredCount: number;
  chapters: {
    chapterId: string | null;
    chapterNameBn: string;
    chapterNameEn: string;
    items: MistakeItemDto[];
  }[];
}

export interface MistakesResponse {
  totalMistakes: number;
  activeMistakes: number;
  masteredMistakes: number;
  groups: MistakeGroupDto[];
}

export interface ToggleMistakeMasteredResponse {
  answerId: string;
  isMastered: boolean;
}

// ============================================================================
// AI Study Coach DTOs
// ============================================================================

export interface AiExplainRequest {
  questionId: string;
  attemptId: string;
  userQuery?: string;
  language: Language;
}

export interface AiExplainResponse {
  questionId: string;
  language: Language;
  explanation: string;
  shortcut: string | null;
  examTrapWarning: string | null;
  model: string;
}

// ============================================================================
// Phase 4: Plans, Payments & Subscriptions DTOs
// ============================================================================

export interface PlanDto {
  id: string;
  slug: string | null;
  nameBn: string;
  nameEn: string;
  descriptionBn: string | null;
  descriptionEn: string | null;
  priceBdt: number;
  durationDays: number;
  isActive: boolean;
}

export interface SubscriptionDto {
  id: string;
  planId: string;
  planNameBn: string;
  planNameEn: string;
  startsAt: string;
  expiresAt: string;
  status: SubscriptionStatus;
  isValid: boolean;
}

export interface PaymentInitRequest {
  planId: string;
}

export interface PaymentInitResponse {
  paymentId: string;
  tranId: string;
  gatewayUrl: string;
  amountBdt: number;
  currency: string;
  sandbox: boolean;
}

export interface PaymentStatusDto {
  id: string;
  tranId: string;
  planNameBn: string;
  planNameEn: string;
  amountBdt: number;
  currency: string;
  gateway: string;
  status: PaymentStatus;
  paidAt: string | null;
  createdAt: string;
}
