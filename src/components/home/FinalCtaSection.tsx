"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useLanguage } from "@/lib/i18n";

export function FinalCtaSection() {
  const { lang } = useLanguage();
  const isBn = lang === "BN";

  return (
    <section className="relative overflow-hidden bg-[#16301c] py-16 text-white sm:py-20">
      {/* Subtle pure-CSS curved ring accents matching the reference aesthetic */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-16 h-60 w-60 rounded-full border-[26px] border-white/[0.06]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-14 -top-20 h-56 w-56 rounded-full border-[26px] border-white/[0.08]"
      />

      <div className="container relative mx-auto max-w-3xl px-4 text-center">
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl">
          {isBn
            ? "আপনার কাঙ্ক্ষিত আসন নিশ্চিত করতে প্রস্তুত?"
            : "Ready to secure your university seat?"}
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-sm text-white/80 sm:text-base">
          {isBn
            ? "আজই একটি সময়বদ্ধ ফ্রি মক টেস্ট দিয়ে আপনার প্রকৃত অবস্থান ও উন্নতির ক্ষেত্রগুলো জেনে নিন।"
            : "Start practicing with timed exams, AI explanations, and live diagnostics today."}
        </p>

        <div className="mt-7 flex justify-center">
          <Link
            href="/exams"
            className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-white px-8 py-3 text-sm font-bold text-[#16301c] shadow-sm transition-colors hover:bg-[#eef5f0] sm:text-base"
          >
            {isBn ? "এখনই ফ্রি মক টেস্ট শুরু করুন" : "Start Free Mock Test Now"}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <p className="mt-3 text-xs text-white/65">
          {isBn
            ? "ক্রেডিট কার্ড লাগবে না • তাৎক্ষণিক ড্যাশবোর্ড অ্যাক্সেস"
            : "No credit card required · Instant dashboard access"}
        </p>
      </div>
    </section>
  );
}
