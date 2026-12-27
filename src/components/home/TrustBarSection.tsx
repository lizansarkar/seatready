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

function CountUpNumber({
  target,
  suffix = "",
  lang,
  active,
}: {
  target: number;
  suffix?: string;
  lang: "BN" | "EN";
  active: boolean;
}) {
  const [value, setValue] = React.useState(0);

  React.useEffect(() => {
    if (!active) return;

    const duration = 1400;
    const t0 = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - t0) / duration);
      // Smooth ease-out quart
      const eased = 1 - Math.pow(1 - progress, 4);
      setValue(Math.round(target * eased));
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setValue(target);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, active]);

  const formatted =
    lang === "BN"
      ? formatBengaliNumber(value.toLocaleString("en-US"), "BN")
      : value.toLocaleString("en-US");

  const finalLabel = `${
    lang === "BN"
      ? formatBengaliNumber(target.toLocaleString("en-US"), "BN")
      : target.toLocaleString("en-US")
  }${suffix}`;

  return (
    <span aria-label={finalLabel}>
      {formatted}
      {suffix}
    </span>
  );
}

export function TrustBarSection({ counts }: { counts: TrustCounts }) {
  const { lang } = useLanguage();
  const isBn = lang === "BN";
  const sectionRef = React.useRef<HTMLElement | null>(null);
  const [inView, setInView] = React.useState(false);

  React.useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const items = [
    {
      value: counts.questions,
      suffix: "+",
      label: isBn ? "কিউরেটেড MCQ" : "Curated MCQs",
    },
    {
      value: counts.mockExams,
      suffix: "",
      label: isBn ? "পূর্ণাঙ্গ মক পরীক্ষা" : "Full Mock Exams",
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
      ref={sectionRef}
      aria-label={isBn ? "প্ল্যাটফর্ম পরিসংখ্যান" : "Platform statistics"}
      className="relative z-10 bg-[#fafbfa] px-4 pb-6 pt-2 sm:px-6"
    >
      <div className="container mx-auto max-w-[1160px] rounded-2xl border border-[#e5e7eb]/80 bg-white px-6 py-8 shadow-[0_18px_48px_-12px_rgba(15,20,16,0.09)] sm:py-9">
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-4 sm:gap-8">
          {items.map((item) => (
            <div key={item.label} className="text-center">
              <p className="font-latin text-3xl font-extrabold tracking-tight tabular-nums text-[#0f1410] sm:text-[2.25rem]">
                <CountUpNumber
                  target={item.value}
                  suffix={item.suffix}
                  lang={lang}
                  active={inView}
                />
              </p>
              <p className="mt-1.5 text-xs font-medium text-[#6b7280] sm:text-sm">
                {item.label}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
