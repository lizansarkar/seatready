"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { formatBengaliNumber } from "@/types/seatready";

export interface HomePlanSummary {
  priceBdt: number;
  durationDays: number;
}

export function PricingPreviewSection({ plans }: { plans: HomePlanSummary }) {
  const { lang } = useLanguage();
  const isBn = lang === "BN";

  const freeFeatures = isBn
    ? [
        "পাবলিক ও প্রকৌশল ফ্রি মক টেস্ট",
        "সার্ভার-সিঙ্কড টাইমার ও OMR শিট",
        "বাংলা ও ইংরেজি প্রশ্ন মোড",
        "বেসিক র‍্যাংক ও লিডারবোর্ড",
        "দৈনিক সীমিত AI হেল্পার",
      ]
    : [
        "Free public & engineering mocks",
        "Server-synced timer & OMR sheet",
        "Bangla & English toggle",
        "Live leaderboard access",
        "Limited daily AI Helper",
      ];

  const proFeatures = isBn
    ? [
        "সকল প্রিমিয়াম ১০০-MCQ মডেল টেস্ট",
        "পাবলিক ও প্রকৌশল ১১টি বিশ্ববিদ্যালয়ের প্রশ্নব্যাংক",
        "অধ্যায়ভিত্তিক দুর্বলতা ও অগ্রগতি বিশ্লেষণ",
        "ভুলের খাতা ও Exam Trap নোটস",
        "AI স্টাডি কোচ (দৈনিক ৩০টি ব্যাখ্যা)",
        "Nagad / SSLCommerz নিরাপদ পেমেন্ট",
      ]
    : [
        "All premium 100-MCQ model tests",
        "All 11 public & engineering banks",
        "Topic-wise weakness & progress analytics",
        "Mistake Logbook & exam-trap notes",
        "AI Tutor explanations (30/day fair-use)",
        "Secure Nagad & SSLCommerz checkout",
      ];

  return (
    <section
      id="pricing"
      className="bg-[#fafbfa] py-16 sm:py-20"
    >
      <div className="container mx-auto max-w-[900px] px-4 sm:px-6">
        <div className="text-center">
          <h2 className="text-2xl font-extrabold tracking-tight text-[#0f1410] sm:text-3xl">
            {isBn ? "আপনার প্রস্তুতি প্ল্যান বেছে নিন" : "Choose Your Preparation Plan"}
          </h2>
          <p className="mt-2 text-sm text-[#4b5563] sm:text-base">
            {isBn
              ? "বিনামূল্যে শুরু করুন অথবা মাত্র ৳৯৯ দিয়ে পুরো প্রিমিয়াম অ্যাক্সেস নিন।"
              : "Start free, or unlock full premium prep for just ৳99."}
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {/* ৳0 Free Card */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#e5e7eb] bg-white p-7 shadow-[0_10px_30px_-12px_rgba(15,20,16,0.06)] sm:p-8">
            <div>
              <h3 className="text-lg font-bold text-[#0f1410]">
                {isBn ? "ফ্রি প্র্যাকটিস প্ল্যান" : "Free Practice Plan"}
              </h3>
              <p className="mt-3 flex items-baseline gap-1.5">
                <span className="font-latin text-4xl font-extrabold tracking-tight text-[#0f1410]">
                  {isBn ? "৳০" : "৳0"}
                </span>
                <span className="text-sm font-medium text-[#6b7280]">
                  / {isBn ? "সবসময় ফ্রি" : "Always Free"}
                </span>
              </p>

              <ul className="mt-6 space-y-3 text-sm text-[#4b5563]">
                {freeFeatures.map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#16301c]" aria-hidden="true" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Link
              href="/exams"
              className="mt-8 inline-flex min-h-[48px] w-full items-center justify-center rounded-xl border border-[#d1d5db] bg-white px-5 text-sm font-semibold text-[#0f1410] transition-colors hover:border-[#16301c]/40 hover:bg-[#eef5f0]/70"
            >
              {isBn ? "ফ্রি প্র্যাকটিস শুরু করুন" : "Start Free Practice"}
            </Link>
          </div>

          {/* ৳99 Popular Card */}
          <div className="relative flex flex-col justify-between rounded-2xl border-2 border-[#16301c] bg-white p-7 shadow-[0_18px_44px_-12px_rgba(22,48,28,0.16)] sm:p-8">
            <span className="absolute -top-3.5 right-6 rounded-full bg-[#16301c] px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white shadow-sm">
              {isBn ? "জনপ্রিয়" : "RECOMMENDED"}
            </span>

            <div>
              <h3 className="text-lg font-bold text-[#0f1410]">
                {isBn ? "মাসিক প্রো পাস" : "Monthly Pro Pass"}
              </h3>
              <p className="mt-3 flex items-baseline gap-1.5">
                <span className="font-latin text-4xl font-extrabold tracking-tight text-[#16301c]">
                  ৳{formatBengaliNumber(plans.priceBdt, lang)}
                </span>
                <span className="text-sm font-medium text-[#6b7280]">
                  / {formatBengaliNumber(plans.durationDays, lang)}{" "}
                  {isBn ? "দিন" : "Days"}
                </span>
              </p>

              <ul className="mt-6 space-y-3 text-sm text-[#4b5563]">
                {proFeatures.map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#16301c]" aria-hidden="true" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Link
              href="/pricing"
              className="mt-8 inline-flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#16301c] px-5 text-sm font-bold text-white shadow-[0_8px_20px_rgba(22,48,28,0.2)] transition-colors hover:bg-[#1f4227]"
            >
              {isBn ? "৳৯৯ দিয়ে শুরু করুন" : "Get Pro Pass — ৳99"}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
