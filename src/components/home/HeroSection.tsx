"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Check, CheckCircle2, ClipboardCheck, Clock, Sparkles } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { formatBengaliNumber } from "@/types/seatready";

export function HeroSection({ totalQuestions }: { totalQuestions: number }) {
  const { lang } = useLanguage();
  const isBn = lang === "BN";
  const qCountLabel = `${formatBengaliNumber(totalQuestions.toLocaleString("en-US"), lang)}+`;

  return (
    <section
      aria-labelledby="hero-heading"
      className="relative overflow-hidden bg-[#fafbfa] pb-14 pt-10 sm:pb-16 sm:pt-14 lg:pb-16 lg:pt-14"
    >
      {/* Subtle soft ambient glow behind the phone (pure CSS, zero clutter) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-0 h-[520px] w-[520px] rounded-full bg-[#16301c]/[0.05] blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 bottom-0 h-[360px] w-[360px] rounded-full bg-[#16301c]/[0.03] blur-3xl"
      />

      <div className="container relative mx-auto max-w-[1160px] px-4 sm:px-6">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-8">
          {/* Left Column — Exact clean balance & tight 3-line headline */}
          <div className="lg:col-span-6 xl:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#16301c]/15 bg-[#eef5f0] px-3.5 py-1.5 text-xs font-semibold text-[#16301c]">
              <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {isBn
                  ? "পাবলিক ও প্রকৌশল বিশ্ববিদ্যালয় অনলাইন প্র্যাকটিস"
                  : "Public & Engineering Admission Practice"}
              </span>
            </div>

            <h1
              id="hero-heading"
              className={`mt-5 font-extrabold tracking-[-0.03em] text-[#0f1410] ${
                isBn
                  ? "text-[2.25rem] leading-[1.2] sm:text-[3rem] lg:text-[3.35rem]"
                  : "text-[2.35rem] leading-[1.08] sm:text-[3.15rem] lg:text-[3.6rem]"
              }`}
              style={{
                fontFamily: isBn
                  ? "var(--font-hind-siliguri), var(--font-poppins), sans-serif"
                  : "var(--font-poppins), var(--font-inter), sans-serif",
              }}
            >
              {isBn ? (
                <>
                  আসল পরীক্ষার মতো
                  <br />
                  অনুশীলন, র‍্যাংক জানুন
                  <br />
                  <span className="text-[#16301c]">সাথে সাথেই</span>
                </>
              ) : (
                <>
                  Practice real admission
                  <br />
                  tests, get your rank
                  <br />
                  <span className="text-[#16301c]">instantly</span>
                </>
              )}
            </h1>

            <p
              className={`mt-5 max-w-[490px] text-[15px] text-[#4b5563] sm:text-[17px] ${
                isBn ? "leading-[1.72]" : "leading-[1.6]"
              }`}
            >
              {isBn
                ? "পাবলিক ও প্রকৌশল বিশ্ববিদ্যালয়ের প্রস্তুতিতে রিয়েল-টাইম টাইমার, AI ব্যাখ্যা, ভুলের খাতা ও অধ্যায়ভিত্তিক অগ্রগতি — সবকিছু এক জায়গায়।"
                : "Prepare for public and engineering admission tests with real-time timers, instant rankings, AI explanations, and chapter-level progress tracking."}
            </p>

            {/* Side-by-side CTAs */}
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/exams"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#16301c] px-6 py-2.5 text-[15px] font-semibold text-white shadow-[0_8px_20px_rgba(22,48,28,0.22)] transition-all duration-150 hover:bg-[#1f4227] active:bg-[#0f2213] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16301c] focus-visible:ring-offset-2"
              >
                {isBn ? "ফ্রি মক টেস্ট শুরু করুন" : "Start Free Mock Test"}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>

              <Link
                href="/dashboard"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-[#d1d5db] bg-white px-6 py-2.5 text-[15px] font-semibold text-[#0f1410] transition-colors duration-150 hover:border-[#16301c]/50 hover:bg-[#eef5f0]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16301c] focus-visible:ring-offset-2"
              >
                {isBn ? "প্রশ্নব্যাংক দেখুন" : "Browse Question Bank"}
              </Link>
            </div>

            {/* Compact honest trust strip */}
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] font-medium text-[#4b5563]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16301c]" aria-hidden="true" />
                {qCountLabel} {isBn ? "প্রশ্নব্যাংক" : "Curated MCQs"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16301c]" aria-hidden="true" />
                {isBn ? "বাংলা ও ইংরেজি" : "Bangla & English"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16301c]" aria-hidden="true" />
                {isBn ? "AI ব্যাখ্যা ও দুর্বলতা ট্র্যাকিং" : "AI Tutor & Analytics"}
              </span>
            </div>
          </div>

          {/* Right Column — Realistic Slim iPhone Mockup + Frosted Blur Result Card */}
          <div className="relative flex items-center justify-center py-2 lg:col-span-6 lg:justify-center xl:col-span-6">
            <div className="relative">
              {/* Soft ground blur shadow under phone */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-6 -bottom-5 h-10 rounded-full bg-[#0f1410]/20 blur-2xl"
              />

              {/* Titanium outer ring + slim black bezel */}
              <div
                className="relative w-[278px] rounded-[3.1rem] bg-gradient-to-b from-[#d1d5db] via-[#9ca3af] to-[#6b7280] p-[2.5px] shadow-[0_30px_70px_-15px_rgba(15,20,16,0.28)] sm:w-[292px]"
                aria-label={isBn ? "মোবাইল পরীক্ষার প্রিভিউ" : "Mobile exam preview"}
              >
                {/* Hardware side buttons (left: silent + vol; right: power) */}
                <span
                  aria-hidden="true"
                  className="absolute -left-[3.5px] top-[92px] h-6 w-[3px] rounded-l-sm bg-[#9ca3af]"
                />
                <span
                  aria-hidden="true"
                  className="absolute -left-[3.5px] top-[130px] h-11 w-[3px] rounded-l-sm bg-[#9ca3af]"
                />
                <span
                  aria-hidden="true"
                  className="absolute -left-[3.5px] top-[184px] h-11 w-[3px] rounded-l-sm bg-[#9ca3af]"
                />
                <span
                  aria-hidden="true"
                  className="absolute -right-[3.5px] top-[142px] h-16 w-[3px] rounded-r-sm bg-[#9ca3af]"
                />

                {/* Slim black glass bezel */}
                <div className="rounded-[2.95rem] bg-[#0b0e0c] p-[9px]">
                  {/* Crisp tall inner screen */}
                  <div className="relative flex h-[548px] flex-col overflow-hidden rounded-[2.45rem] bg-white px-4 pb-4 pt-3 sm:h-[568px]">
                    {/* Dynamic Island */}
                    <div
                      aria-hidden="true"
                      className="mx-auto mb-3.5 flex h-[22px] w-[86px] shrink-0 items-center justify-end rounded-full bg-[#0b0e0c] pr-2"
                    >
                      <span className="h-2.5 w-2.5 rounded-full bg-[#1a2234] ring-1 ring-white/10" />
                    </div>

                    {/* App top bar */}
                    <div className="flex items-center justify-between gap-2 pb-3">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#eef5f0] text-[#16301c]">
                          <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0 leading-tight">
                          <p className="truncate text-[11px] font-bold text-[#0f1410]">
                            {isBn ? "পদার্থবিজ্ঞান মক টেস্ট" : "Physics Mock Test"}
                          </p>
                          <p className="truncate text-[10px] text-[#6b7280]">
                            {isBn ? "পাবলিক ও প্রকৌশল" : "Public & Engg."}
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#eef5f0] px-2.5 py-1 font-latin text-[10px] font-bold tabular-nums text-[#16301c]">
                        <Clock className="h-2.5 w-2.5" aria-hidden="true" />
                        45:22
                      </span>
                    </div>

                    {/* Thin divider */}
                    <div className="h-px bg-gray-100" />

                    {/* Question block */}
                    <div className="mt-4">
                      <p className="text-[12.5px] font-bold leading-snug text-[#0f1410]">
                        {isBn
                          ? "প্রশ্ন ১৫. পৃথিবীর মুক্তিবেগের মান কত?"
                          : "Q15. What is the escape velocity of Earth?"}
                      </p>

                      {/* Options */}
                      <div className="mt-3.5 space-y-2.5">
                        {[
                          { key: "A", label: "11.2 km/s", active: true },
                          { key: "B", label: "9.8 km/s", active: false },
                          { key: "C", label: "7.9 km/s", active: false },
                          { key: "D", label: "12.6 km/s", active: false },
                        ].map((opt) => (
                          <div
                            key={opt.key}
                            className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-[11.5px] ${
                              opt.active
                                ? "border-[#16301c]/55 bg-[#eef5f0] font-semibold text-[#16301c] shadow-[0_1px_2px_rgba(22,48,28,0.06)]"
                                : "border-gray-200/90 bg-white font-medium text-[#4b5563]"
                            }`}
                          >
                            <span
                              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                                opt.active
                                  ? "bg-[#16301c] text-white"
                                  : "border border-gray-300 bg-white"
                              }`}
                            >
                              {opt.active && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                            </span>
                            <span className="font-latin">
                              {opt.key}. {opt.label}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Deliberate clean open space so the frosted card floats without hiding text */}
                    <div className="flex-1" />

                    {/* Bottom CTA button inside phone */}
                    <div className="rounded-xl bg-[#16301c] py-3 text-center text-[12px] font-bold text-white shadow-[0_6px_16px_rgba(22,48,28,0.22)]">
                      {isBn ? "পরবর্তী প্রশ্ন" : "Next Question"}
                    </div>

                    {/* iOS home indicator */}
                    <div
                      aria-hidden="true"
                      className="mx-auto mt-2.5 h-[4px] w-24 rounded-full bg-[#0b0e0c]/20"
                    />
                  </div>
                </div>
              </div>

              {/* Frosted Glass Blur Floating "Test Completed!" Card — sits cleanly in open gap! */}
              <div className="absolute bottom-[78px] left-1 z-20 w-[190px] rounded-2xl border border-white/90 bg-white/80 p-3.5 shadow-[0_22px_50px_-10px_rgba(15,20,16,0.18),0_4px_12px_rgba(15,20,16,0.06)] backdrop-blur-xl sm:-left-16 sm:w-[214px] sm:p-4">
                <p className="text-[13px] font-bold tracking-tight text-[#0f1410]">
                  {isBn ? "পরীক্ষা সম্পন্ন!" : "Test Completed!"}
                </p>
                <div className="mt-2 space-y-1 text-[12px] text-[#4b5563]">
                  <p>
                    {isBn ? "স্কোর:" : "Score:"}{" "}
                    <strong className="font-latin font-bold tabular-nums text-[#0f1410]">
                      {isBn ? "৮৪ / ১০০" : "84 / 100"}
                    </strong>
                  </p>
                  <p>
                    {isBn ? "নমুনা র‍্যাংক:" : "Sample Rank:"}{" "}
                    <strong className="font-latin font-bold tabular-nums text-[#16301c]">
                      {isBn ? "#২৪ / ১২,৪৫০" : "#24 / 12,450"}
                    </strong>
                  </p>
                </div>
                <p className="mt-2 border-t border-gray-200/70 pt-2 text-[10.5px] font-medium text-[#6b7280]">
                  {isBn ? "৮৮% সঠিকতা • AI ব্যাখ্যা প্রস্তুত" : "88% Accuracy • AI plan ready"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
