"use client";

import { BarChart3, Clock, FileText, Sparkles } from "lucide-react";
import { useLanguage } from "@/lib/i18n";

export function FeaturesSection() {
  const { lang } = useLanguage();
  const isBn = lang === "BN";

  const items = [
    {
      icon: Clock,
      title: isBn ? "আসল পরীক্ষার টাইমিং" : "Real Exam Timing",
      desc: isBn
        ? "সার্ভার-সিঙ্কড কাউন্টডাউন, পজ/রিজিউম, -০.২৫ নেগেটিভ মার্কিং ও ১–১০০ OMR শিট।"
        : "Server-synced countdowns, real pause/resume, authentic negative marking, and 1–100 OMR pacing.",
    },
    {
      icon: FileText,
      title: isBn ? "সহজ ও দ্বিভাষিক পাঠ" : "Easy Bilingual Reading",
      desc: isBn
        ? "এক ক্লিকে বাংলা ও ইংরেজি প্রশ্ন বদল, অটো-সেভ এবং মোবাইল ডেটা-সাশ্রয়ী হালকা ডিজাইন।"
        : "One-tap Bangla & English switching with offline-safe auto-save designed for budget phones.",
    },
    {
      icon: Sparkles,
      title: isBn ? "AI ব্যাখ্যা ও সমাধান" : "AI Explanations",
      desc: isBn
        ? "ভুল উত্তরের সহজ ব্যাখ্যা, পরীক্ষার ফাঁদ সতর্কতা ও শর্টকাট ট্রিক — ফেয়ার-ইউজ কোটাসহ।"
        : "Step-by-step Gemini explanations, shortcuts, and exam-trap warnings right on reviewed questions.",
    },
    {
      icon: BarChart3,
      title: isBn ? "প্রোগ্রেস ও দুর্বলতা" : "Subject Analytics",
      desc: isBn
        ? "কোন অধ্যায় ও বিষয়ে নম্বর যাচ্ছে তা বুঝে ভুলের খাতায় (Mistake Logbook) রিভিশন করুন।"
        : "Track accuracy by subject and chapter so you immediately know where to improve next.",
    },
  ];

  return (
    <section id="features" className="bg-[#fafbfa] py-16 sm:py-20">
      <div className="container mx-auto max-w-[1160px] px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-extrabold tracking-tight text-[#0f1410] sm:text-3xl">
            {isBn
              ? "ভর্তি সাফল্যের জন্য তৈরি সব ফিচার"
              : "Features Built for Admission Success"}
          </h2>
          <p className="mt-2.5 text-sm text-[#4b5563] sm:text-base">
            {isBn
              ? "পড়া, অনুশীলন, AI দিয়ে বোঝা এবং অগ্রগতি দেখা — সবকিছু এক প্ল্যাটফর্মে।"
              : "Everything you need to practice smarter and secure your university seat."}
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-[#e5e7eb]/90 bg-white p-6 shadow-[0_6px_24px_-10px_rgba(15,20,16,0.06)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[#16301c]/30 hover:shadow-[0_14px_32px_-12px_rgba(22,48,28,0.12)]"
              >
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#eef5f0] text-[#16301c]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-base font-bold text-[#0f1410]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4b5563]">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
