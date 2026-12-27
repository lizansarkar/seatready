"use client";

import { Smartphone, Sparkles, Timer, Trophy } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { FEATURES_CONTENT, tHome } from "./homeContent";

const ICONS = {
  timer: Timer,
  trophy: Trophy,
  sparkles: Sparkles,
  smartphone: Smartphone,
} as const;

export function FeaturesSection() {
  const { lang } = useLanguage();
  const c = FEATURES_CONTENT;

  return (
    <section id="features" className="bg-[#f8faf8] py-14 sm:py-16">
      <div className="container mx-auto max-w-6xl px-4">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-[#16301c]">
            {tHome(lang, c.eyebrow)}
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#0f1410] sm:text-3xl">
            {tHome(lang, c.heading)}
          </h2>
          <p className="mt-2.5 text-sm text-[#4b5563] sm:text-base">
            {tHome(lang, c.subtitle)}
          </p>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {c.items.map((item) => {
            const Icon = ICONS[item.icon];
            return (
              <div
                key={item.title.en}
                className="rounded-xl border border-[#e5e7eb] bg-white p-5 transition-colors hover:border-[#16301c]/30"
              >
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#eef5f0] text-[#16301c]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-base font-bold text-[#0f1410]">
                  {tHome(lang, item.title)}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#4b5563]">
                  {tHome(lang, item.description)}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
