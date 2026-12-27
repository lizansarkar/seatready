"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Check, CheckCircle2, Clock, Sparkles, TrendingUp } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { formatBengaliNumber } from "@/types/seatready";

const TYPING_PHRASES = {
  BN: [
    "আসল পরীক্ষার মতো অনুশীলন,",
    "প্রশ্ন বুঝে নিন সহজে AI দিয়ে,",
    "দুর্বলতা ধরে এগিয়ে থাকুন,",
  ],
  EN: [
    "Practice real admission tests,",
    "Master every MCQ with AI,",
    "Track weak chapters fast,",
  ],
} as const;

function useTypingPhrase(phrases: readonly string[]) {
  const [text, setText] = React.useState<string>(phrases[0] ?? "");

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

    const step = () => {
      const current = phrases[phraseIndex] ?? "";
      if (!deleting) {
        if (charIndex < current.length) {
          charIndex += 1;
          setText(current.slice(0, charIndex));
          timer = setTimeout(step, 50);
        } else {
          deleting = true;
          timer = setTimeout(step, 2000);
        }
      } else {
        if (charIndex > 0) {
          charIndex -= 1;
          setText(current.slice(0, charIndex));
          timer = setTimeout(step, 24);
        } else {
          deleting = false;
          phraseIndex = (phraseIndex + 1) % phrases.length;
          timer = setTimeout(step, 220);
        }
      }
    };

    timer = setTimeout(step, 1800);
    return () => clearTimeout(timer);
  }, [phrases]);

  return text;
}

export function HeroSection({ totalQuestions }: { totalQuestions: number }) {
  const { lang } = useLanguage();
  const isBn = lang === "BN";
  const phrases = isBn ? TYPING_PHRASES.BN : TYPING_PHRASES.EN;
  const typedTitle = useTypingPhrase(phrases);

  const qCountLabel = `${formatBengaliNumber(totalQuestions, lang)}+`;

  return (
    <section
      aria-labelledby="hero-heading"
      className="relative overflow-hidden bg-gradient-to-b from-[#eef5f0]/75 via-[#f8faf8] to-[#f8faf8] pb-20 pt-10 sm:pb-24 sm:pt-14 lg:pb-28 lg:pt-16"
    >
      <div className="container relative mx-auto max-w-6xl px-4">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Left: Clean Stacked Headline + CTAs */}
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#16301c]/20 bg-[#eef5f0] px-3.5 py-1.5 text-xs font-semibold text-[#16301c] sm:text-sm">
              <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {isBn
                ? "পাবলিক ও প্রকৌশল বিশ্ববিদ্যালয় অনলাইন প্র্যাকটিস"
                : "Public & Engineering Admission Practice"}
            </div>

            <h1
              id="hero-heading"
              aria-label={
                isBn
                  ? "আসল পরীক্ষার মতো অনুশীলন করুন, সাথে সাথেই র‍্যাংক ও অগ্রগতি জানুন।"
                  : "Practice real admission tests, get your rank and progress instantly."
              }
              className={`mt-5 font-bold tracking-tight text-[#0f1410] ${
                isBn
                  ? "text-[2.1rem] leading-[1.28] sm:text-[2.8rem] lg:text-[3.25rem]"
                  : "text-[2.25rem] leading-[1.12] sm:text-[3rem] lg:text-[3.4rem]"
              }`}
              style={{
                fontFamily: isBn
                  ? "var(--font-hind-siliguri), var(--font-poppins), sans-serif"
                  : "var(--font-poppins), var(--font-inter), sans-serif",
              }}
            >
              {/* Invisible overlay keeps exact tallest phrase height across every viewport (0 CLS) */}
              <span className="grid">
                {phrases.map((phrase) => (
                  <span
                    key={phrase}
                    aria-hidden="true"
                    className="pointer-events-none invisible col-start-1 row-start-1 select-none"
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
                {isBn
                  ? "সাথে সাথেই র‍্যাংক ও অগ্রগতি জানুন।"
                  : "get your rank instantly."}
              </span>
            </h1>

            <p
              className={`mt-4 max-w-xl text-base text-[#4b5563] sm:text-lg ${
                isBn ? "leading-[1.7]" : "leading-relaxed"
              }`}
            >
              {isBn
                ? "পাবলিক ও প্রকৌশল বিশ্ববিদ্যালয়ের ভর্তি প্রস্তুতিতে প্রশ্ন সহজে পড়ুন, AI দিয়ে ব্যাখ্যা বুঝে নিন এবং কোন বিষয়ে উন্নতি দরকার তা এক জায়গায় ট্র্যাক করুন।"
                : "Read past-style MCQs clearly, understand tricky concepts with AI, and track your real-time progress and weak chapters for public & engineering admission tests."}
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/exams"
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[#16301c] px-7 py-3 text-base font-bold text-white shadow-sm transition-colors hover:bg-[#1f4227] active:bg-[#0f2213] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16301c] focus-visible:ring-offset-2"
              >
                {isBn ? "ফ্রি মক টেস্ট শুরু করুন" : "Start Free Mock Test"}
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Link>

              <Link
                href="/dashboard"
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-[#16301c]/25 bg-white px-6 py-3 text-base font-semibold text-[#0f1410] transition-colors hover:border-[#16301c] hover:bg-[#eef5f0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16301c] focus-visible:ring-offset-2"
              >
                {isBn ? "প্রশ্নব্যাংক দেখুন" : "Browse Question Bank"}
              </Link>
            </div>

            {/* Honest compact trust line */}
            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[#4b5563]">
              <li className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16301c]" aria-hidden="true" />
                <span>
                  {qCountLabel} {isBn ? "প্রশ্নব্যাংক" : "Curated MCQs"}
                </span>
              </li>
              <li className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16301c]" aria-hidden="true" />
                <span>{isBn ? "বাংলা ও ইংরেজি" : "Bangla & English"}</span>
              </li>
              <li className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16301c]" aria-hidden="true" />
                <span>{isBn ? "AI ব্যাখ্যা ও দুর্বলতা ট্র্যাকিং" : "AI Tutor & Progress"}</span>
              </li>
            </ul>
          </div>

          {/* Right: Pure-CSS Smartphone Mockup + Floating Scorecard (matches reference!) */}
          <div className="relative mx-auto flex w-full max-w-[360px] justify-center lg:col-span-5 lg:max-w-[390px]">
            {/* Phone Frame */}
            <div
              className="relative w-[290px] rounded-[2.6rem] border-[6px] border-[#0f1410] bg-[#0f1410] p-1.5 shadow-[0_24px_60px_rgba(15,20,16,0.18)] sm:w-[310px]"
              aria-label={isBn ? "মোবাইল পরীক্ষার প্রিভিউ" : "Mobile exam preview"}
            >
              {/* Notch */}
              <div
                className="mx-auto mb-1 h-4 w-24 rounded-b-xl bg-[#0f1410]"
                aria-hidden="true"
              >
                <div className="mx-auto mt-1 h-1.5 w-10 rounded-full bg-[#1f2937]" />
              </div>

              {/* Inner Screen */}
              <div className="overflow-hidden rounded-[2rem] bg-[#f8faf8] px-3.5 pb-4 pt-3">
                {/* Exam header bar */}
                <div className="flex items-center justify-between gap-2 border-b border-gray-200 pb-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-bold text-[#0f1410]">
                      {isBn ? "বিজ্ঞান ও প্রকৌশল মক টেস্ট" : "Public & Engg. Physics Mock"}
                    </p>
                    <p className="text-[10px] text-[#4b5563]">
                      {isBn ? "সময়বদ্ধ ১০০ MCQ • -০.২৫" : "Timed 100 MCQ • -0.25"}
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#eef5f0] px-2 py-0.5 font-latin text-[10px] font-bold tabular-nums text-[#16301c]">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    45:22
                  </span>
                </div>

                {/* Question card */}
                <div className="mt-3 rounded-xl border border-[#e5e7eb] bg-white p-3 shadow-xs">
                  <p className="text-[11px] font-bold leading-snug text-[#0f1410]">
                    {isBn
                      ? "প্রশ্ন ১৫. পৃথিবীর মুক্তিবেগের মান কত?"
                      : "Q15. What is the escape velocity of Earth?"}
                  </p>

                  <div className="mt-2.5 space-y-1.5">
                    {[
                      { k: "A", text: "11.2 km/s", active: true },
                      { k: "B", text: "9.8 km/s", active: false },
                      { k: "C", text: "7.9 km/s", active: false },
                      { k: "D", text: "12.6 km/s", active: false },
                    ].map((opt) => (
                      <div
                        key={opt.k}
                        className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-[11px] font-medium ${
                          opt.active
                            ? "border-[#16301c] bg-[#eef5f0] font-semibold text-[#16301c]"
                            : "border-gray-200 bg-white text-[#4b5563]"
                        }`}
                      >
                        <span
                          className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] font-bold ${
                            opt.active
                              ? "bg-[#16301c] text-white"
                              : "border border-gray-300 text-gray-500"
                          }`}
                        >
                          {opt.active ? <Check className="h-2.5 w-2.5" /> : opt.k}
                        </span>
                        <span className="font-latin">
                          {opt.k}. {opt.text}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Phone bottom CTA */}
                <div className="mt-3 rounded-lg bg-[#16301c] py-2 text-center text-[11px] font-bold text-white">
                  {isBn ? "পরবর্তী প্রশ্ন →" : "Next Question"}
                </div>
              </div>
            </div>

            {/* Overlapping Floating Result Card (bottom-left corner) */}
            <div className="absolute -bottom-5 -left-2 z-10 w-[184px] rounded-xl border border-[#e5e7eb] bg-white p-3 shadow-[0_14px_34px_rgba(15,20,16,0.14)] sm:-left-10 sm:w-[198px] lg:-left-12">
              <p className="flex items-center justify-between text-[11px] font-bold text-[#0f1410]">
                <span>{isBn ? "ফলাফল প্রস্তুত!" : "Test Completed!"}</span>
                <TrendingUp className="h-3.5 w-3.5 text-[#16301c]" aria-hidden="true" />
              </p>
              <div className="mt-2 space-y-1 text-[11px]">
                <p className="flex items-center justify-between text-[#4b5563]">
                  <span>{isBn ? "স্কোর" : "Score"}:</span>
                  <strong className="font-latin tabular-nums text-[#16301c]">
                    {isBn ? "৮৪ / ১০০" : "84 / 100"}
                  </strong>
                </p>
                <p className="flex items-center justify-between text-[#4b5563]">
                  <span>{isBn ? "নমুনা র‍্যাংক" : "Sample Rank"}:</span>
                  <strong className="font-latin tabular-nums text-[#0f1410]">
                    {isBn ? "#২৪" : "#24"}
                  </strong>
                </p>
              </div>
              <p className="mt-2 border-t border-gray-100 pt-1.5 text-[10px] font-medium text-[#16301c]">
                {isBn
                  ? "সঠিকতা ৮৮% • গণিতে উন্নতি দরকার"
                  : "88% Accuracy • AI plan ready"}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
