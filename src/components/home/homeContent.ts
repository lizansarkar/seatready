/**
 * Single source of truth for ALL text, numbers, prices, and sample data
 * on the SeatReady landing page (/).
 *
 * Edit values here without touching any layout component.
 */

import type { Language } from "@/types/seatready";

export interface LocalizedText {
  bn: string;
  en: string;
}

export function tHome(lang: Language, text: LocalizedText): string {
  return lang === "BN" ? text.bn : text.en;
}

/**
 * Set to `false` if you ever want to show the custom placeholder numbers below
 * instead of reading real counts from Neon PostgreSQL.
 */
export const USE_LIVE_DB_COUNTS = true;

/**
 * Clearly marked fallback / placeholder trust numbers.
 * Used only if `USE_LIVE_DB_COUNTS` is false or the DB query fails.
 */
export const PLACEHOLDER_TRUST_COUNTS = {
  questions: 10560, // fallback
  mockExams: 24, // fallback
  units: 21, // fallback
  universities: 7, // fallback
};

export const HERO_CONTENT = {
  badge: {
    bn: "বাংলাদেশের পাবলিক বিশ্ববিদ্যালয় ভর্তি প্রস্তুতি",
    en: "Bangladesh Public University Admission Prep",
  },
  headline: {
    bn: "আসল ভর্তি পরীক্ষার মতো অনুশীলন করুন। সাথে সাথেই র‍্যাংক পান।",
    en: "Practice real admission tests. Get your rank instantly.",
  },
  subtitle: {
    bn: "GST, DU, RU, CU, JU ও HSTU ইউনিটের জন্য সময়বদ্ধ ১০০-প্রশ্নের MCQ মক পরীক্ষা। নেগেটিভ মার্কিং, অফলাইন-সেফ অটো-সেভ এবং তাত্ক্ষণিক ফলাফলসহ।",
    en: "Timed 100-question MCQ mock exams for GST, DU, RU, CU, JU, and HSTU units with real negative marking, offline-safe auto-save, and instant scores.",
  },
  primaryCta: {
    bn: "ফ্রি টেস্ট শুরু করুন",
    en: "Start free test",
  },
  secondaryCta: {
    bn: "কীভাবে কাজ করে দেখুন",
    en: "See how it works",
  },
  microNotes: [
    { bn: "ক্রেডিট কার্ড লাগবে না", en: "No card needed" },
    { bn: "বাংলা ও ইংরেজি প্রশ্ন", en: "Bangla & English" },
    { bn: "যেকোনো ফোনে ফাস্ট", en: "Fast on any phone" },
  ],
  sampleCard: {
    label: { bn: "নমুনা ফলাফল কার্ড", en: "Sample Result Card" },
    examTitle: { bn: "GST সি ইউনিট — মডেল টেস্ট", en: "GST C Unit — Model Test" },
    rankLabel: { bn: "মেধা ক্রম", en: "Rank" },
    rankValue: { bn: "#৪", en: "#4" },
    rankTotal: { bn: "১,২৪০ জনের মধ্যে", en: "of 1,240" },
    scoreLabel: { bn: "মোট নম্বর", en: "Net Score" },
    scoreValue: { bn: "৭৮.২৫", en: "78.25" },
    scoreOutOf: { bn: "/ ১০০", en: "/ 100" },
    correctLabel: { bn: "সঠিক", en: "Correct" },
    correctValue: { bn: "৮২", en: "82" },
    wrongLabel: { bn: "ভুল", en: "Wrong" },
    wrongValue: { bn: "১৫", en: "15" },
    negativeLabel: { bn: "নেগেটিভ", en: "Negative" },
    negativeValue: { bn: "-৩.৭৫", en: "-3.75" },
    accuracyLabel: { bn: "সঠিকতার হার", en: "Accuracy" },
    accuracyPercent: 85,
    miniTopTitle: { bn: "শীর্ষ ৩ স্কোরবোর্ড (নমুনা)", en: "Top 3 Scoreboard (Sample)" },
    miniTop: [
      { rank: "1", name: "Nusrat J.", score: "84.50", badge: "gold" as const },
      { rank: "2", name: "Tanvir A.", score: "82.25", badge: "silver" as const },
      { rank: "3", name: "Sadia K.", score: "80.00", badge: "bronze" as const },
    ],
  },
};

export const TRUST_LABELS = {
  caption: {
    bn: "লাইভ প্ল্যাটফর্ম পরিসংখ্যান",
    en: "Live platform snapshot",
  },
  items: [
    {
      key: "questions" as const,
      label: { bn: "প্রশ্নব্যাংক", en: "Questions" },
      sub: { bn: "দ্বিভাষিক MCQ", en: "Bilingual MCQs" },
    },
    {
      key: "mockExams" as const,
      label: { bn: "মক পরীক্ষা", en: "Mock exams" },
      sub: { bn: "প্রকাশিত টেস্ট", en: "Published tests" },
    },
    {
      key: "units" as const,
      label: { bn: "ইউনিট কভারড", en: "Units covered" },
      sub: { bn: "বিজ্ঞান · বাণিজ্য · মানবিক", en: "Sci · Com · Arts" },
    },
    {
      key: "universities" as const,
      label: { bn: "বিশ্ববিদ্যালয়", en: "Universities" },
      sub: { bn: "GST · DU · RU · CU · JU · HSTU · BUP", en: "GST · DU · RU · CU · JU · HSTU · BUP" },
    },
  ],
};

export const FEATURES_CONTENT = {
  eyebrow: { bn: "কেন SeatReady", en: "Why SeatReady" },
  heading: {
    bn: "আসল পরীক্ষার হলের অভিজ্ঞতা, এখন আপনার পকেটে",
    en: "Built to feel like exam day, right in your pocket",
  },
  subtitle: {
    bn: "কম দামের ফোন এবং ধীর ইন্টারনেটেও দ্রুত লোড হয় এমনভাবে তৈরি।",
    en: "Designed to load fast and run smoothly even on budget phones and slow mobile data.",
  },
  items: [
    {
      icon: "timer" as const,
      title: { bn: "আসল সময়বদ্ধ পরীক্ষা", en: "Real timed exams" },
      description: {
        bn: "সার্ভার-সিঙ্কড কাউন্টডাউন, ১০০-প্রশ্নের OMR শিট এবং নির্ভুল -০.২৫ নেগেটিভ মার্কিং।",
        en: "Server-synced countdown timer, 100-question OMR sheet, and accurate -0.25 negative marking.",
      },
    },
    {
      icon: "trophy" as const,
      title: { bn: "সাথে সাথে স্কোর ও র‍্যাংক", en: "Instant score and rank" },
      description: {
        bn: "জমা দেওয়ার সাথে সাথেই নেট স্কোর, বিষয়ভিত্তিক দুর্বলতা এবং জাতীয় মেধা ক্রম দেখুন।",
        en: "See your net score, subject breakdown, and exact position on the leaderboard right after submitting.",
      },
    },
    {
      icon: "sparkles" as const,
      title: { bn: "AI বুঝিয়ে দেবে প্রতিটি উত্তর", en: "AI explains your answers" },
      description: {
        bn: "ভুল উত্তরের সহজ বাংলা বা ইংরেজি ব্যাখ্যা, শর্টকাট ট্রিক এবং পরীক্ষার ফাঁদ জেনে নিন।",
        en: "Get clear Bangla or English explanations, quick shortcuts, and exam-trap warnings for every mistake.",
      },
    },
    {
      icon: "smartphone" as const,
      title: { bn: "যেকোনো ফোনে স্মুথ চলে", en: "Works smoothly on any phone" },
      description: {
        bn: "হালকা ডিজাইন ও অটো-সেভ — নেট চলে গেলেও আপনার দাগানো একটি উত্তরও হারাবে না।",
        en: "Lightweight pages with instant auto-save so you never lose a selected answer if data drops.",
      },
    },
  ],
};

// ============================================================================
// Step 2 Content (Ready for after user approves Step 1)
// ============================================================================

export const HOW_IT_WORKS_CONTENT = {
  eyebrow: { bn: "৩টি সহজ ধাপ", en: "How it works" },
  heading: {
    bn: "মিনিটের মধ্যেই শুরু করুন প্রথম মক পরীক্ষা",
    en: "Start your first mock exam in three simple steps",
  },
  steps: [
    {
      number: "1",
      title: { bn: "আপনার ইউনিট বেছে নিন", en: "Pick your unit" },
      description: {
        bn: "বিজ্ঞান, বাণিজ্য বা মানবিক বিভাগ থেকে GST, DU বা পছন্দের ইউনিট নির্বাচন করুন।",
        en: "Choose Science, Commerce, or Arts and select your target GST, DU, or cluster unit.",
      },
    },
    {
      number: "2",
      title: { bn: "সময়বদ্ধ পরীক্ষা দিন", en: "Take the timed test" },
      description: {
        bn: "আসল টাইমার ও OMR বাবল ব্যবহার করে উত্তর দিন। প্রতিটি ক্লিক সাথে সাথে সেভ হয়।",
        en: "Answer with a live server-synced timer and OMR palette. Every click auto-saves safely.",
      },
    },
    {
      number: "3",
      title: {
        bn: "র‍্যাংক দেখুন ও ভুল থেকে শিখুন",
        en: "See your rank and learn from mistakes",
      },
      description: {
        bn: "ভুলের খাতা ও AI ব্যাখ্যা দেখে দুর্বল অধ্যায় শক্তিশালী করুন এবং র‍্যাংক উন্নত করুন।",
        en: "Review your rank, open the Mistake Logbook, and strengthen weak chapters with AI explanations.",
      },
    },
  ],
};

export const LEADERBOARD_PREVIEW_CONTENT = {
  eyebrow: { bn: "স্কোরবোর্ড প্রিভিউ", en: "Leaderboard preview" },
  heading: {
    bn: "প্রতিযোগীদের সাথে নিজের অবস্থান তুলনা করুন",
    en: "See where you stand against other applicants",
  },
  sampleNote: {
    bn: "উদাহরণ ডেটা — আসল র‍্যাংক প্রথম সাবমিট করা পরীক্ষার ভিত্তিতে তৈরি হয়।",
    en: "Example data — real rankings are calculated from each student's first submitted attempt.",
  },
  columns: {
    rank: { bn: "র‍্যাংক", en: "Rank" },
    student: { bn: "শিক্ষার্থী", en: "Student" },
    unit: { bn: "ইউনিট", en: "Unit" },
    score: { bn: "স্কোর", en: "Score" },
    time: { bn: "সময়", en: "Time" },
  },
  rows: [
    { rank: 1, name: "Nusrat Jahan", unit: "GST C", score: "84.50", time: "51:12", badge: "gold" as const },
    { rank: 2, name: "Tanvir Ahmed", unit: "GST C", score: "82.25", time: "53:40", badge: "silver" as const },
    { rank: 3, name: "Sadia Kabir", unit: "DU A", score: "80.00", time: "54:05", badge: "bronze" as const },
    { rank: 4, name: "Rafiq Hasan", unit: "GST C", score: "78.25", time: "55:19", badge: null },
    { rank: 5, name: "Mehedi Islam", unit: "DU B", score: "76.75", time: "56:48", badge: null },
  ],
  cta: { bn: "সম্পূর্ণ লিডারবোর্ড দেখুন", en: "View full leaderboard" },
};

export const PRICING_PREVIEW_CONTENT = {
  eyebrow: { bn: "সাশ্রয়ী প্ল্যান", en: "Simple pricing" },
  heading: {
    bn: "বিনামূল্যে শুরু করুন, প্রয়োজনে আপগ্রেড করুন",
    en: "Start free, upgrade when you need more",
  },
  freePlan: {
    badge: { bn: "চিরদিন ফ্রি", en: "Free to start" },
    name: { bn: "ফ্রি", en: "Free" },
    price: { bn: "৳০", en: "BDT 0" },
    period: { bn: "/ সবসময়", en: "/ forever" },
    description: {
      bn: "প্ল্যাটফর্ম যাচাই ও প্রথম ডায়াগনস্টিক মক পরীক্ষার জন্য।",
      en: "Try the real timed exam simulator with diagnostic mock tests.",
    },
    features: [
      { bn: "ফ্রি প্রকাশিত মক পরীক্ষা", en: "Free published mock exams" },
      { bn: "আসল সার্ভার টাইমার ও OMR শিট", en: "Real server timer & OMR sheet" },
      { bn: "তাৎক্ষণিক স্কোর ও র‍্যাংক", en: "Instant score & leaderboard rank" },
      { bn: "বাংলা ও ইংরেজি প্রশ্ন মোড", en: "Bangla & English question toggle" },
    ],
    cta: { bn: "ফ্রি অ্যাকাউন্ট খুলুন", en: "Start free test" },
  },
  premiumPlan: {
    badge: { bn: "জনপ্রিয়", en: "Best value" },
    name: { bn: "প্রিমিয়াম", en: "Premium" },
    fallbackPriceBdt: 99, // fallback if DB plans fail
    fallbackDays: 30, // placeholder if DB plans fail
    periodSuffix: { bn: "দিন থেকে", en: "days" },
    description: {
      bn: "পুরো ভর্তি সিজনের পূর্ণাঙ্গ প্রিমিয়াম মক, ভুলের খাতা ও AI ব্যাখ্যা।",
      en: "Full admission season access with premium mocks, Mistake Logbook, and AI coach.",
    },
    features: [
      { bn: "সকল প্রিমিয়াম ১০০-MCQ মডেল টেস্ট", en: "All premium 100-MCQ model tests" },
      { bn: "অধ্যায়ভিত্তিক দুর্বলতা বিশ্লেষণ", en: "Chapter-wise weakness analytics" },
      { bn: "ভুলের খাতা ও Exam Trap সতর্কতা", en: "Mistake Logbook & exam-trap notes" },
      { bn: "সীমাহীন AI স্টাডি কোচ ব্যাখ্যা", en: "AI Study Coach explanations" },
    ],
    cta: { bn: "প্ল্যানগুলো দেখুন", en: "See pricing plans" },
  },
};

export const FAQ_CONTENT = {
  eyebrow: { bn: "সচরাচর প্রশ্ন", en: "FAQ" },
  heading: {
    bn: "শিক্ষার্থীদের সাধারণ কিছু প্রশ্ন",
    en: "Frequently asked questions",
  },
  items: [
    {
      q: {
        bn: "পরীক্ষার মাঝে ইন্টারনেট চলে গেলে কী হবে?",
        en: "What happens if my internet disconnects during an exam?",
      },
      a: {
        bn: "আপনার প্রতিটি উত্তর সাথে সাথে ফোনে সেভ হয় এবং ইন্টারনেট ফিরলে স্বয়ংক্রিয়ভাবে সার্ভারে সিঙ্ক হয়।",
        en: "Every answer is saved immediately on your phone and syncs automatically to the server when your connection returns.",
      },
    },
    {
      q: {
        bn: "নেগেটিভ মার্কিং কীভাবে হিসাব করা হয়?",
        en: "How is negative marking calculated?",
      },
      a: {
        bn: "প্রতিটি সঠিক উত্তরে +১ এবং প্রতিটি ভুল উত্তরে পরীক্ষার নিয়ম অনুযায়ী -০.২৫ (বা নির্ধারিত নম্বর) কাটা হয়। বাদ দেওয়া প্রশ্নে কোনো নম্বর কাটা হয় না।",
        en: "Each right answer earns +1 and each wrong answer deducts the exam's negative mark (e.g., -0.25). Skipped questions cost 0.",
      },
    },
    {
      q: {
        bn: "আমি কি বাংলা ও ইংরেজি দুই ভাষাতেই পরীক্ষা দিতে পারব?",
        en: "Can I take tests in both Bangla and English?",
      },
      a: {
        bn: "হ্যাঁ। ওপরের ভাষা বাটনে ক্লিক করলেই প্রশ্ন, অপশন ও ব্যাখ্যা সাথে সাথে বাংলা বা ইংরেজিতে বদলে যাবে।",
        en: "Yes. Tap the top language toggle anytime to switch UI labels, questions, options, and explanations between Bangla and English.",
      },
    },
    {
      q: {
        bn: "একই পরীক্ষা দ্বিতীয়বার দিলে কি র‍্যাংক বদলাবে?",
        en: "Does retaking an exam change my leaderboard rank?",
      },
      a: {
        bn: "না। ন্যায্য প্রতিযোগিতার জন্য শুধু আপনার প্রথম সাবমিট করা পরীক্ষাই লিডারবোর্ডে গণনা করা হয়। পরের চেষ্টাগুলো প্র্যাকটিস হিসেবে থাকে।",
        en: "No. To keep rankings fair, only your first submitted attempt counts on the leaderboard. Retakes are saved as practice.",
      },
    },
    {
      q: {
        bn: "কম দামের অ্যান্ড্রয়েড ফোনে কি সাইটটি ভালো চলবে?",
        en: "Will SeatReady run well on a budget Android phone?",
      },
      a: {
        bn: "অবশ্যই। ভারী ছবি বা ভিডিও ছাড়াই সাইটটি তৈরি করা হয়েছে, তাই কম RAM এবং 3G/4G ডেটাতেও দ্রুত কাজ করে।",
        en: "Yes. It avoids heavy images, videos, and bloated animations so it loads quickly on low-RAM phones and slow mobile data.",
      },
    },
  ],
};

export const FINAL_CTA_CONTENT = {
  heading: {
    bn: "আজই নিজের আসল অবস্থান যাচাই করুন",
    en: "Ready to see your real exam score and rank?",
  },
  subtitle: {
    bn: "মাত্র এক মিনিটে ফ্রি অ্যাকাউন্ট খুলে একটি সময়বদ্ধ ভর্তি মক টেস্ট দিন।",
    en: "Create a free account in under a minute and take your first timed admission mock.",
  },
  button: {
    bn: "আজই ফ্রি টেস্ট শুরু করুন",
    en: "Start your free test today",
  },
};
