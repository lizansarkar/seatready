# SeatReady — Production Architecture & Technical Specification

## 1. Product Vision

**SeatReady** is an international-grade, lightweight, bilingual (Bangla & English) timed MCQ admission preparation platform for Bangladesh public universities (GST, DU, RU, CU, JU, HSTU, BUP) across **Science, Arts (Humanities), and Commerce (Business Studies)** streams.

It solves four real-world student problems:

1. **Real Exam Simulation:** Exact university unit mark distributions, strict server-side countdown timers, negative marking (`0.25`, `0.20`, `0.50`), and interactive 1–100 OMR sheets.
2. **Zero Lost Progress:** Offline-resilient answer saving (instant `localStorage` + debounced server sync) for unstable mobile data and budget smartphones.
3. **Diagnostic Mistake Logbook ("ভুলের খাতা"):** Tracks chapter-wise accuracy, negative-mark losses, exam traps, and allows students to mark mistakes as mastered.
4. **AI Study Assistant:** Server-side Gemini API tutor explaining answers, math shortcuts, and exam traps in the user's chosen language (`BN` or `EN`).

---

## 2. Tech Stack & Performance Constraints

- **Framework:** Next.js 15 (App Router) + TypeScript (Strict Mode)
- **UI & Styling:** Tailwind CSS + `shadcn/ui` + lightweight `framer-motion` (avoid heavy blur/parallax for low-end Android devices)
- **Fonts:** `Noto Sans Bengali` (primary via `next/font/google`, `display: "swap"`) + `Inter` (Latin/numerals/timers)
- **Database & ORM:** PostgreSQL (Neon Serverless) + Prisma ORM
- **Auth:** NextAuth.js (Auth.js v5) — Credentials provider, `bcryptjs` password hashing, JWT session strategy with RBAC (`STUDENT` | `ADMIN`)
- **API Layer:** Next.js Route Handlers (`src/app/api/**`) — no separate Express server
- **Validation:** `react-hook-form` + `zod` (shared client/server schemas)
- **AI Engine:** Google Gemini API (`@google/genai`) — called strictly from server Route Handlers; API key never exposed to client
- **Payments (Phase 7):** SSLCommerz / bKash Sandbox with server-side IPN/webhook verification
- **Hosting & Caching:** Vercel + Next.js `unstable_cache` / `revalidateTag` for static exam metadata & question payloads (Upstash Redis optional for high-traffic leaderboard caching)

---

## 3. Design System & Brand Identity (Exam-Paper Precision)

- **Brand Name:** `SeatReady`
- **Aesthetic:** International EdTech minimalism (inspired by Linear, Notion, and crisp printed exam sheets). Zero clutter, high readability, ultra-fast load on 3G/4G mobile.
- **Color Palette:**
  - **Primary Brand / CTA Buttons:** `#16301c` (Deep Forest Green) | Hover: `#1f4227` | Active: `#0f2213` | Foreground: `#ffffff`
  - **Secondary / Subtle Green Tint:** `#eef5f0` (Active badges, selected OMR ring, soft highlights)
  - **Canvas / Exam Paper Background:** `#ffffff` (Pure White cards) on `#f8faf8` (Off-white surface)
  - **Primary Ink (Questions & Options):** `#0f1410` (Crisp near-black for long reading comfort)
  - **Muted Ink:** `#4b5563`
  - **Semantic States:** Correct `#15803d`, Wrong/Negative `#dc2626`, Flagged/Review `#d97706`, Borders `#e5e7eb`
- **Bilingual Language Switcher (`BN` / `EN`):**
  - Persistent toggle in top navbar (saved in `users.preferredLanguage` + cookie/localStorage for guests).
  - Switching language translates **both** UI labels and exam question text/options/explanations dynamically (with graceful fallback if one language field is null).

---

## 4. Production Database Schema (Prisma + PostgreSQL)

### Core Enums

- `Role`: `STUDENT`, `ADMIN`
- `Stream`: `SCIENCE`, `COMMERCE`, `ARTS`, `ALL`
- `Language`: `BN`, `EN`
- `Difficulty`: `EASY`, `MEDIUM`, `HARD`
- `ExamStatus`: `DRAFT`, `PUBLISHED`, `ARCHIVED`
- `AttemptStatus`: `IN_PROGRESS`, `SUBMITTED`, `AUTO_SUBMITTED`
- `PaymentStatus`: `PENDING`, `PAID`, `FAILED`, `CANCELLED`, `REFUNDED`
- `SubscriptionStatus`: `ACTIVE`, `EXPIRED`, `CANCELLED`

### Tables & Required Columns

1. **`users`**
   - `id` (cuid), `name`, `email` (unique), `phone` (unique, optional), `passwordHash`, `role` (`STUDENT` | `ADMIN`), `stream` (`SCIENCE` | `COMMERCE` | `ARTS`), `preferredLanguage` (`BN` | `EN`, default `BN`), `createdAt`, `updatedAt`.
2. **`units`**
   - `id`, `slug` (unique), `nameBn`, `nameEn` (e.g., `GST C Unit`, `RU B Unit`, `DU A Unit`), `universityGroup` (e.g., `GST`, `DU`, `RU`, `CU`, `JU`, `HSTU`), `stream` (`SCIENCE` | `COMMERCE` | `ARTS` | `ALL`), `createdAt`.
3. **`subjects`**
   - `id`, `unitId` (FK -> `units`), `nameBn`, `nameEn` (e.g., Accounting, Management, Physics, Chemistry, Math, Biology, Bangla, English, GK, ICT, Analytical), `orderIndex`.
4. **`chapters`** _(Powers weak-chapter diagnostics & Mistake Logbook)_
   - `id`, `subjectId` (FK -> `subjects`), `nameBn`, `nameEn`.
5. **`questions`**
   - `id`, `subjectId` (FK), `chapterId` (FK, optional),
   - Bilingual content: `questionTextBn`, `questionTextEn`, `optionABn`, `optionAEn`, `optionBBn`, `optionBEn`, `optionCBn`, `optionCEn`, `optionDBn`, `optionDEn`,
   - `correctOption` (`A` | `B` | `C` | `D`),
   - `explanationBn`, `explanationEn`, `examTrapBn`, `examTrapEn`,
   - `sourceYear` (e.g., `GST C 2025-26`), `difficulty` (`EASY` | `MEDIUM` | `HARD`), `createdAt`.
   - **Index:** `@@index([subjectId, chapterId, difficulty])`
6. **`exams`**
   - `id`, `unitId` (FK), `titleBn`, `titleEn`, `totalQuestions` (default `100`), `durationMinutes` (default `60`), `negativeMark` (`Decimal(4,2)`, default `0.25`), `passMark` (`Decimal(5,2)`, default `30.00`), `isFree` (`Boolean`, default `true`), `startsAt` (optional), `endsAt` (optional), `status` (`DRAFT` | `PUBLISHED` | `ARCHIVED`), `createdAt`.
7. **`exam_questions`**
   - `id`, `examId` (FK), `questionId` (FK), `position` (`Int`).
   - **Unique:** `@@unique([examId, position])` and `@@unique([examId, questionId])`.
8. **`attempts`**
   - `id`, `userId` (FK), `examId` (FK),
   - `startedAt` (`DateTime`), `expiresAt` (`DateTime`, server-calculated `startedAt + durationMinutes`), `submittedAt` (`DateTime`, optional), `durationSeconds` (`Int`, optional),
   - `score` (`Decimal(6,2)`), `correctCount` (`Int`), `wrongCount` (`Int`), `skippedCount` (`Int`),
   - `isRankedAttempt` (`Boolean` — `true` ONLY for the student's first submitted attempt on that exam; later retakes are `false` / practice),
   - `rankCached` (`Int`, optional), `status` (`IN_PROGRESS` | `SUBMITTED` | `AUTO_SUBMITTED`).
   - **Critical Indexes:**
     - `@@index([examId, status, isRankedAttempt, score(sort: Desc), submittedAt(sort: Asc), durationSeconds(sort: Asc)])`
     - `@@index([userId, examId, status])`
9. **`attempt_answers`**
   - `id`, `attemptId` (FK), `questionId` (FK), `selectedOption` (`A`|`B`|`C`|`D`|null), `isFlagged` (`Boolean`, default `false`), `isCorrect` (`Boolean`, nullable until graded), `isMastered` (`Boolean`, default `false` — for Mistake Logbook tracking), `updatedAt`.
   - **Unique:** `@@unique([attemptId, questionId])`.
10. **`leaderboard_monthly`**
    - `id`, `userId` (FK), `month` (`YYYY-MM`), `unitId` (FK, optional), `totalScore` (`Decimal(8,2)`), `examsTaken` (`Int`), `updatedAt`.
    - **Unique:** `@@unique([userId, month, unitId])`.
11. **`plans`** _(Phase 7)_
    - `id`, `nameBn`, `nameEn` (e.g., Monthly, Admission Season Pass), `priceBdt` (`Int`), `durationDays` (`Int`), `isActive` (`Boolean`).
12. **`payments`** _(Phase 7)_
    - `id`, `userId` (FK), `planId` (FK), `amountBdt` (`Int`), `currency` (default `"BDT"`), `gateway` (`"sslcommerz"` | `"bkash"` | `"nagad"`), `tranId` (unique), `gatewayTxnId` (optional), `status` (`PaymentStatus`), `createdAt`, `paidAt` (optional).
13. **`subscriptions`** _(Phase 7)_
    - `id`, `userId` (FK), `planId` (FK), `paymentId` (FK, unique), `startsAt`, `expiresAt`, `status` (`SubscriptionStatus`).
    - **Access Rule:** Paid exam access requires `status = ACTIVE` AND `expiresAt > NOW()`.

---

## 5. Non-Negotiable Engineering & Security Rules

1. **Server-Authoritative Timer:** `expiresAt` is created on the server when `POST /api/exams/[examId]/start` runs. Client clock only displays countdown synced to server timestamp (`serverNow`). Server rejects answers after `expiresAt + 10s` grace window.
2. **Server-Only Scoring:** Never send `correctOption` to the client while `attempt.status === "IN_PROGRESS"`. Score is strictly computed on the server upon submission:
   `score = correctCount - (wrongCount * exam.negativeMark)`.
3. **Offline-Resilient Auto-Save:** Every option click saves immediately to `localStorage` (`seatready_attempt_{attemptId}`) and queues a debounced batch `PATCH /api/attempts/[attemptId]/answers` every 3–5 seconds (and on `beforeunload`). Reopening the tab seamlessly resumes the active attempt.
4. **Fair & Fast Ranking:**
   - Only `isRankedAttempt = true` (first submitted attempt per `userId + examId`) counts on leaderboards.
   - Tie-breaker order: `score DESC`, `submittedAt ASC`, `durationSeconds ASC`.
   - Compute `rankCached` on submit using `COUNT(*) + 1` against strictly better rows; serve per-exam leaderboard with SQL `RANK() OVER (...)` and 60-second server cache.
5. **AI Assistant Security:** `POST /api/ai/explain` requires authenticated session, verifies the user already submitted that attempt (or is viewing a study explanation), rate-limits per user, and calls Gemini API with `process.env.GEMINI_API_KEY`.
6. **Payment Idempotency (Phase 7):** Never trust browser redirect alone. Verify via gateway IPN/validation API, match stored `tranId` and `amountBdt`, wrap status update + subscription creation in `prisma.$transaction`, and safely handle duplicate webhook calls.

---

## 6. Strict Multi-Agent File Ownership Map (Zero Merge Conflicts)

To run multiple agents concurrently in Antigravity, each agent MUST only modify files in its assigned zone:

| Agent Role                                  | Owned Directories & Files                                                                                                                                                                           | Forbidden Zones                                       |
| :------------------------------------------ | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------- |
| **Agent 1: UI/UX Designer & Design System** | `src/app/globals.css`, `tailwind.config.*`, `src/components/ui/**`, `src/components/layout/**`, `src/lib/i18n/**`, `src/app/page.tsx` (Landing)                                                     | `prisma/**`, `src/app/api/**`                         |
| **Agent 2: Backend, Prisma & AI/Payment**   | `prisma/**`, `src/lib/prisma.ts`, `src/lib/auth.ts`, `src/lib/validations/**`, `src/lib/scoring.ts`, `src/lib/gemini.ts`, `src/app/api/**`, `src/middleware.ts`                                     | `src/components/**`, `src/app/(student)/**`           |
| **Agent 3: Core Exam Engine & Dashboards**  | `src/app/(auth)/**`, `src/app/(student)/**`, `src/app/(admin)/**`, `src/components/exam/**`, `src/components/analytics/**`, `src/components/ai-coach/**`, `src/components/admin/**`, `src/hooks/**` | `prisma/**`, `src/app/api/**`, `src/components/ui/**` |

_Shared read-only contract:_ `src/types/seatready.ts` (created in Phase 0 and only updated with explicit coordination).

---

## 7. Phased Build Order (Git Commit After Every Phase)

- **Phase 0 (Single Agent — Foundation):** Next.js 15 + TS + Tailwind + `shadcn/ui` + `Noto Sans Bengali` + Neon Prisma schema + `src/types/seatready.ts` + seed script.
- **Phase 1 (Parallel 3 Agents):** Landing & Design System (Agent 1) + Auth/RBAC & Units/Subjects/Questions APIs (Agent 2) + Auth UI & Admin Question Bank with Bulk JSON/CSV Upload (Agent 3).
- **Phase 2 (Parallel 3 Agents):** Exam Room & OMR Styling (Agent 1) + Server Timer, Auto-Save, Grading & Ranking APIs (Agent 2) + 100-MCQ Exam Simulator, OMR Sheet, Auto-Save Hook & Result/Leaderboard UI (Agent 3).
- **Phase 3 (Parallel 3 Agents):** Mistake Logbook & AI Drawer Design (Agent 1) + Mistake Analytics API & Gemini AI Tutor API (Agent 2) + Diagnostic Dashboard, Mistake Logbook & AI Assistant UI (Agent 3).
- **Phase 4 (Backend + Frontend):** Pricing Plans, SSLCommerz/bKash Sandbox, IPN Webhook Verification & Subscription Gating.
