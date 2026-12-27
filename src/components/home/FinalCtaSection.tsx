"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { FINAL_CTA_CONTENT, tHome } from "./homeContent";

export function FinalCtaSection() {
  const { lang } = useLanguage();
  const c = FINAL_CTA_CONTENT;

  return (
    <section className="bg-[#16301c] py-14 text-white sm:py-16">
      <div className="container mx-auto max-w-4xl px-4 text-center">
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
          {tHome(lang, c.heading)}
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-sm text-white/80 sm:text-base">
          {tHome(lang, c.subtitle)}
        </p>
        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/exams"
            className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-xl bg-white px-7 py-3 text-sm font-bold text-[#16301c] transition-colors hover:bg-[#eef5f0] sm:text-base"
          >
            {tHome(lang, c.button)}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/pricing"
            className="inline-flex min-h-[50px] items-center justify-center rounded-xl border border-white/30 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10 sm:text-base"
          >
            {lang === "BN" ? "প্রো প্ল্যান দেখুন (৳৯৯ থেকে)" : "View Plans (from ৳99)"}
          </Link>
        </div>
      </div>
    </section>
  );
}
