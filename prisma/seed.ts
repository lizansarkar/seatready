import fs from "fs";
import path from "path";
import {
  Difficulty,
  ExamStatus,
  Language,
  OptionKey,
  PrismaClient,
  Role,
  Stream,
} from "@prisma/client";
import bcrypt from "bcryptjs";
import { FIVE_YEAR_QUESTIONS } from "./seed-questions-5y";
import { generateGstC500Questions } from "./seed-gst-500";

// Load .env cleanly for standalone `npx tsx prisma/seed.ts` runs (Node 22+)
if (!process.env.DATABASE_URL) {
  const envPath = path.join(process.cwd(), ".env");
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, "utf8");
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const idx = trimmed.indexOf("=");
      if (idx === -1) continue;
      const key = trimmed.slice(0, idx).trim();
      const rawVal = trimmed.slice(idx + 1).trim();
      const val = rawVal.replace(/^["']|["']$/g, "");
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding SeatReady foundation data...");

  // 1. Users (1 Admin + 1 Demo Student)
  const adminPasswordHash = await bcrypt.hash("Admin@123456", 12);
  const studentPasswordHash = await bcrypt.hash("Student@123456", 12);

  const admin = await prisma.user.upsert({
    where: { email: "admin@seatready.bd" },
    update: {
      name: "SeatReady Admin",
      role: Role.ADMIN,
      stream: Stream.COMMERCE,
      preferredLanguage: Language.BN,
      passwordHash: adminPasswordHash,
    },
    create: {
      id: "seed-user-admin",
      name: "SeatReady Admin",
      email: "admin@seatready.bd",
      phone: "01700000001",
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
      stream: Stream.COMMERCE,
      preferredLanguage: Language.BN,
    },
  });

  const student = await prisma.user.upsert({
    where: { email: "student@seatready.bd" },
    update: {
      name: "Rafiq Hasan",
      role: Role.STUDENT,
      stream: Stream.COMMERCE,
      preferredLanguage: Language.BN,
      passwordHash: studentPasswordHash,
    },
    create: {
      id: "seed-user-student",
      name: "Rafiq Hasan",
      email: "student@seatready.bd",
      phone: "01700000002",
      passwordHash: studentPasswordHash,
      role: Role.STUDENT,
      stream: Stream.COMMERCE,
      preferredLanguage: Language.BN,
    },
  });

  // 2. Units (3 core admission units)
  const gstC = await prisma.unit.upsert({
    where: { slug: "gst-c-unit" },
    update: {
      nameBn: "GST সি ইউনিট — বাণিজ্য",
      nameEn: "GST C Unit — Commerce",
      universityGroup: "GST",
      stream: Stream.COMMERCE,
    },
    create: {
      id: "seed-unit-gst-c",
      slug: "gst-c-unit",
      nameBn: "GST সি ইউনিট — বাণিজ্য",
      nameEn: "GST C Unit — Commerce",
      universityGroup: "GST",
      stream: Stream.COMMERCE,
    },
  });

  const duA = await prisma.unit.upsert({
    where: { slug: "du-a-unit" },
    update: {
      nameBn: "ঢাবি ক ইউনিট — বিজ্ঞান",
      nameEn: "DU A Unit — Science",
      universityGroup: "DU",
      stream: Stream.SCIENCE,
    },
    create: {
      id: "seed-unit-du-a",
      slug: "du-a-unit",
      nameBn: "ঢাবি ক ইউনিট — বিজ্ঞান",
      nameEn: "DU A Unit — Science",
      universityGroup: "DU",
      stream: Stream.SCIENCE,
    },
  });

  const duB = await prisma.unit.upsert({
    where: { slug: "du-b-unit" },
    update: {
      nameBn: "ঢাবি খ ইউনিট — মানবিক",
      nameEn: "DU B Unit — Arts",
      universityGroup: "DU",
      stream: Stream.ARTS,
    },
    create: {
      id: "seed-unit-du-b",
      slug: "du-b-unit",
      nameBn: "ঢাবি খ ইউনিট — মানবিক",
      nameEn: "DU B Unit — Arts",
      universityGroup: "DU",
      stream: Stream.ARTS,
    },
  });

  // 3. Subjects
  const subjectDefs = [
    // GST C — Commerce
    {
      id: "seed-sub-gstc-accounting",
      unitId: gstC.id,
      nameBn: "হিসাববিজ্ঞান",
      nameEn: "Accounting",
      orderIndex: 1,
    },
    {
      id: "seed-sub-gstc-management",
      unitId: gstC.id,
      nameBn: "ব্যবস্থাপনা ও ব্যবসায় সংগঠন",
      nameEn: "Management & Business Org",
      orderIndex: 2,
    },
    {
      id: "seed-sub-gstc-english",
      unitId: gstC.id,
      nameBn: "ইংরেজি",
      nameEn: "English",
      orderIndex: 3,
    },
    {
      id: "seed-sub-gstc-bangla",
      unitId: gstC.id,
      nameBn: "বাংলা",
      nameEn: "Bangla",
      orderIndex: 4,
    },
    // DU A — Science
    {
      id: "seed-sub-dua-physics",
      unitId: duA.id,
      nameBn: "পদার্থবিজ্ঞান",
      nameEn: "Physics",
      orderIndex: 1,
    },
    {
      id: "seed-sub-dua-chemistry",
      unitId: duA.id,
      nameBn: "রসায়ন",
      nameEn: "Chemistry",
      orderIndex: 2,
    },
    {
      id: "seed-sub-dua-math",
      unitId: duA.id,
      nameBn: "উচ্চতর গণিত",
      nameEn: "Higher Mathematics",
      orderIndex: 3,
    },
    // DU B — Arts
    {
      id: "seed-sub-dub-gk",
      unitId: duB.id,
      nameBn: "সাধারণ জ্ঞান",
      nameEn: "General Knowledge",
      orderIndex: 1,
    },
    {
      id: "seed-sub-dub-bangla",
      unitId: duB.id,
      nameBn: "বাংলা",
      nameEn: "Bangla",
      orderIndex: 2,
    },
  ];

  for (const s of subjectDefs) {
    await prisma.subject.upsert({
      where: { id: s.id },
      update: {
        nameBn: s.nameBn,
        nameEn: s.nameEn,
        orderIndex: s.orderIndex,
      },
      create: s,
    });
  }

  // 4. Chapters
  const chapterDefs = [
    {
      id: "seed-chap-acc-equation",
      subjectId: "seed-sub-gstc-accounting",
      nameBn: "হিসাব সমীকরণ ও লেনদেন",
      nameEn: "Accounting Equation & Transactions",
    },
    {
      id: "seed-chap-acc-depreciation",
      subjectId: "seed-sub-gstc-accounting",
      nameBn: "দৃশ্যমান ও অদৃশ্যমান সম্পদের অবচয়",
      nameEn: "Depreciation of Fixed Assets",
    },
    {
      id: "seed-chap-acc-ratios",
      subjectId: "seed-sub-gstc-accounting",
      nameBn: "আর্থিক বিবরণী বিশ্লেষণ",
      nameEn: "Financial Statement Ratios",
    },
    {
      id: "seed-chap-mgmt-principles",
      subjectId: "seed-sub-gstc-management",
      nameBn: "ব্যবস্থাপনার নীতিমালা",
      nameEn: "Principles of Management",
    },
    {
      id: "seed-chap-mgmt-motivation",
      subjectId: "seed-sub-gstc-management",
      nameBn: "প্রেষণা ও নেতৃত্ব",
      nameEn: "Motivation & Leadership",
    },
    {
      id: "seed-chap-gstc-eng-grammar",
      subjectId: "seed-sub-gstc-english",
      nameBn: "সাবজাংকটিভ ও কন্ডিশনালস",
      nameEn: "Subjunctive & Conditionals",
    },
    {
      id: "seed-chap-gstc-ban-sandhi",
      subjectId: "seed-sub-gstc-bangla",
      nameBn: "সন্ধি ও ধ্বনি পরিবর্তন",
      nameEn: "Sandhi & Phonetics",
    },
    {
      id: "seed-chap-phy-kinematics",
      subjectId: "seed-sub-dua-physics",
      nameBn: "গতিবিদ্যা",
      nameEn: "Kinematics",
    },
    {
      id: "seed-chap-chem-acidbase",
      subjectId: "seed-sub-dua-chemistry",
      nameBn: "অম্ল-ক্ষার ও pH",
      nameEn: "Acid-Base & pH",
    },
    {
      id: "seed-chap-math-limits",
      subjectId: "seed-sub-dua-math",
      nameBn: "সীমা ও অন্তরীকরণ",
      nameEn: "Limits & Differentiation",
    },
    {
      id: "seed-chap-gk-constitution",
      subjectId: "seed-sub-dub-gk",
      nameBn: "বাংলাদেশের সংবিধান",
      nameEn: "Constitution of Bangladesh",
    },
    {
      id: "seed-chap-ban-samas",
      subjectId: "seed-sub-dub-bangla",
      nameBn: "সমাস",
      nameEn: "Samas (Compounds)",
    },
  ];

  for (const c of chapterDefs) {
    await prisma.chapter.upsert({
      where: { id: c.id },
      update: {
        nameBn: c.nameBn,
        nameEn: c.nameEn,
      },
      create: c,
    });
  }

  // 5. 15 Bilingual Real-Style Admission Questions
  const questionDefs: {
    id: string;
    subjectId: string;
    chapterId: string;
    questionTextBn: string;
    questionTextEn: string;
    optionABn: string;
    optionAEn: string;
    optionBBn: string;
    optionBEn: string;
    optionCBn: string;
    optionCEn: string;
    optionDBn: string;
    optionDEn: string;
    correctOption: OptionKey;
    explanationBn: string;
    explanationEn: string;
    examTrapBn: string;
    examTrapEn: string;
    sourceYear: string;
    difficulty: Difficulty;
  }[] = [
    // GST C — 1 to 10
    {
      id: "seed-q-01",
      subjectId: "seed-sub-gstc-accounting",
      chapterId: "seed-chap-acc-equation",
      questionTextBn:
        "একটি প্রতিষ্ঠানের মোট সম্পদ ৫,০০,০০০ টাকা এবং মোট দায় ১,৮০,০০০ টাকা হলে মালিকানাস্বত্ব কত হবে?",
      questionTextEn:
        "If a business has total assets of BDT 500,000 and total liabilities of BDT 180,000, what is the owner's equity?",
      optionABn: "৬,৮০,০০০ টাকা",
      optionAEn: "BDT 680,000",
      optionBBn: "৩,২০,০০০ টাকা",
      optionBEn: "BDT 320,000",
      optionCBn: "২,৮০,০০০ টাকা",
      optionCEn: "BDT 280,000",
      optionDBn: "৪,২০,০০০ টাকা",
      optionDEn: "BDT 420,000",
      correctOption: OptionKey.B,
      explanationBn:
        "মৌলিক হিসাব সমীকরণ অনুযায়ী, সম্পদ (A) = দায় (L) + মালিকানাস্বত্ব (E)। সুতরাং E = ৫,০০,০০০ - ১,৮০,০০০ = ৩,২০,০০০ টাকা।",
      explanationEn:
        "By the accounting equation, Assets = Liabilities + Equity. Therefore Equity = 500,000 - 180,000 = BDT 320,000.",
      examTrapBn:
        "তাড়াহুড়ো করে সম্পদ ও দায় যোগ করে ৬,৮০,০০০ দাগানো সবচেয়ে সাধারণ ভুল।",
      examTrapEn:
        "Students frequently add assets and liabilities under time pressure instead of subtracting.",
      sourceYear: "GST C 2024-25",
      difficulty: Difficulty.EASY,
    },
    {
      id: "seed-q-02",
      subjectId: "seed-sub-gstc-accounting",
      chapterId: "seed-chap-acc-depreciation",
      questionTextBn:
        "একটি যন্ত্রের ক্রয়মূল্য ১,২০,০০০ টাকা, ভগ্নাবশেষ মূল্য ২০,০০০ টাকা এবং আয়ুষ্কাল ৫ বছর হলে সরলরৈখিক পদ্ধতিতে বার্ষিক অবচয় কত?",
      questionTextEn:
        "A machine costs BDT 120,000 with a salvage value of BDT 20,000 and a useful life of 5 years. What is annual straight-line depreciation?",
      optionABn: "২৪,০০০ টাকা",
      optionAEn: "BDT 24,000",
      optionBBn: "২৮,০০০ টাকা",
      optionBEn: "BDT 28,000",
      optionCBn: "২০,০০০ টাকা",
      optionCEn: "BDT 20,000",
      optionDBn: "১৬,০০০ টাকা",
      optionDEn: "BDT 16,000",
      correctOption: OptionKey.C,
      explanationBn:
        "বার্ষিক অবচয় = (ক্রয়মূল্য − ভগ্নাবশেষ মূল্য) ÷ আয়ুষ্কাল = (১,২০,০০০ − ২০,০০০) ÷ ৫ = ২০,০০০ টাকা।",
      explanationEn:
        "Annual depreciation = (Cost − Salvage Value) / Useful Life = (120,000 − 20,000) / 5 = BDT 20,000.",
      examTrapBn:
        "ভগ্নাবশেষ মূল্য বাদ না দিয়ে সরাসরি ১,২০,০০০ ÷ ৫ = ২৪,০০০ টাকা দাগানো ফাঁদ।",
      examTrapEn:
        "Trap option A divides full cost (120,000 / 5 = 24,000) forgetting to subtract salvage value.",
      sourceYear: "GST C 2023-24",
      difficulty: Difficulty.EASY,
    },
    {
      id: "seed-q-03",
      subjectId: "seed-sub-gstc-accounting",
      chapterId: "seed-chap-acc-depreciation",
      questionTextBn: "‘পুঞ্জীভূত অবচয়’ (Accumulated Depreciation) কোন ধরনের হিসাব?",
      questionTextEn: "What type of account is 'Accumulated Depreciation'?",
      optionABn: "বিপরীত সম্পদ হিসাব (Contra-Asset)",
      optionAEn: "Contra-Asset account",
      optionBBn: "পরিচালন ব্যয় হিসাব (Operating Expense)",
      optionBEn: "Operating Expense account",
      optionCBn: "স্বল্পমেয়াদি দায় হিসাব (Current Liability)",
      optionCEn: "Current Liability account",
      optionDBn: "মালিকানাস্বত্ব হিসাব (Owner's Equity)",
      optionDEn: "Owner's Equity account",
      correctOption: OptionKey.A,
      explanationBn:
        "পুঞ্জীভূত অবচয় হলো বিপরীত সম্পদ হিসাব (Contra-Asset)। এর স্বাভাবিক জের ক্রেডিট এবং এটি উদ্বৃত্তপত্রে স্থায়ী সম্পদ থেকে বাদ দেওয়া হয়।",
      explanationEn:
        "Accumulated Depreciation is a contra-asset account with a normal credit balance, deducted from fixed assets on the balance sheet.",
      examTrapBn:
        "অবচয় খরচ (Expense) আর পুঞ্জীভূত অবচয় (Contra-Asset) গুলিয়ে ফেলা হয়।",
      examTrapEn:
        "Do not confuse Depreciation Expense (income statement) with Accumulated Depreciation (balance sheet contra-asset).",
      sourceYear: "DU C 2023-24",
      difficulty: Difficulty.MEDIUM,
    },
    {
      id: "seed-q-04",
      subjectId: "seed-sub-gstc-accounting",
      chapterId: "seed-chap-acc-ratios",
      questionTextBn:
        "একটি কোম্পানির চলতি সম্পদ ১,৫০,০০০ টাকা এবং চলতি দায় ৭৫,০০০ টাকা হলে চলতি অনুপাত (Current Ratio) কত?",
      questionTextEn:
        "If current assets are BDT 150,000 and current liabilities are BDT 75,000, what is the current ratio?",
      optionABn: "০.৫ : ১",
      optionAEn: "0.5 : 1",
      optionBBn: "২ : ১",
      optionBEn: "2 : 1",
      optionCBn: "১.৫ : ১",
      optionCEn: "1.5 : 1",
      optionDBn: "৩ : ১",
      optionDEn: "3 : 1",
      correctOption: OptionKey.B,
      explanationBn:
        "চলতি অনুপাত = চলতি সম্পদ ÷ চলতি দায় = ১,৫০,০০০ ÷ ৭৫,০০০ = ২ : ১ (যা আদর্শ অনুপাত হিসেবে বিবেচিত)।",
      explanationEn:
        "Current Ratio = Current Assets / Current Liabilities = 150,000 / 75,000 = 2 : 1 (the classic benchmark).",
      examTrapBn:
        "লব ও হর উল্টে ফেললে ০.৫ : ১ আসে—সর্বদা সম্পদ ওপরে থাকবে।",
      examTrapEn:
        "Inverting numerator and denominator gives 0.5:1; current assets always go on top.",
      sourceYear: "GST C 2022-23",
      difficulty: Difficulty.EASY,
    },
    {
      id: "seed-q-05",
      subjectId: "seed-sub-gstc-management",
      chapterId: "seed-chap-mgmt-principles",
      questionTextBn:
        "আধুনিক ব্যবস্থাপনার জনক হেনরি ফেয়ল ব্যবস্থাপনার কয়টি নীতিমালা প্রদান করেছেন?",
      questionTextEn:
        "How many principles of management were proposed by Henri Fayol, the father of modern management?",
      optionABn: "১০টি",
      optionAEn: "10",
      optionBBn: "১২টি",
      optionBEn: "12",
      optionCBn: "১৬টি",
      optionCEn: "16",
      optionDBn: "১৪টি",
      optionDEn: "14",
      correctOption: OptionKey.D,
      explanationBn:
        "হেনরি ফেয়ল তাঁর ‘Administration Industrielle et Générale’ গ্রন্থে ব্যবস্থাপনার ১৪টি সার্বজনীন নীতিমালা উপস্থাপন করেন।",
      explanationEn:
        "Henri Fayol introduced 14 administrative principles of management in his classic 1916 work.",
      examTrapBn:
        "বৈজ্ঞানিক ব্যবস্থাপনার জনক এফ. ডব্লিউ. টেইলরের ৪টি নীতির সাথে ফেয়লের ১৪টি নীতি গুলিয়ে ফেলবেন না।",
      examTrapEn:
        "Do not mix up Fayol's 14 principles with F.W. Taylor's 4 principles of scientific management.",
      sourceYear: "GST C 2024-25",
      difficulty: Difficulty.EASY,
    },
    {
      id: "seed-q-06",
      subjectId: "seed-sub-gstc-management",
      chapterId: "seed-chap-mgmt-principles",
      questionTextBn:
        "‘একজন কর্মী কেবল একজন ঊর্ধ্বতনের কাছ থেকেই আদেশ গ্রহণ করবেন’—এটি কোন নীতির মূল বক্তব্য?",
      questionTextEn:
        "'Each employee should receive orders from only one superior'—which principle states this?",
      optionABn: "আদেশের ঐক্য (Unity of Command)",
      optionAEn: "Unity of Command",
      optionBBn: "নির্দেশনার ঐক্য (Unity of Direction)",
      optionBEn: "Unity of Direction",
      optionCBn: "জোড়া-মই শিকল (Scalar Chain)",
      optionCEn: "Scalar Chain",
      optionDBn: "কেন্দ্রীকরণ (Centralization)",
      optionDEn: "Centralization",
      correctOption: OptionKey.A,
      explanationBn:
        "দ্বৈত অধীনতা এড়াতে একজন কর্মীর জন্য একজন মাত্র বসের ব্যবস্থা করাই হলো আদেশের ঐক্য (Unity of Command)।",
      explanationEn:
        "Unity of Command ensures an employee reports to only one manager to prevent conflicting instructions.",
      examTrapBn:
        "‘নির্দেশনার ঐক্য’ (এক লক্ষ্য, এক পরিকল্পনা) আর ‘আদেশের ঐক্য’ (এক কর্মী, এক বস) পরীক্ষায় প্রায়ই ফাঁদ হিসেবে আসে।",
      examTrapEn:
        "Classic trap: Unity of Direction is 'one head, one plan' for a group, while Unity of Command is 'one boss per employee'.",
      sourceYear: "DU C 2024-25",
      difficulty: Difficulty.MEDIUM,
    },
    {
      id: "seed-q-07",
      subjectId: "seed-sub-gstc-management",
      chapterId: "seed-chap-mgmt-motivation",
      questionTextBn:
        "আব্রাহাম মাসলোর চাহিদা সোপান তত্ত্বের সর্বনিম্ন (প্রাথমিক) স্তর কোনটি?",
      questionTextEn:
        "Which is the lowest (most basic) level in Abraham Maslow's hierarchy of needs?",
      optionABn: "নিরাপত্তার চাহিদা",
      optionAEn: "Safety needs",
      optionBBn: "জৈবিক চাহিদা",
      optionBEn: "Physiological needs",
      optionCBn: "সামাজিক চাহিদা",
      optionCEn: "Social needs",
      optionDBn: "আত্মতৃপ্তির চাহিদা",
      optionDEn: "Self-actualization needs",
      correctOption: OptionKey.B,
      explanationBn:
        "মাসলোর ৫ স্তরের চাহিদা সোপানের ভিত্তি হলো জৈবিক বা মৌলিক শারীরবৃত্তীয় চাহিদা (খাদ্য, বস্ত্র, বাসস্থান)।",
      explanationEn:
        "Physiological needs (food, water, shelter) form the foundation at the base of Maslow's 5-tier pyramid.",
      examTrapBn:
        "ক্রমের প্রশ্নে নিচ থেকে ওপর (জৈবিক → নিরাপত্তা → সামাজিক → আত্মমর্যাদা → আত্মতৃপ্তি) লক্ষ্য রাখুন।",
      examTrapEn:
        "Watch whether the question asks for the lowest (Physiological) or highest (Self-actualization) tier.",
      sourceYear: "GST C 2023-24",
      difficulty: Difficulty.EASY,
    },
    {
      id: "seed-q-08",
      subjectId: "seed-sub-gstc-english",
      chapterId: "seed-chap-gstc-eng-grammar",
      questionTextBn: "শূন্যস্থানে সঠিক শব্দ বসান: It is essential that he ___ on time.",
      questionTextEn: "Choose the correct verb form: It is essential that he ___ on time.",
      optionABn: "is",
      optionAEn: "is",
      optionBBn: "was",
      optionBEn: "was",
      optionCBn: "be",
      optionCEn: "be",
      optionDBn: "will be",
      optionDEn: "will be",
      correctOption: OptionKey.C,
      explanationBn:
        "Essential, vital, important, demand, suggest ইত্যাদি subjunctive শব্দ যুক্ত clause-এ কর্তার সংখ্যা নির্বিশেষে verb-এর base form বসে; তাই ‘be’ সঠিক।",
      explanationEn:
        "After subjunctive triggers like 'essential that', English requires the bare infinitive (base form) of the verb regardless of subject—hence 'be'.",
      examTrapBn:
        "‘he’ দেখে ‘is’ বসানোই পরীক্ষার্থীদের সবচেয়ে বড় ভুল।",
      examTrapEn:
        "Choosing 'is' to match singular 'he' ignores the mandatory subjunctive mood.",
      sourceYear: "DU C 2023-24",
      difficulty: Difficulty.HARD,
    },
    {
      id: "seed-q-09",
      subjectId: "seed-sub-gstc-english",
      chapterId: "seed-chap-gstc-eng-grammar",
      questionTextBn: "সঠিক বাক্যাংশটি নির্ণয় করুন: Had I known the truth, I ___ you.",
      questionTextEn: "Complete the conditional sentence: Had I known the truth, I ___ you.",
      optionABn: "would have told",
      optionAEn: "would have told",
      optionBBn: "would tell",
      optionBEn: "would tell",
      optionCBn: "will tell",
      optionCEn: "will tell",
      optionDBn: "had told",
      optionDEn: "had told",
      correctOption: OptionKey.A,
      explanationBn:
        "‘Had I known’ হলো Third Conditional-এর inverted রূপ (= If I had known)। এর ফলাফল clause-এ would have + V3 বসে।",
      explanationEn:
        "'Had I known' is the inverted form of 'If I had known' (3rd conditional), requiring 'would have + past participle' in the main clause.",
      examTrapBn:
        "Inverted conditional চিনতে না পেরে ‘would tell’ (2nd conditional) দাগানো সাধারণ ভুল।",
      examTrapEn:
        "Students often miss the inversion and pick 2nd conditional 'would tell'.",
      sourceYear: "GST C 2024-25",
      difficulty: Difficulty.MEDIUM,
    },
    {
      id: "seed-q-10",
      subjectId: "seed-sub-gstc-bangla",
      chapterId: "seed-chap-gstc-ban-sandhi",
      questionTextBn: "‘সন্ধি’ শব্দের সঠিক সন্ধি-বিচ্ছেদ কোনটি?",
      questionTextEn: "What is the correct Sandhi breakdown of the Bengali word 'সন্ধি'?",
      optionABn: "সন্ + ধি",
      optionAEn: "সন্ + ধি",
      optionBBn: "সম্ + ধি",
      optionBEn: "সম্ + ধি",
      optionCBn: "স + ন্ধি",
      optionCEn: "স + ন্ধি",
      optionDBn: "সম + ন্ধি",
      optionDEn: "সম + ন্ধি",
      correctOption: OptionKey.B,
      explanationBn:
        "ব্যঞ্জন সন্ধির নিয়ম অনুযায়ী, ম্ + ধ = ন্ধ হয়। তাই ‘সন্ধি’ শব্দের সঠিক বিচ্ছেদ হলো সম্ + ধি।",
      explanationEn:
        "By Bengali consonant Sandhi rules, 'ম্' followed by a dental consonant ('ধ') transforms into 'ন্'—so সম্ + ধি = সন্ধি.",
      examTrapBn:
        "উচ্চারণ শুনে ‘সন্ + ধি’ দাগানো ভুল; তৎসম শব্দের উপসর্গ ‘সম্’ (হসন্তসহ) খেয়াল রাখবেন।",
      examTrapEn:
        "Picking 'সন্ + ধি' by pronunciation is a frequent trap; remember the Sanskrit prefix 'সম্' with hasanta.",
      sourceYear: "GST C 2023-24",
      difficulty: Difficulty.MEDIUM,
    },
    // DU A — Science (11 to 13)
    {
      id: "seed-q-11",
      subjectId: "seed-sub-dua-physics",
      chapterId: "seed-chap-phy-kinematics",
      questionTextBn:
        "স্থির অবস্থান থেকে একটি গাড়ি ২ মি/সে² সমত্বরণে ৫ সেকেন্ড চললে অতিক্রান্ত দূরত্ব কত হবে?",
      questionTextEn:
        "A car starts from rest with a uniform acceleration of 2 m/s² for 5 seconds. What distance does it cover?",
      optionABn: "১০ মিটার",
      optionAEn: "10 m",
      optionBBn: "২৫ মিটার",
      optionBEn: "25 m",
      optionCBn: "৫০ মিটার",
      optionCEn: "50 m",
      optionDBn: "২০ মিটার",
      optionDEn: "20 m",
      correctOption: OptionKey.B,
      explanationBn:
        "যেহেতু আদিবেগ u = 0, তাই s = ½at² = ½ × 2 × 5² = 25 মিটার।",
      explanationEn:
        "Since initial velocity u = 0, s = ½at² = ½ × 2 × 5² = 25 m.",
      examTrapBn:
        "সুত্রে ½ বাদ দিলে উত্তর ৫০ মিটার (অপশন C) আসে; আর শেষ বেগ v = at = ১০ মি/সে বের করলে অপশন A।",
      examTrapEn:
        "Forgetting the ½ factor gives 50 m (Option C); computing final velocity instead of distance gives 10 (Option A).",
      sourceYear: "DU A 2024-25",
      difficulty: Difficulty.EASY,
    },
    {
      id: "seed-q-12",
      subjectId: "seed-sub-dua-chemistry",
      chapterId: "seed-chap-chem-acidbase",
      questionTextBn:
        "২৫°সে তাপমাত্রায় ০.০১ M HCl জলীয় দ্রবণের pH কত?",
      questionTextEn:
        "What is the pH of a 0.01 M aqueous HCl solution at 25°C?",
      optionABn: "২",
      optionAEn: "2",
      optionBBn: "১২",
      optionBEn: "12",
      optionCBn: "১",
      optionCEn: "1",
      optionDBn: "০.০১",
      optionDEn: "0.01",
      correctOption: OptionKey.A,
      explanationBn:
        "HCl একটি তীব্র অ্যাসিড, তাই সম্পূর্ণ বিয়োজিত হয়ে [H⁺] = 0.01 = 10⁻² M উৎপন্ন করে। pH = -log(10⁻²) = 2।",
      explanationEn:
        "HCl is a strong acid that dissociates completely, giving [H⁺] = 0.01 = 10⁻² M. Thus pH = -log(10⁻²) = 2.",
      examTrapBn:
        "১২ হলো pOH—অ্যাসিডের pH সবসময় ৭-এর কম হবে।",
      examTrapEn:
        "Option B (12) is the pOH value, not pH. An acidic solution at 25°C always has pH < 7.",
      sourceYear: "DU A 2023-24",
      difficulty: Difficulty.EASY,
    },
    {
      id: "seed-q-13",
      subjectId: "seed-sub-dua-math",
      chapterId: "seed-chap-math-limits",
      questionTextBn: "lim (x → 0) (sin 3x) / x এর মান কত?",
      questionTextEn: "Evaluate lim (x → 0) (sin 3x) / x.",
      optionABn: "০",
      optionAEn: "0",
      optionBBn: "১",
      optionBEn: "1",
      optionCBn: "৩",
      optionCEn: "3",
      optionDBn: "১/৩",
      optionDEn: "1/3",
      correctOption: OptionKey.C,
      explanationBn:
        "lim(x→0) [3 × (sin 3x)/(3x)] = 3 × 1 = 3। (L'Hôpital নিয়ম: cos(3x)·3 / 1 = 3)।",
      explanationEn:
        "Multiply and divide by 3: 3 × lim(x→0) (sin 3x)/(3x) = 3 × 1 = 3 (or by L'Hôpital's rule).",
      examTrapBn:
        "শুধু ‘sin θ / θ = 1’ ভেবে ১ দাগানো সাধারণ ভুল; সহগ ৩ গুণ করতে হবে।",
      examTrapEn:
        "Assuming sin(3x)/x = 1 forgets the coefficient 3 inside the sine argument.",
      sourceYear: "DU A 2024-25",
      difficulty: Difficulty.EASY,
    },
    // DU B — Arts (14 to 15)
    {
      id: "seed-q-14",
      subjectId: "seed-sub-dub-gk",
      chapterId: "seed-chap-gk-constitution",
      questionTextBn: "বাংলাদেশের সংবিধান কবে থেকে কার্যকর হয়?",
      questionTextEn: "When did the Constitution of Bangladesh come into effect?",
      optionABn: "২৬ মার্চ ১৯৭২",
      optionAEn: "26 March 1972",
      optionBBn: "৪ নভেম্বর ১৯৭২",
      optionBEn: "4 November 1972",
      optionCBn: "১৬ ডিসেম্বর ১৯৭২",
      optionCEn: "16 December 1972",
      optionDBn: "১০ জানুয়ারি ১৯৭২",
      optionDEn: "10 January 1972",
      correctOption: OptionKey.C,
      explanationBn:
        "গণপরিষদে সংবিধান গৃহীত হয় ৪ নভেম্বর ১৯৭২ এবং কার্যকর (বলবৎ) হয় প্রথম বিজয় দিবসে—১৬ ডিসেম্বর ১৯৭২।",
      explanationEn:
        "The Constitution was adopted on 4 November 1972 and took effect on the first Victory Day, 16 December 1972.",
      examTrapBn:
        "‘গৃহীত’ (৪ নভেম্বর) ও ‘কার্যকর’ (১৬ ডিসেম্বর) তারিখ দুটি ভর্তি পরীক্ষায় প্রায়ই গুলিয়ে দিতে চায়।",
      examTrapEn:
        "High-frequency trap: do not confuse adoption date (4 Nov 1972) with effective date (16 Dec 1972).",
      sourceYear: "DU B 2024-25",
      difficulty: Difficulty.MEDIUM,
    },
    {
      id: "seed-q-15",
      subjectId: "seed-sub-dub-bangla",
      chapterId: "seed-chap-ban-samas",
      questionTextBn: "‘সিংহাসন’ কোন সমাসের উদাহরণ?",
      questionTextEn: "Which Samas (compound) is 'সিংহাসন' an example of?",
      optionABn: "দ্বন্দ্ব সমাস",
      optionAEn: "Dvandva Samas",
      optionBBn: "তৎপুরুষ সমাস",
      optionBEn: "Tatpurusha Samas",
      optionCBn: "বহুব্রীহি সমাস",
      optionCEn: "Bahuvrihi Samas",
      optionDBn: "মধ্যপদলোপী কর্মধারয় সমাস",
      optionDEn: "Madhyapadalopi Karmadharaya Samas",
      correctOption: OptionKey.D,
      explanationBn:
        "‘সিংহ চিহ্নিত আসন = সিংহাসন’—ব্যাসবাক্যের মাঝের ‘চিহ্নিত’ পদটি লোপ পাওয়ায় এটি মধ্যপদলোপী কর্মধারয় সমাস।",
      explanationEn:
        "In 'সিংহ চিহ্নিত আসন' (a throne marked with a lion), the middle word 'চিহ্নিত' is dropped—making it Madhyapadalopi Karmadharaya.",
      examTrapBn:
        "‘সিংহের আসন’ ধরে ষষ্ঠী তৎপুরুষ দাগানো একটি প্রচলিত ভুল।",
      examTrapEn:
        "Do not misread it as 'lion's seat' (Tatpurusha); it means a throne marked with a lion emblem.",
      sourceYear: "DU B 2023-24",
      difficulty: Difficulty.MEDIUM,
    },
  ];

  for (const q of questionDefs) {
    await prisma.question.upsert({
      where: { id: q.id },
      update: {
        subjectId: q.subjectId,
        chapterId: q.chapterId,
        questionTextBn: q.questionTextBn,
        questionTextEn: q.questionTextEn,
        optionABn: q.optionABn,
        optionAEn: q.optionAEn,
        optionBBn: q.optionBBn,
        optionBEn: q.optionBEn,
        optionCBn: q.optionCBn,
        optionCEn: q.optionCEn,
        optionDBn: q.optionDBn,
        optionDEn: q.optionDEn,
        correctOption: q.correctOption,
        explanationBn: q.explanationBn,
        explanationEn: q.explanationEn,
        examTrapBn: q.examTrapBn,
        examTrapEn: q.examTrapEn,
        sourceYear: q.sourceYear,
        difficulty: q.difficulty,
      },
      create: q,
    });
  }

  // 6. 1 Free Published Mock Exam (GST C Unit, 10 bilingual questions)
  const freeExam = await prisma.exam.upsert({
    where: { id: "seed-exam-gst-c-free-01" },
    update: {
      unitId: gstC.id,
      titleBn: "GST সি ইউনিট — ফ্রি ডায়াগনস্টিক মক ০১",
      titleEn: "GST C Unit — Free Diagnostic Mock 01",
      totalQuestions: 10,
      durationMinutes: 10,
      negativeMark: 0.25,
      passMark: 4.0,
      isFree: true,
      status: ExamStatus.PUBLISHED,
    },
    create: {
      id: "seed-exam-gst-c-free-01",
      unitId: gstC.id,
      titleBn: "GST সি ইউনিট — ফ্রি ডায়াগনস্টিক মক ০১",
      titleEn: "GST C Unit — Free Diagnostic Mock 01",
      totalQuestions: 10,
      durationMinutes: 10,
      negativeMark: 0.25,
      passMark: 4.0,
      isFree: true,
      status: ExamStatus.PUBLISHED,
    },
  });

  const gstCQuestionIds = questionDefs.slice(0, 10).map((q) => q.id);
  for (let i = 0; i < gstCQuestionIds.length; i++) {
    const questionId = gstCQuestionIds[i];
    const position = i + 1;
    await prisma.examQuestion.upsert({
      where: {
        examId_questionId: {
          examId: freeExam.id,
          questionId,
        },
      },
      update: { position },
      create: {
        examId: freeExam.id,
        questionId,
        position,
      },
    });
  }

  console.log(
    `Seeded base catalog: admin=${admin.email}, student=${student.email}, units=3, subjects=${subjectDefs.length}, chapters=${chapterDefs.length}, questions=${questionDefs.length}, freeExam=${freeExam.id}`
  );

  // 7. Seed 45 additional verified 5-year questions (2020-21 to 2024-25) => 60 total
  for (const q of FIVE_YEAR_QUESTIONS) {
    await prisma.question.upsert({
      where: { id: q.id },
      update: {
        subjectId: q.subjectId,
        chapterId: q.chapterId,
        questionTextBn: q.questionTextBn,
        questionTextEn: q.questionTextEn,
        optionABn: q.optionABn,
        optionAEn: q.optionAEn,
        optionBBn: q.optionBBn,
        optionBEn: q.optionBEn,
        optionCBn: q.optionCBn,
        optionCEn: q.optionCEn,
        optionDBn: q.optionDBn,
        optionDEn: q.optionDEn,
        correctOption: q.correctOption,
        explanationBn: q.explanationBn,
        explanationEn: q.explanationEn,
        examTrapBn: q.examTrapBn,
        examTrapEn: q.examTrapEn,
        sourceYear: q.sourceYear,
        difficulty: q.difficulty,
      },
      create: q,
    });
  }

  // Helper to attach ordered question lists idempotently
  const attachQuestions = async (examId: string, qIds: string[]) => {
    for (let i = 0; i < qIds.length; i++) {
      const questionId = qIds[i];
      const position = i + 1;
      await prisma.examQuestion.upsert({
        where: { examId_questionId: { examId, questionId } },
        update: { position },
        create: { examId, questionId, position },
      });
    }
  };

  // 8. Paid Full Commerce Mock Exam (20 questions across 5 years)
  const paidExam = await prisma.exam.upsert({
    where: { id: "seed-exam-gst-c-pro-01" },
    update: {
      unitId: gstC.id,
      titleBn: "GST সি ইউনিট — ৫ বছরের পূর্ণাঙ্গ প্রো মক ০২",
      titleEn: "GST C Unit — 5-Year Pro Mock 02",
      totalQuestions: 20,
      durationMinutes: 20,
      negativeMark: 0.25,
      passMark: 8.0,
      isFree: false,
      status: ExamStatus.PUBLISHED,
    },
    create: {
      id: "seed-exam-gst-c-pro-01",
      unitId: gstC.id,
      titleBn: "GST সি ইউনিট — ৫ বছরের পূর্ণাঙ্গ প্রো মক ০২",
      titleEn: "GST C Unit — 5-Year Pro Mock 02",
      totalQuestions: 20,
      durationMinutes: 20,
      negativeMark: 0.25,
      passMark: 8.0,
      isFree: false,
      status: ExamStatus.PUBLISHED,
    },
  });

  const allGstCIds = [
    ...gstCQuestionIds,
    ...FIVE_YEAR_QUESTIONS.filter((q) => q.subjectId.startsWith("seed-sub-gstc-")).map(
      (q) => q.id
    ),
  ];
  await attachQuestions(paidExam.id, allGstCIds);

  // 9. DU A Science Mock Exam (20 questions across 5 years)
  const duAExam = await prisma.exam.upsert({
    where: { id: "seed-exam-du-a-free-01" },
    update: {
      unitId: duA.id,
      titleBn: "ঢাবি ক ইউনিট — বিজ্ঞান ৫ বছরের মক টেস্ট ০১",
      titleEn: "DU A Unit — Science 5-Year Mock 01",
      totalQuestions: 20,
      durationMinutes: 20,
      negativeMark: 0.25,
      passMark: 8.0,
      isFree: true,
      status: ExamStatus.PUBLISHED,
    },
    create: {
      id: "seed-exam-du-a-free-01",
      unitId: duA.id,
      titleBn: "ঢাবি ক ইউনিট — বিজ্ঞান ৫ বছরের মক টেস্ট ০১",
      titleEn: "DU A Unit — Science 5-Year Mock 01",
      totalQuestions: 20,
      durationMinutes: 20,
      negativeMark: 0.25,
      passMark: 8.0,
      isFree: true,
      status: ExamStatus.PUBLISHED,
    },
  });

  const allDuAIds = [
    "seed-q-11",
    "seed-q-12",
    "seed-q-13",
    ...FIVE_YEAR_QUESTIONS.filter((q) => q.subjectId.startsWith("seed-sub-dua-")).map(
      (q) => q.id
    ),
  ];
  await attachQuestions(duAExam.id, allDuAIds);

  // 10. DU B Arts Mock Exam (20 questions across 5 years)
  const duBExam = await prisma.exam.upsert({
    where: { id: "seed-exam-du-b-free-01" },
    update: {
      unitId: duB.id,
      titleBn: "ঢাবি খ ইউনিট — মানবিক ৫ বছরের মক টেস্ট ০১",
      titleEn: "DU B Unit — Arts 5-Year Mock 01",
      totalQuestions: 20,
      durationMinutes: 20,
      negativeMark: 0.25,
      passMark: 8.0,
      isFree: true,
      status: ExamStatus.PUBLISHED,
    },
    create: {
      id: "seed-exam-du-b-free-01",
      unitId: duB.id,
      titleBn: "ঢাবি খ ইউনিট — মানবিক ৫ বছরের মক টেস্ট ০১",
      titleEn: "DU B Unit — Arts 5-Year Mock 01",
      totalQuestions: 20,
      durationMinutes: 20,
      negativeMark: 0.25,
      passMark: 8.0,
      isFree: true,
      status: ExamStatus.PUBLISHED,
    },
  });

  const allDuBIds = [
    "seed-q-14",
    "seed-q-15",
    ...FIVE_YEAR_QUESTIONS.filter((q) => q.subjectId.startsWith("seed-sub-dub-")).map(
      (q) => q.id
    ),
  ];
  await attachQuestions(duBExam.id, allDuBIds);

  // 11. Active Subscription Plans (৳99 Monthly Pass + ৳299 4-Month Season Pass)
  const monthlyPlan = await prisma.plan.upsert({
    where: { slug: "monthly-pass" },
    update: {
      nameBn: "মাসিক প্রো পাস",
      nameEn: "Monthly Pro Pass",
      descriptionBn:
        "৩০ দিনের জন্য সকল প্রিমিয়াম মক টেস্ট এবং প্রতিটি প্রশ্নের AI ব্যাখ্যা, শর্টকাট ও পরীক্ষার ফাঁদ সতর্কতা আনলক করুন।",
      descriptionEn:
        "Unlock all premium mocks plus AI explanations, shortcuts, and exam-trap warnings for 30 days.",
      priceBdt: 99,
      durationDays: 30,
      isActive: true,
    },
    create: {
      id: "seed-plan-monthly",
      slug: "monthly-pass",
      nameBn: "মাসিক প্রো পাস",
      nameEn: "Monthly Pro Pass",
      descriptionBn:
        "৩০ দিনের জন্য সকল প্রিমিয়াম মক টেস্ট এবং প্রতিটি প্রশ্নের AI ব্যাখ্যা, শর্টকাট ও পরীক্ষার ফাঁদ সতর্কতা আনলক করুন।",
      descriptionEn:
        "Unlock all premium mocks plus AI explanations, shortcuts, and exam-trap warnings for 30 days.",
      priceBdt: 99,
      durationDays: 30,
      isActive: true,
    },
  });

  const seasonPlan = await prisma.plan.upsert({
    where: { slug: "admission-season-pass" },
    update: {
      nameBn: "ভর্তি সিজন পাস",
      nameEn: "Admission Season Pass",
      descriptionBn:
        "১২০ দিনের পূর্ণ ভর্তি প্রস্তুতি — মাসিক পাসের চেয়ে ৯৭ টাকা সাশ্রয়! সকল ইউনিটের প্রিমিয়াম মক ও AI ব্যাখ্যা।",
      descriptionEn:
        "120 days of full admission prep — save BDT 97 vs 4 monthly renewals! Unlimited premium mocks & AI explanations.",
      priceBdt: 299,
      durationDays: 120,
      isActive: true,
    },
    create: {
      id: "seed-plan-season",
      slug: "admission-season-pass",
      nameBn: "ভর্তি সিজন পাস",
      nameEn: "Admission Season Pass",
      descriptionBn:
        "১২০ দিনের পূর্ণ ভর্তি প্রস্তুতি — মাসিক পাসের চেয়ে ৯৭ টাকা সাশ্রয়! সকল ইউনিটের প্রিমিয়াম মক ও AI ব্যাখ্যা।",
      descriptionEn:
        "120 days of full admission prep — save BDT 97 vs 4 monthly renewals! Unlimited premium mocks & AI explanations.",
      priceBdt: 299,
      durationDays: 120,
      isActive: true,
    },
  });

  console.log(
    `Seeded 5-year bank & plans: totalQuestions=${questionDefs.length + FIVE_YEAR_QUESTIONS.length}, exams=[freeGstC, proGstC, duA, duB], plans=[${monthlyPlan.slug}:${monthlyPlan.priceBdt}, ${seasonPlan.slug}:${seasonPlan.priceBdt}]`
  );

  // 12. Ensure all 7 universities (GST, DU, RU, CU, JU, HSTU, BUP) exist for every stream
  const universityGroups = [
    { code: "GST", bn: "গুচ্ছ (GST)", en: "GST Cluster" },
    { code: "DU", bn: "ঢাবি (DU)", en: "DU" },
    { code: "RU", bn: "রাবি (RU)", en: "RU" },
    { code: "CU", bn: "চবি (CU)", en: "CU" },
    { code: "JU", bn: "জাবি (JU)", en: "JU" },
    { code: "HSTU", bn: "হাবিপ্রবি (HSTU)", en: "HSTU" },
    { code: "BUP", bn: "বিইউপি (BUP)", en: "BUP" },
  ] as const;

  const streamMeta = [
    { stream: Stream.COMMERCE, unitCode: "C", bn: "বাণিজ্য", en: "Commerce" },
    { stream: Stream.SCIENCE, unitCode: "A", bn: "বিজ্ঞান", en: "Science" },
    { stream: Stream.ARTS, unitCode: "B", bn: "মানবিক", en: "Arts" },
  ] as const;

  for (const uni of universityGroups) {
    for (const sm of streamMeta) {
      const slug = `${uni.code.toLowerCase()}-${sm.unitCode.toLowerCase()}-unit`;
      await prisma.unit.upsert({
        where: { slug },
        update: {
          universityGroup: uni.code,
          stream: sm.stream,
        },
        create: {
          slug,
          nameBn: `${uni.bn} ${sm.unitCode} ইউনিট — ${sm.bn}`,
          nameEn: `${uni.en} ${sm.unitCode} Unit — ${sm.en}`,
          universityGroup: uni.code,
          stream: sm.stream,
        },
      });
    }
  }

  // 13. Backfill examYear on existing questions via 1 fast SQL statement
  await prisma.$executeRawUnsafe(`
    UPDATE questions
    SET exam_year = CAST(substring(source_year FROM '20[0-9]{2}') AS INTEGER)
    WHERE exam_year IS NULL
      AND source_year ~ '20[0-9]{2}';
  `);

  // 14. Batch-insert 500 verified GST C Commerce questions (2021-2025 × 100 MCQ) in 1 fast call
  const gst500 = generateGstC500Questions();
  const inserted = await prisma.question.createMany({
    data: gst500,
    skipDuplicates: true,
  });

  console.log(
    `Seeded 7x3 university units & GST C 500-question 5-year bank (inserted=${inserted.count}, totalBatch=${gst500.length}).`
  );
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
