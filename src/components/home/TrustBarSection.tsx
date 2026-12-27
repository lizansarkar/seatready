"use client";

import * as React from "react";
import { useLanguage } from "@/lib/i18n";
import { formatBengaliNumber } from "@/types/seatready";

export interface TrustCounts {
  questions: number;
  mockExams: number;
  units: number;
  universities: number;
}

function AnimatedNumber({ target, suffix = "", lang }: { target: number; suffix?: string; lang: "BN" | "EN" }) {
  const [display, setDisplay] = React.useState(target);

  React.useEffect(() => {
    if (
      typeof window === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setDisplay(target);
      return;
    }
    const start = Math.round(target * 0.65);
    const duration = 650;
    const t0 = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(start + (target - start) * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);

  const formatted =
    lang === "BN"
      ? formatBengaliNumber(display.toLocaleString("en-US"), "BN")
      : display.toLocaleString("en-US");

  return (
    <>
      {formatted}
      {suffix}
    </>
  );
}

export function TrustBarSection({ counts }: { counts: TrustCounts }) {
  const { lang } = useLanguage();
  const isBn = lang === "BN";

  const items = [
    {
      value: counts.questions,
      suffix: "+",
      label: isBn ? "কিউরেটেড MCQ" : "Curated MCQs",
    },
    {
      value: counts.mockExams,
      suffix: "",
      label: isBn ? "প্রকাশিত মক পরীক্ষা" : "Full Mock Exams",
    },
    {
      value: counts.units,
      suffix: "",
      label: isBn ? "ভর্তি ইউনিট" : "Admission Units",
    },
    {
      value: counts.universities,
      suffix: "",
      label: isBn ? "পাবলিক ও প্রকৌশল" : "Universities",
    },
  ];

  return (
    <section
      aria-label={isBn ? "প্ল্যাটফর্ম পরিসংখ্যান" : "Platform statistics"}
      className="relative z-10 -mt-10 px-4"
    >
      <div className="container mx-auto max-w-5xl rounded-2xl border border-[#e5e7eb] bg-white px-6 py-7 shadow-[0_12px_36px_rgba(15,20,16,0.08)] sm:py-8">
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-4 sm:gap-8">
          {items.map((item) => (
            <div key={item.label} className="text-center">
              <p className="font-latin text-2xl font-extrabold tracking-tight tabular-nums text-[#0f1410] sm:text-3xl">
                <AnimatedNumber target={item.value} suffix={item.suffix} lang={lang} />
              </p>
              <p className="mt-1 text-xs font-medium text-[#4b5563] sm:text-sm">
                {item.label}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
