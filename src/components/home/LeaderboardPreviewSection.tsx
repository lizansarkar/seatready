"use client";

import Link from "next/link";
import { ArrowRight, Medal } from "lucide-react";
import { useLanguage } from "@/lib/i18n";

const SAMPLE_ROWS = [
  { rank: 1, name: "Nafis Ahmed", tag: "DU / BUET Track", score: "94.5 / 100", badge: "gold" as const },
  { rank: 2, name: "Sanzida Rahman", tag: "GST Science", score: "92.0 / 100", badge: "silver" as const },
  { rank: 3, name: "Tanvir Hasan", tag: "CU / RU Commerce", score: "91.2 / 100", badge: "bronze" as const },
  { rank: 4, name: "Mehedi Hasan", tag: "JU / DU Arts", score: "89.5 / 100", badge: null },
];

export function LeaderboardPreviewSection() {
  const { lang } = useLanguage();
  const isBn = lang === "BN";

  return (
    <section
      id="leaderboard-preview"
      className="bg-[#fafbfa] py-14 sm:py-20"
    >
      <div className="container mx-auto max-w-[820px] px-4 sm:px-6">
        <div className="text-center">
          <h2 className="text-2xl font-extrabold tracking-tight text-[#0f1410] sm:text-3xl">
            {isBn ? "লাইভ মেধা তালিকার নমুনা" : "Nationwide Live Leaderboard"}
          </h2>
          <p className="mt-2 text-sm text-[#4b5563] sm:text-base">
            {isBn
              ? "উদাহরণ ডেটা — আসল র‍্যাংক প্রতিটি পরীক্ষার প্রথম সাবমিটের ভিত্তিতে তৈরি হয়।"
              : "Sample preview — real rankings use each student's first submitted attempt."}
          </p>
        </div>

        <div className="mt-9 overflow-hidden rounded-2xl border border-[#e5e7eb]/90 bg-white shadow-[0_14px_38px_-12px_rgba(15,20,16,0.08)]">
          <div className="divide-y divide-gray-100">
            {SAMPLE_ROWS.map((row) => (
              <div
                key={row.rank}
                className="flex items-center justify-between gap-3 px-4 py-4 transition-colors hover:bg-[#fafbfa] sm:px-6"
              >
                <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#fafbfa] font-latin text-xs font-extrabold text-[#0f1410] ring-1 ring-gray-200">
                    {row.badge ? (
                      <Medal
                        className={`h-4 w-4 ${
                          row.badge === "gold"
                            ? "text-amber-500"
                            : row.badge === "silver"
                              ? "text-slate-400"
                              : "text-orange-600"
                        }`}
                        aria-hidden="true"
                      />
                    ) : (
                      row.rank
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#0f1410]">
                      {row.rank}. {row.name}
                    </p>
                    <p className="truncate text-xs text-[#6b7280]">{row.tag}</p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-4 text-xs sm:gap-8 sm:text-sm">
                  <span className="font-latin font-medium tabular-nums text-[#4b5563]">
                    <span className="hidden sm:inline">{isBn ? "স্কোর: " : "Score: "}</span>
                    <strong className="text-[#0f1410]">{row.score}</strong>
                  </span>
                  <span className="hidden font-latin font-bold tabular-nums text-[#16301c] sm:inline">
                    Rank #{row.rank}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-gray-100 bg-[#fafbfa]/70 p-3.5 sm:p-4">
            <Link
              href="/leaderboard"
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#e5e7eb] bg-white px-4 py-2.5 text-sm font-semibold text-[#0f1410] transition-colors hover:border-[#16301c]/35 hover:bg-[#eef5f0] hover:text-[#16301c]"
            >
              {isBn ? "সম্পূর্ণ লাইভ লিডারবোর্ড দেখুন" : "View Full Live Leaderboard"}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
