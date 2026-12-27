"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Medal, PlayCircle, Trophy } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { HERO_CONTENT, tHome } from "./homeContent";

const TYPING_PHRASES = {
  BN: [
    "আসল ভর্তি পরীক্ষার মতো অনুশীলন করুন।",
    "সাথে সাথেই নিজের র‍্যাংক জানুন।",
    "ভুল থেকে শিখে প্রস্তুতি নিন।",
  ],
  EN: [
    "Practice real admission tests.",
    "Get your rank instantly.",
    "Learn fast from every mistake.",
  ],
} as const;

function useTypingPhrase(phrases: readonly string[]) {
  const [text, setText] = React.useState<string>(phrases[0] ?? "");
  const [started, setStarted] = React.useState(false);

  React.useEffect(() => {
    setText(phrases[0] ?? "");
    if (
      typeof window === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    let phraseIndex = 0;
    let charIndex = phrases[0]?.length ?? 0;
    let deleting = false;
    let timer: ReturnType<typeof setTimeout>;
    setStarted(true);

    const step = () => {
      const current = phrases[phraseIndex] ?? "";
      if (!deleting) {
        if (charIndex < current.length) {
          charIndex += 1;
          setText(current.slice(0, charIndex));
          timer = setTimeout(step, 52);
        } else {
          // Pause smoothly on full phrase before erasing
          deleting = true;
          timer = setTimeout(step, 1850);
        }
      } else {
        if (charIndex > 0) {
          charIndex -= 1;
          setText(current.slice(0, charIndex));
          timer = setTimeout(step, 26);
        } else {
          deleting = false;
          phraseIndex = (phraseIndex + 1) % phrases.length;
          timer = setTimeout(step, 220);
        }
      }
    };

    timer = setTimeout(step, 1600);
    return () => clearTimeout(timer);
  }, [phrases]);

  return { text, started };
}

export function HeroSection() {
  const { lang } = useLanguage();
  const c = HERO_CONTENT;
  const card = c.sampleCard;
  const isBn = lang === "BN";
  const phrases = isBn ? TYPING_PHRASES.BN : TYPING_PHRASES.EN;
  const { text: typedTitle } = useTypingPhrase(phrases);

  return (
    <section
      aria-labelledby="hero-heading"
      className="relative flex flex-1 items-center overflow-hidden bg-[#f8faf8]"
    >
      <div className="container relative mx-auto max-w-6xl px-4 py-12 sm:py-16 lg:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left: Typing Headline & CTAs */}
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#16301c]/20 bg-[#eef5f0] px-3.5 py-1.5 text-xs font-semibold text-[#16301c] sm:text-sm">
              <span
                className="h-2 w-2 rounded-full bg-[#16301c]"
                aria-hidden="true"
              />
              {tHome(lang, c.badge)}
            </div>

            <h1
              id="hero-heading"
              aria-label={tHome(lang, c.headline)}
              className={`mt-5 font-bold tracking-tight text-[#0f1410] ${
                isBn
                  ? "text-[2rem] leading-[1.32] sm:text-[2.65rem] lg:text-[3rem]"
                  : "text-[2.1rem] leading-[1.14] sm:text-[2.85rem] lg:text-[3.3rem]"
              }`}
              style={{
                fontFamily: isBn
                  ? "var(--font-hind-siliguri), var(--font-poppins), sans-serif"
                  : "var(--font-poppins), var(--font-inter), sans-serif",
              }}
            >
              {/* Lock container height to the tallest phrase across every viewport so content never jumps while typing */}
              <span className="grid">
                {phrases.map((phrase) => (
                  <span
                    key={phrase}
                    aria-hidden="true"
                    className="invisible col-start-1 row-start-1 select-none pointer-events-none"
                  >
                    {phrase}
                    <span className="hero-typing-cursor" />
                  </span>
                ))}
                <span className="col-start-1 row-start-1">
                  {typedTitle}
                  <span className="hero-typing-cursor" aria-hidden="true" />
                </span>
              </span>
              <span className="mt-1 block text-[#16301c]">
                {isBn ? "GST · DU · RU · CU · JU · HSTU" : "SeatReady Admission Mock."}
              </span>
            </h1>

            <p
              className={`mt-4 max-w-xl text-base text-[#4b5563] sm:text-lg ${
                isBn ? "leading-[1.7]" : "leading-relaxed"
              }`}
            >
              {tHome(lang, c.subtitle)}
            </p>

            {/* Primary & Secondary CTAs (unified #16301c palette) */}
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/exams"
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[#16301c] px-7 py-3 text-base font-bold text-white shadow-sm transition-colors duration-150 hover:bg-[#1f4227] active:bg-[#0f2213] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16301c] focus-visible:ring-offset-2"
              >
                {tHome(lang, c.primaryCta)}
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Link>

              <Link
                href="/leaderboard"
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-[#16301c]/25 bg-white px-6 py-3 text-base font-semibold text-[#16301c] transition-colors duration-150 hover:border-[#16301c] hover:bg-[#eef5f0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16301c] focus-visible:ring-offset-2"
              >
                <PlayCircle className="h-5 w-5 text-[#16301c]" aria-hidden="true" />
                {isBn ? "মেধা তালিকা দেখুন" : "View Leaderboard"}
              </Link>
            </div>

            {/* Crisp micro trust checks */}
            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[#4b5563]">
              {c.microNotes.map((note) => (
                <li key={note.en} className="inline-flex items-center gap-1.5">
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-[#16301c]"
                    aria-hidden="true"
                  />
                  <span>{tHome(lang, note)}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Right: CSS-drawn Mini Result & Scoreboard Card (unified #16301c) */}
          <div className="lg:col-span-5">
            <div
              className="mx-auto max-w-md rounded-2xl border border-[#e5e7eb] bg-white p-5 shadow-md sm:p-6"
              aria-label={tHome(lang, card.label)}
            >
              {/* Top strip */}
              <div className="flex items-center justify-between gap-2 border-b border-gray-100 pb-3.5">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[#16301c]">
                    {tHome(lang, card.label)}
                  </p>
                  <p className="truncate text-sm font-bold text-[#0f1410]">
                    {tHome(lang, card.examTitle)}
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#16301c]/15 bg-[#eef5f0] px-2.5 py-1 text-xs font-bold text-[#16301c]">
                  <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                  {tHome(lang, card.rankValue)}
                </span>
              </div>

              {/* Score & Rank hero numbers */}
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-[#16301c] p-3.5 text-white">
                  <p className="text-xs font-medium text-white/75">
                    {tHome(lang, card.scoreLabel)}
                  </p>
                  <p className="mt-1 text-2xl font-extrabold tabular-nums sm:text-3xl">
                    {tHome(lang, card.scoreValue)}
                    <span className="ml-1 text-xs font-medium text-white/75">
                      {tHome(lang, card.scoreOutOf)}
                    </span>
                  </p>
                </div>
                <div className="rounded-xl border border-[#16301c]/20 bg-[#eef5f0] p-3.5">
                  <p className="text-xs font-medium text-[#16301c]">
                    {tHome(lang, card.rankLabel)}
                  </p>
                  <p className="mt-1 text-2xl font-extrabold tabular-nums text-[#0f1410] sm:text-3xl">
                    {tHome(lang, card.rankValue)}
                  </p>
                  <p className="text-[11px] font-medium text-[#4b5563]">
                    {tHome(lang, card.rankTotal)}
                  </p>
                </div>
              </div>

              {/* Correct / Wrong / Negative breakdown */}
              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-[#f8faf8] px-2 py-2.5 ring-1 ring-[#e5e7eb]">
                  <p className="text-[11px] text-[#4b5563]">
                    {tHome(lang, card.correctLabel)}
                  </p>
                  <p className="text-base font-bold tabular-nums text-[#16301c]">
                    {tHome(lang, card.correctValue)}
                  </p>
                </div>
                <div className="rounded-lg bg-[#f8faf8] px-2 py-2.5 ring-1 ring-[#e5e7eb]">
                  <p className="text-[11px] text-[#4b5563]">
                    {tHome(lang, card.wrongLabel)}
                  </p>
                  <p className="text-base font-bold tabular-nums text-[#dc2626]">
                    {tHome(lang, card.wrongValue)}
                  </p>
                </div>
                <div className="rounded-lg bg-[#f8faf8] px-2 py-2.5 ring-1 ring-[#e5e7eb]">
                  <p className="text-[11px] text-[#4b5563]">
                    {tHome(lang, card.negativeLabel)}
                  </p>
                  <p className="text-base font-bold tabular-nums text-[#d97706]">
                    {tHome(lang, card.negativeValue)}
                  </p>
                </div>
              </div>

              {/* Accuracy bar */}
              <div className="mt-4">
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-[#4b5563]">
                    {tHome(lang, card.accuracyLabel)}
                  </span>
                  <span className="font-bold tabular-nums text-[#16301c]">
                    {isBn ? "৮৫%" : `${card.accuracyPercent}%`}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-200">
                  <div
                    className="h-full rounded-full bg-[#16301c]"
                    style={{ width: `${card.accuracyPercent}%` }}
                  />
                </div>
              </div>

              {/* Mini Top-3 Scoreboard */}
              <div className="mt-4 border-t border-gray-100 pt-3.5">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[#4b5563]">
                  {tHome(lang, card.miniTopTitle)}
                </p>
                <div className="space-y-1.5">
                  {card.miniTop.map((row) => (
                    <div
                      key={row.rank}
                      className="flex items-center justify-between rounded-lg bg-[#f8faf8] px-3 py-1.5 text-xs ring-1 ring-[#e5e7eb]/70"
                    >
                      <div className="flex items-center gap-2">
                        <Medal
                          className={`h-3.5 w-3.5 shrink-0 ${
                            row.badge === "gold"
                              ? "text-amber-500"
                              : row.badge === "silver"
                                ? "text-slate-400"
                                : "text-orange-600"
                          }`}
                          aria-hidden="true"
                        />
                        <span className="font-semibold text-[#0f1410]">
                          {row.name}
                        </span>
                      </div>
                      <span className="font-bold tabular-nums text-[#16301c]">
                        {row.score}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
