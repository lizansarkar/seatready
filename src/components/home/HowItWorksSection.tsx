"use client";

import { useLanguage } from "@/lib/i18n";
import { HOW_IT_WORKS_CONTENT, tHome } from "./homeContent";

export function HowItWorksSection() {
  const { lang } = useLanguage();
  const c = HOW_IT_WORKS_CONTENT;

  return (
    <section
      id="how-it-works"
      className="border-t border-[#e5e7eb] bg-white py-14 sm:py-16"
    >
      <div className="container mx-auto max-w-6xl px-4">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-[#16301c]">
            {tHome(lang, c.eyebrow)}
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#0f1410] sm:text-3xl">
            {tHome(lang, c.heading)}
          </h2>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {c.steps.map((step) => (
            <div
              key={step.number}
              className="rounded-xl border border-[#e5e7eb] bg-[#f8faf8] p-6"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#16301c] font-latin text-sm font-extrabold text-white">
                {step.number}
              </span>
              <h3 className="mt-4 text-base font-bold text-[#0f1410]">
                {tHome(lang, step.title)}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#4b5563]">
                {tHome(lang, step.description)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
