"use client";

import { useLanguage } from "@/lib/i18n";
import { formatBengaliNumber } from "@/types/seatready";
import { TRUST_LABELS, tHome } from "./homeContent";

export interface TrustCounts {
  questions: number;
  mockExams: number;
  units: number;
  universities: number;
}

export function TrustBarSection({ counts }: { counts: TrustCounts }) {
  const { lang } = useLanguage();

  return (
    <section
      aria-label={tHome(lang, TRUST_LABELS.caption)}
      className="border-y border-[#e5e7eb] bg-white"
    >
      <div className="container mx-auto max-w-6xl px-4 py-8">
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-4 sm:gap-8">
          {TRUST_LABELS.items.map((item) => {
            const val = counts[item.key];
            return (
              <div key={item.key} className="text-center">
                <p className="font-latin text-2xl font-extrabold tabular-nums text-[#16301c] sm:text-3xl">
                  {formatBengaliNumber(val, lang)}
                  {item.key === "questions" ? "+" : ""}
                </p>
                <p className="mt-1 text-sm font-semibold text-[#0f1410]">
                  {tHome(lang, item.label)}
                </p>
                <p className="text-xs text-[#4b5563]">{tHome(lang, item.sub)}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
