# SeatReady

International-grade, lightweight, bilingual (Bangla & English) timed MCQ admission preparation platform for Bangladesh public universities (GST, DU, RU, CU, JU, HSTU, BUP) across **Science, Arts (Humanities), and Commerce (Business Studies)** streams.

## Core Features

- **Server-Authoritative Timed Exam Engine:** Exact university unit mark distributions, drift-free countdown timer synced to `serverNow`, negative marking (`0.25`, `0.20`, `0.50`), and interactive 1–100 OMR palette.
- **Offline-Resilient Auto-Save:** Instant `localStorage` persistence with debounced batched sync to PostgreSQL.
- **Diagnostic Mistake Logbook ("ভুলের খাতা"):** Tracks wrong answers across subjects and chapters with exam traps and mastery toggles.
- **AI Study Coach:** Server-side Google Gemini integration explaining answers, shortcuts, and exam traps in Bangla or English.
- **Bilingual (`BN` | `EN`) System:** Seamless UI and question switching with cookie + `localStorage` persistence.
- **Plans & Payments (SSLCommerz Sandbox):** Server-verified idempotent IPN webhook and subscription gating.

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy environment variables:
   ```bash
   cp .env.example .env
   ```
   Fill in your Neon PostgreSQL `DATABASE_URL` and `DIRECT_URL`, `AUTH_SECRET`, and optionally `GEMINI_API_KEY` and SSLCommerz sandbox credentials.
3. Push schema & seed initial data:
   ```bash
   npx prisma generate
   npx prisma db push
   npx tsx prisma/seed.ts
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```
