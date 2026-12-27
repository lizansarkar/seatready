"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { formatBengaliNumber } from "@/types/seatready";

export interface HomePlanSummary {
  priceBdt: number;
  durationDays: number;
  seasonPriceBdt: number | null;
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
        "BUET, CUET, KUET, RUET ও সকল পাবলিক ব্যাংক",
        "অধ্যায়ভিত্তিক দুর্বলতা বিশ্লেষণ",
        "ভুলের খাতা ও Exam Trap নোটস",
        "AI স্টাডি কোচ (ফেয়ার-ইউজ দৈনিক লিমিটসহ)",
        "Nagad / SSLCommerz নিরাপদ পেমেন্ট",
      ]
    : [
        "All premium 100-MCQ model tests",
        "Public & engineering question banks",
        "Topic-wise weakness & progress analytics",
        "Mistake Logbook & exam-trap notes",
        "AI Tutor explanations (fair-use daily cap)",
        "Secure Nagad & SSLCommerz checkout",
      ];

  return (
    <section
      id="pricing"
      className="border-t border-[#e5e7eb] bg-[#f8faf8] py-16 sm:py-20"
    >
      <div className="container mx-auto max-w-4xl px-4">
        <div className="text-center">
          <h2 className="text-2xl font-bold tracking-tight text-[#0f1410] sm:text-3xl">
            {isBn ? "আপনার প্রস্তুতি প্ল্যান বেছে নিন" : "Choose Your Preparation Plan"}
          </h2>
          <p className="mt-2 text-sm text-[#4b5563]">
            {isBn
              ? "বিনামূল্যে শুরু করুন — প্রয়োজনে সাশ্রয়ী প্রিমিয়াম পাস নিন।"
              : "Affordable admission prep built for every student."}
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {/* Free Card */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#e5e7eb] bg-white p-7 shadow-xs">
            <div>
              <h3 className="text-lg font-bold text-[#0f1410]">
                {isBn ? "ফ্রি প্র্যাকটিস প্ল্যান" : "Free Practice Plan"}
              </h3>
              <p className="mt-2 flex items-baseline gap-1.5">
                <span className="font-latin text-3xl font-extrabold text-[#0f1410]">
                  {isBn ? "৳০" : "৳0"}
                </span>
                <span className="text-sm text-[#4b5563]">
                  / {isBn ? "সবসময় ফ্রি" : "Always Free"}
                </span>
              </p>

              <ul className="mt-6 space-y-2.5 text-sm text-[#4b5563]">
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
              className="mt-8 inline-flex min-h-[46px] w-full items-center justify-center rounded-xl border border-[#e5e7eb] bg-white px-5 text-sm font-semibold text-[#0f1410] transition-colors hover:border-[#16301c]/40 hover:bg-[#eef5f0]"
            >
              {isBn ? "ফ্রি প্র্যাকটিস শুরু করুন" : "Start Free Practice"}
            </Link>
          </div>

          {/* Premium Card */}
          <div className="relative flex flex-col justify-between rounded-2xl border-2 border-[#16301c] bg-white p-7 shadow-md">
            <span className="absolute -top-3 right-5 rounded-full bg-[#16301c] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
              {isBn ? "জনপ্রিয়" : "RECOMMENDED"}
            </span>

            <div>
              <h3 className="text-lg font-bold text-[#0f1410]">
                {isBn ? "প্রিমিয়াম অ্যাডমিশন পাস" : "Premium Admission Pass"}
              </h3>
              <p className="mt-2 flex items-baseline gap-1.5">
                <span className="font-latin text-3xl font-extrabold text-[#16301c]">
                  ৳{formatBengaliNumber(plans.priceBdt, lang)}
                </span>
                <span className="text-sm text-[#4b5563]">
                  / {formatBengaliNumber(plans.durationDays, lang)}{" "}
                  {isBn ? "দিন" : "Days"}
                </span>
              </p>
              {plans.seasonPriceBdt && (
                <p className="mt-1 text-xs font-medium text-[#16301c]">
                  {isBn
                    ? `পুরো সিজন পাস: ৳${formatBengaliNumber(plans.seasonPriceBdt, lang)} / ১২০ দিন`
                    : `Full Season Pass: ৳${plans.seasonPriceBdt} / 120 Days`}
                </p>
              )}

              <ul className="mt-6 space-y-2.5 text-sm text-[#4b5563]">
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
              className="mt-8 inline-flex min-h-[46px] w-full items-center justify-center rounded-xl bg-[#16301c] px-5 text-sm font-bold text-white transition-colors hover:bg-[#1f4227]"
            >
              {isBn ? "প্রিমিয়াম অ্যাক্সেস নিন" : "Get Premium Access"}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
