<div align="center">

<img src="docs/screenshots/00-logo-check.png" alt="SeatReady Logo and App Icon" width="520" />

# SeatReady

**Lightweight, bilingual (`বাংলা | EN`) timed MCQ & OMR admission exam simulator for Bangladesh public universities.**

Built for **Public & Engineering University Admission** (**BUET · CUET · KUET · RUET · DU · GST · RU · CU · JU · HSTU · BUP**) across **Science, Commerce, and Arts** streams.

**[🌐 Live Demo: seatready-public.vercel.app](https://seatready-public.vercel.app/)**

![Next.js 15](https://img.shields.io/badge/Next.js-15.5-0f1410?style=flat-square&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-16301c?style=flat-square&logo=typescript)
![Prisma](https://img.shields.io/badge/Prisma-6.19-16301c?style=flat-square&logo=prisma)
![PostgreSQL](https://img.shields.io/badge/Neon-PostgreSQL-16301c?style=flat-square&logo=postgresql)
![Gemini AI](https://img.shields.io/badge/Google-Gemini_AI-16301c?style=flat-square)

</div>

---

## Why SeatReady Exists (The Problem I Solved)

Every year, hundreds of thousands of HSC graduates in Bangladesh prepare for public university admission tests (GST, DU, RU, CU, JU, HSTU, BUP). While preparing, students face five recurring problems:

1. **No realistic exam-hall pressure:** PDF question banks don't enforce strict countdown timers, negative marking (`-0.25`), or real 1–100 OMR pacing.
2. **Slow, bloated platforms on budget phones:** Heavy videos, unoptimized bundles, and unstable mobile data drop students' answers mid-test.
3. **Zero post-exam diagnostics:** Simply checking an answer key doesn't show *which chapters* cost marks, *how much* negative marking hurt the score, or *where* the student ranks.
4. **No instant bilingual learning:** Students constantly switch between Bangla and English terms across Science, Commerce, and Arts subjects.
5. **Unstructured revision & high coaching cost:** Expensive offline coaching centers and scattered notes make it hard for students outside major cities to track recurring mistakes.

**SeatReady solves all five** in a single fast, mobile-first web platform with an exam-paper aesthetic (`#16301c` Deep Forest Green, crisp white cards, zero visual clutter).

---

## Visual Tour (Real Production Screenshots)

### Landing Page (Desktop & Mobile)
Clean exam-paper layout inspired by modern admission-prep SaaS: a zero-CLS typing headline, CSS smartphone exam preview with floating scorecard, elevated live database counter (`12,560+` MCQs, `28` mocks, `25` units, `11` universities), features, live leaderboard preview, pricing cards, and bold `#16301c` final CTA.

| Desktop (Full Page) | Mobile (`390×844`) |
| :---: | :---: |
| ![SeatReady Landing Page Desktop](docs/screenshots/01-landing.png) | <img src="docs/screenshots/02-landing-mobile.png" alt="SeatReady Mobile Landing Page" width="290" /> |

### Student Dashboard — 7 Universities × 5 Years Practice Launcher
Stream-locked dashboard (`Science`, `Commerce`, or `Arts`) allowing students to pick any of the 7 universities, choose a **required exam year** (`2021–2025`), and pick a **duration** (`10 / 15 / 30 / 60 min`) that automatically scales the question count (`15 / 25 / 50 / 100 MCQs`).

![SeatReady Student Dashboard](docs/screenshots/05-dashboard.png)

### Live 100-MCQ Exam Room & Interactive OMR Palette
Server-synced countdown timer (`59:59`), real server-backed **Pause/Resume**, source-year badge (`DU C 2025`), subject jump tabs, vertical `ক/খ/গ/ঘ` option cards, live counters (Answered / Flagged / Remaining), instant `localStorage` auto-save, and a 5-column scrollable OMR palette.

![SeatReady Live Exam Room](docs/screenshots/06-exam-room.png)

### Authentication & Brand Identity
Minimalist sign-in and registration flow with stream selection (`SCIENCE` / `COMMERCE` / `ARTS`), preferred language (`BN` / `EN`), and the custom **SeatReady** chair-checkmark mark.

![SeatReady Login Page](docs/screenshots/04-login.png)

### Pricing, SSLCommerz & Manual Nagad Checkout
Transparent admission-season pricing (**`৳0` Free Practice** & **`৳99 / 30 days` Monthly Pro**) supporting both automatic **SSLCommerz** (server-to-server IPN verification) and **Manual Nagad Send Money** with one-tap number copy, TrxID deduplication, and optional screenshot upload (`≤ 2 MB`).

| Pricing & Method Selector | Manual Nagad Checkout |
| :---: | :---: |
| ![SeatReady Pricing Page](docs/screenshots/03-pricing.png) | ![SeatReady Manual Nagad Payment](docs/screenshots/08-manual-payment.png) |

### Admin Control Panel
Role-gated (`ADMIN`) dashboard managing **21 units**, **102 subjects**, **105 chapters**, **10,560 bilingual MCQs**, **24 published mock exams**, bulk JSON/CSV question import, and **manual payment approvals** with row-locked idempotent subscription grants.

![SeatReady Admin Panel](docs/screenshots/07-admin.png)

---

## How SeatReady Works

```mermaid
flowchart LR
    A["Student Registers (Stream: Sci / Com / Arts)"] --> B["Dashboard & 7-Uni Year/Time Launcher"]
    B --> C["POST /api/exams/[id]/start"]
    C --> D["Server strips answer keys & sets expiresAt"]
    D --> E["Exam Room: LocalStorage + 4s Batched Sync"]
    E --> F["Submit / Auto-Submit at 00:00"]
    F --> G["Server Grades (-0.25) & Tie-Breaker Rank"]
    G --> H["Mistake Logbook + Paid AI Study Coach"]
```

### Core Engineering Mechanisms

| System | How It Works |
| :--- | :--- |
| **Server-Authoritative Timer** | Every attempt computes `expiresAt = now + durationMinutes` on PostgreSQL and returns `serverNow` so client countdowns stay drift-free. Writes after `expiresAt + 10s` are rejected. |
| **Real Pause / Resume** | Pausing freezes `pausedAt` on the server, blocks answer mutations (`409 ATTEMPT_PAUSED`), and shifts `expiresAt` forward accurately when resumed. |
| **Offline-Resilient Auto-Save** | Every option tap writes immediately to `localStorage` and batches changes to PostgreSQL every 4 seconds (and automatically on reconnect). |
| **Zero Answer Leakage** | During an active attempt, `correctOption`, explanations, and exam traps are strictly stripped on the server. They unlock only after submission. |
| **Fair Merit Ranking** | Only a student's **first** submitted attempt on an exam counts toward rankings (`isRankedAttempt = true`), scored with PostgreSQL `RANK() OVER (ORDER BY score DESC, submitted_at ASC, duration_seconds ASC)`. |
| **Strict Stream Isolation** | Students only query and start exams from their own registered stream (`SCIENCE`, `COMMERCE`, or `ARTS`), eliminating wasted payloads and cross-stream clutter. |
| **Dual Payment Engine** | **SSLCommerz** redirects never unlock access on their own — only a verified server-to-server IPN (`val_id` + DB `amountBdt` match) creates a subscription. **Manual Nagad** submissions enforce unique uppercase `TrxID`, validate screenshot file bytes (`≤ 2 MB`), and use PostgreSQL `FOR UPDATE` row locks on admin approval. |
| **AI Tutor & Streaming Helper** | Exam-level **AI Explanations** (`@google/genai`, `gemini-3.5-flash-lite`) are gated behind paid subscriptions (**Pro: 30/day · Admin: 100/day**). The floating **SeatReady Helper** streams replies token-by-token with persistent atomic daily quotas in PostgreSQL (**Guest: 3/day · Free: 8/day · Pro: 50/day · Admin: 150/day**) plus a **global daily circuit breaker (1,500/day)**. |
| **Instant Bilingual Switching** | Single database row holds both Bangla and English text (`questionTextBn`/`En`), switched instantaneously in UI via cookie + `localStorage` with zero hydration flicker. |

---

## Architecture & Tech Stack

- **Framework:** Next.js 15 (App Router, React 19, TypeScript strict mode)
- **Styling & UI:** Tailwind CSS v3.4, `shadcn/ui`, Lucide icons, `Poppins` + `Inter` + `Noto Sans Bengali` / `Hind Siliguri`
- **Database & ORM:** Neon PostgreSQL (`ap-southeast-1`, Singapore) + Prisma `6.19`
- **Auth & Security:** NextAuth v5 (JWT sessions, `bcryptjs` hashing, Edge middleware RBAC for `/admin` & `/api/admin`)
- **Validation:** Zod v3 on every API payload + React Hook Form on client forms
- **AI:** `@google/genai` server-side streaming & structured JSON tutoring
- **Hosting Region:** Vercel `sin1` (Singapore), co-located next to Neon PostgreSQL

---

## Database & Content Snapshot

| Entity | Count | Notes |
| :--- | :---: | :--- |
| **Universities** | `11` | `BUET`, `CUET`, `KUET`, `RUET`, `GST`, `DU`, `RU`, `CU`, `JU`, `HSTU`, `BUP` |
| **Admission Units** | `25` | `7` × `3` general streams + `4` engineering Science units |
| **Subjects / Chapters** | `117` / `120` | University-authentic subject distributions |
| **Bilingual MCQs** | `12,560` | 5-year banks (`2021–2025` + `2020`) across Science, Engineering, Commerce & Arts |
| **Published Mock Exams** | `28` | Full 2025 model tests + diagnostic starter mocks |
| **Active Plans** | `2` | Free (`৳0 / forever`), Monthly Pro (`৳99 / 30d`) |
| **Total DB Footprint** | `~19 MB` | Compact, indexed relational schema |

*(Note: Seeded question banks combine parametric mathematically verified problems and concept pools for full multi-year simulator testing; official past-paper items can be verified and batch-imported anytime via `/admin/questions` Bulk Upload.)*

---

## Performance & Optimization Highlights

- **Tiny production bundles:** Shared base First Load JS is **`103 kB`** (`/` `160 kB`, `/dashboard` `174 kB`, `/exams/[examId]/take` `173 kB`).
- **Single-query dashboard summary:** Collapsed 5 parallel Prisma calls into **1 PostgreSQL CTE query**, cutting warm Neon latency from **`581 ms` → `60 ms` (~10× faster)**.
- **Zero-waterfall Practice Launcher:** 1 cached SQL aggregation returns all 7 universities, years, and subject breakdowns in a single call, allowing `0 ms` instant switching.
- **Client request deduplication:** Lightweight ~1 KB in-memory TTL cache prevents duplicate React Strict Mode fetches and makes returning to `/dashboard` instant.
- **Co-located infrastructure:** `vercel.json` pins deployment to **`sin1`**, keeping serverless-to-Neon latency inside Singapore.

---

## Security Safeguards

- Strict server-side authorization (`ADMIN` vs `STUDENT`) across middleware and every API handler.
- All prices and payment amounts always come from the database `plans` table — never trusted from the browser.
- Idempotent payment approval (`FOR UPDATE` lock) and duplicate `TrxID` blocking (`@unique`).
- Magic-byte file validation on payment screenshot uploads with `Cache-Control: private, no-store` and `X-Content-Type-Options: nosniff`.
- All API keys (`GEMINI_API_KEY`, `DATABASE_URL`, `AUTH_SECRET`, `SSLCOMMERZ_*`) stay strictly server-side; `.env` is excluded from version control.

---

<div align="center">
  <sub>Built for focused, fast, exam-day precision — <strong>SeatReady</strong></sub>
</div>
