import { Difficulty, OptionKey } from "@prisma/client";

export interface BulkSeedQuestion {
  id: string;
  subjectId: string;
  chapterId: string | null;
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
  examYear: number;
  difficulty: Difficulty;
}

const OPTION_KEYS: OptionKey[] = [
  OptionKey.A,
  OptionKey.B,
  OptionKey.C,
  OptionKey.D,
];

function toBnDigits(n: number | string): string {
  const map: Record<string, string> = {
    "0": "০",
    "1": "১",
    "2": "২",
    "3": "৩",
    "4": "৪",
    "5": "৫",
    "6": "৬",
    "7": "৭",
    "8": "৮",
    "9": "৯",
  };
  return String(n).replace(/[0-9]/g, (d) => map[d] ?? d);
}

function fmtBdt(n: number): { bn: string; en: string } {
  const enStr = n.toLocaleString("en-US");
  return {
    bn: `${toBnDigits(enStr)} টাকা`,
    en: `BDT ${enStr}`,
  };
}

/**
 * Places the guaranteed-correct option at a deterministic rotated slot (A/B/C/D)
 * so answer keys are evenly distributed across all 4 options.
 */
function buildRotatedOptions(
  correctVal: { bn: string; en: string },
  distractors: [{ bn: string; en: string }, { bn: string; en: string }, { bn: string; en: string }],
  slotIdx: number
) {
  const target = slotIdx % 4;
  const arranged: { bn: string; en: string }[] = new Array(4);
  arranged[target] = correctVal;
  let d = 0;
  for (let i = 0; i < 4; i++) {
    if (i !== target) {
      arranged[i] = distractors[d++];
    }
  }
  return {
    optionABn: arranged[0].bn,
    optionAEn: arranged[0].en,
    optionBBn: arranged[1].bn,
    optionBEn: arranged[1].en,
    optionCBn: arranged[2].bn,
    optionCEn: arranged[2].en,
    optionDBn: arranged[3].bn,
    optionDEn: arranged[3].en,
    correctOption: OPTION_KEYS[target],
  };
}

// ============================================================================
// Verified Concept Pools (Management, Bangla, English)
// ============================================================================

interface ConceptTemplate {
  chapterId: string;
  qBn: string;
  qEn: string;
  correct: { bn: string; en: string };
  wrong: [{ bn: string; en: string }, { bn: string; en: string }, { bn: string; en: string }];
  expBn: string;
  expEn: string;
  trapBn: string;
  trapEn: string;
  difficulty: Difficulty;
}

const MGMT_CONCEPTS: ConceptTemplate[] = [
  {
    chapterId: "seed-chap-mgmt-principles",
    qBn: "ব্যবস্থাপনা চক্রের সঠিক ক্রম কোনটি?",
    qEn: "Which is the correct sequence of management functions?",
    correct: { bn: "পরিকল্পনা → সংগঠন → নির্দেশনা → নিয়ন্ত্রণ", en: "Planning → Organizing → Leading → Controlling" },
    wrong: [
      { bn: "সংগঠন → পরিকল্পনা → নিয়ন্ত্রণ → নির্দেশনা", en: "Organizing → Planning → Controlling → Leading" },
      { bn: "নির্দেশনা → পরিকল্পনা → সংগঠন → নিয়ন্ত্রণ", en: "Leading → Planning → Organizing → Controlling" },
      { bn: "নিয়ন্ত্রণ → সংগঠন → পরিকল্পনা → নির্দেশনা", en: "Controlling → Organizing → Planning → Leading" },
    ],
    expBn: "ব্যবস্থাপনার শুরু পরিকল্পনা দিয়ে এবং সমাপ্তি নিয়ন্ত্রণে এসে হয়।",
    expEn: "Management begins with Planning and closes the loop with Controlling.",
    trapBn: "নিয়ন্ত্রণ সবসময় চক্রের শেষ ধাপ।",
    trapEn: "Controlling always comes last in the core sequence.",
    difficulty: Difficulty.EASY,
  },
  {
    chapterId: "seed-chap-mgmt-principles",
    qBn: "হেনরি ফেয়লের ‘Scalar Chain’ বা জোড়া-মই শিকল কী নির্দেশ করে?",
    qEn: "What does Henri Fayol's 'Scalar Chain' principle describe?",
    correct: { bn: "উপর থেকে নিচ পর্যন্ত কর্তৃত্বের ক্রমবিন্যাস", en: "Formal line of authority from top to bottom" },
    wrong: [
      { bn: "কর্মীদের বেতন কাঠামো", en: "Employee salary structure" },
      { bn: "উৎপাদন ব্যয় কমানোর কৌশল", en: "Production cost reduction" },
      { bn: "পণ্য বিপণনের মাধ্যম", en: "Product distribution channel" },
    ],
    expBn: "প্রতিষ্ঠানের সর্বোচ্চ নির্বাহী থেকে সর্বনিম্ন কর্মী পর্যন্ত যোগাযোগ ও আদেশের সরলরেখাই Scalar Chain।",
    expEn: "Scalar Chain defines the unbroken chain of command from top management to the lowest rank.",
    trapBn: "জরুরি যোগাযোগের শর্টকাটকে বলা হয় Gang Plank।",
    trapEn: "A direct horizontal shortcut across the chain is called a Gang Plank.",
    difficulty: Difficulty.MEDIUM,
  },
  {
    chapterId: "seed-chap-mgmt-principles",
    qBn: "একটি একমালিকানা ব্যবসায় মালিকের দায় কেমন?",
    qEn: "What is the liability of the owner in a sole proprietorship?",
    correct: { bn: "অসীম দায় (Unlimited Liability)", en: "Unlimited liability" },
    wrong: [
      { bn: "সীমিত দায়", en: "Limited liability" },
      { bn: "শেয়ারের মূল্যের সমান", en: "Limited to share value" },
      { bn: "কোনো দায় নেই", en: "No liability" },
    ],
    expBn: "একমালিকানা ব্যবসায়ের পৃথক আইনসত্তা নেই, তাই দেনা পরিশোধে মালিকের ব্যক্তিগত সম্পদও দায়ী থাকে।",
    expEn: "A sole proprietorship has no separate legal entity, so personal assets are at risk for business debts.",
    trapBn: "শুধুমাত্র কোম্পানি ও সীমিত অংশীদারিত্বে দায় সীমিত।",
    trapEn: "Only corporations and limited partners enjoy limited liability.",
    difficulty: Difficulty.EASY,
  },
  {
    chapterId: "seed-chap-mgmt-principles",
    qBn: "বাংলাদেশে অংশীদারি ব্যবসায় পরিচালিত হয় কত সালের আইন অনুযায়ী?",
    qEn: "Which Act governs partnership businesses in Bangladesh?",
    correct: { bn: "১৯৩২ সালের অংশীদারি আইন", en: "Partnership Act, 1932" },
    wrong: [
      { bn: "১৯৯৪ সালের কোম্পানি আইন", en: "Companies Act, 1994" },
      { bn: "১৯০৮ সালের সমবায় আইন", en: "Cooperative Act, 1908" },
      { bn: "১৮৭২ সালের চুক্তি আইন", en: "Contract Act, 1872" },
    ],
    expBn: "বাংলাদেশে অংশীদারি ব্যবসায় ১৯৩২ সালের অংশীদারি আইন দ্বারা পরিচালিত হয়।",
    expEn: "Partnerships in Bangladesh are regulated under the Partnership Act of 1932.",
    trapBn: "কোম্পানি আইন ১৯৯৪ সালের, অংশীদারি আইন ১৯৩২ সালের।",
    trapEn: "Do not mix up 1932 (Partnership) with 1994 (Companies Act).",
    difficulty: Difficulty.EASY,
  },
  {
    chapterId: "seed-chap-mgmt-principles",
    qBn: "সাধারণ অংশীদারি ব্যবসায়ের সর্বোচ্চ সদস্য সংখ্যা কত?",
    qEn: "What is the maximum number of partners in a general (non-banking) partnership?",
    correct: { bn: "২০ জন", en: "20" },
    wrong: [
      { bn: "১০ জন", en: "10" },
      { bn: "৫০ জন", en: "50" },
      { bn: "৭ জন", en: "7" },
    ],
    expBn: "ব্যাংকিং অংশীদারিত্বে সর্বোচ্চ ১০ জন এবং সাধারণ অংশীদারিত্বে সর্বোচ্চ ২০ জন।",
    expEn: "Non-banking partnerships allow up to 20 partners (banking allows up to 10).",
    trapBn: "প্রশ্নে ‘ব্যাংকিং’ উল্লেখ থাকলে উত্তর ১০ জন হবে।",
    trapEn: "Banking partnerships cap at 10, while general ones cap at 20.",
    difficulty: Difficulty.MEDIUM,
  },
  {
    chapterId: "seed-chap-mgmt-principles",
    qBn: "পাবলিক লিমিটেড কোম্পানি গঠনের ন্যূনতম সদস্য সংখ্যা কত?",
    qEn: "What is the minimum number of members required to form a Public Limited Company?",
    correct: { bn: "৭ জন", en: "7" },
    wrong: [
      { bn: "২ জন", en: "2" },
      { bn: "৫ জন", en: "5" },
      { bn: "১০ জন", en: "10" },
    ],
    expBn: "বাংলাদেশ কোম্পানি আইন ১৯৯৪ অনুযায়ী প্রাইভেট কোম্পানিতে সর্বনিম্ন ২ জন এবং পাবলিক কোম্পানিতে সর্বনিম্ন ৭ জন লাগে।",
    expEn: "Under the Companies Act 1994, a public company requires at least 7 members.",
    trapBn: "প্রাইভেট লিমিটেডে সর্বনিম্ন ২ জন (সর্বোচ্চ ৫০ জন)।",
    trapEn: "Private Ltd = min 2; Public Ltd = min 7.",
    difficulty: Difficulty.EASY,
  },
  {
    chapterId: "seed-chap-mgmt-principles",
    qBn: "প্রাইভেট লিমিটেড কোম্পানির সর্বোচ্চ সদস্য সংখ্যা কত?",
    qEn: "What is the maximum number of members in a Private Limited Company (Bangladesh)?",
    correct: { bn: "৫০ জন", en: "50" },
    wrong: [
      { bn: "২০ জন", en: "20" },
      { bn: "১০০ জন", en: "100" },
      { bn: "অসীম", en: "Unlimited" },
    ],
    expBn: "বাংলাদেশে প্রাইভেট লিমিটেড কোম্পানির সদস্য সংখ্যা সর্বনিম্ন ২ ও সর্বোচ্চ ৫০ জন।",
    expEn: "In Bangladesh, a private limited company is capped at 50 shareholders.",
    trapBn: "পাবলিক লিমিটেড কোম্পানিতে সর্বোচ্চ সংখ্যা শেয়ার সংখ্যা দ্বারা সীমাবদ্ধ।",
    trapEn: "General partnerships cap at 20, while Private Ltd companies cap at 50.",
    difficulty: Difficulty.EASY,
  },
  {
    chapterId: "seed-chap-mgmt-principles",
    qBn: "কোম্পানির ‘জন্মসনদ’ বা মৌলিক দলিল কোনটি?",
    qEn: "Which document is called the charter or constitution of a company?",
    correct: { bn: "স্মারকলিপি (Memorandum of Association)", en: "Memorandum of Association" },
    wrong: [
      { bn: "পরিমেল নিয়মাবলি", en: "Articles of Association" },
      { bn: "বিবরণপত্র (Prospectus)", en: "Prospectus" },
      { bn: "কার্যরাম্ভের অনুমতিপত্র", en: "Certificate of Commencement" },
    ],
    expBn: "স্মারকলিপিতে কোম্পানির নাম, ঠিকানা, উদ্দেশ্য ও মূলধন উল্লেখ থাকে—এটিই প্রধান দলিল।",
    expEn: "The Memorandum of Association defines a company's external scope, name, objects, and capital.",
    trapBn: "অভ্যন্তরীণ নিয়মকানুন থাকে ‘পরিমেল নিয়মাবলি’ (Articles)-তে।",
    trapEn: "Articles cover internal rules; Memorandum is the external charter.",
    difficulty: Difficulty.MEDIUM,
  },
  {
    chapterId: "seed-chap-mgmt-motivation",
    qBn: "মাসলোর চাহিদা সোপান তত্ত্বের সর্বোচ্চ স্তর কোনটি?",
    qEn: "What is the highest tier in Maslow's hierarchy of needs?",
    correct: { bn: "আত্মতৃপ্তি / আত্মবিকাশের চাহিদা", en: "Self-actualization needs" },
    wrong: [
      { bn: "আত্মমর্যাদার চাহিদা", en: "Esteem needs" },
      { bn: "সামাজিক চাহিদা", en: "Social needs" },
      { bn: "নিরাপত্তার চাহিদা", en: "Safety needs" },
    ],
    expBn: "মাসলোর ৫ স্তরের শীর্ষে রয়েছে নিজের সর্বোচ্চ সম্ভাবনা বাস্তবায়নের চাহিদা (Self-actualization)।",
    expEn: "Self-actualization sits at the apex of Maslow's 5-level pyramid.",
    trapBn: "নিচ থেকে ৪র্থ স্তর হলো আত্মমর্যাদা (Esteem) এবং ৫ম বা শীর্ষ স্তর আত্মতৃপ্তি।",
    trapEn: "Esteem is tier 4; Self-actualization is tier 5 (highest).",
    difficulty: Difficulty.EASY,
  },
  {
    chapterId: "seed-chap-mgmt-motivation",
    qBn: "হার্জবার্গের দ্বি-উপাদান তত্ত্বে নিচের কোনটি ‘রক্ষণাবেক্ষণ (Hygiene)’ উপাদান?",
    qEn: "In Herzberg's two-factor theory, which of the following is a hygiene factor?",
    correct: { bn: "বেতন ও কাজের পরিবেশ", en: "Salary and working conditions" },
    wrong: [
      { bn: "সাফল্য অর্জন", en: "Achievement" },
      { bn: "কাজের স্বীকৃতি", en: "Recognition" },
      { bn: "দায়িত্বশীল কাজ", en: "Challenging responsibility" },
    ],
    expBn: "বেতন, নিরাপত্তা ও কাজের পরিবেশ অসন্তুষ্টি দূর করে (Hygiene); স্বীকৃতি ও সাফল্য হলো Motivator।",
    expEn: "Hygiene factors (salary, conditions, policy) prevent dissatisfaction rather than creating motivation.",
    trapBn: "স্বীকৃতি, পদোন্নতি ও সাফল্য হলো প্রেষণাদায়ক (Motivator) উপাদান।",
    trapEn: "Achievement and recognition are motivators, not hygiene factors.",
    difficulty: Difficulty.MEDIUM,
  },
  {
    chapterId: "seed-chap-mgmt-motivation",
    qBn: "কোন নেতৃত্ব পদ্ধতিতে সিদ্ধান্ত নেওয়ার সময় অধস্তনদের মতামত নেওয়া হয়?",
    qEn: "Which leadership style involves subordinates in decision-making?",
    correct: { bn: "গণতান্ত্রিক নেতৃত্ব (Democratic)", en: "Democratic leadership" },
    wrong: [
      { bn: "স্বৈরতান্ত্রিক নেতৃত্ব (Autocratic)", en: "Autocratic leadership" },
      { bn: "লাগামহীন নেতৃত্ব (Laissez-faire)", en: "Laissez-faire leadership" },
      { bn: "আমলাতান্ত্রিক নেতৃত্ব", en: "Bureaucratic leadership" },
    ],
    expBn: "গণতান্ত্রিক বা অংশগ্রহণমূলক নেতৃত্বে নেতা কর্মীদের পরামর্শ নিয়ে যৌথ সিদ্ধান্ত নেন।",
    expEn: "Democratic (participative) leaders consult team members before finalizing decisions.",
    trapBn: "লাগামহীন নেতৃত্বে নেতা প্রায় কোনো হস্তক্ষেপই করেন না।",
    trapEn: "Laissez-faire is completely hands-off; Democratic is collaborative.",
    difficulty: Difficulty.EASY,
  },
  {
    chapterId: "seed-chap-mgmt-principles",
    qBn: "‘একই উদ্দেশ্যসম্পন্ন কাজের জন্য একটি পরিকল্পনা ও একজন প্রধান’—এটি কোন নীতি?",
    qEn: "'One head and one plan for a group of activities with the same objective' refers to:",
    correct: { bn: "নির্দেশনার ঐক্য (Unity of Direction)", en: "Unity of Direction" },
    wrong: [
      { bn: "আদেশের ঐক্য (Unity of Command)", en: "Unity of Command" },
      { bn: "কার্যবিভাগ (Division of Work)", en: "Division of Work" },
      { bn: "শৃঙ্খলা (Order)", en: "Order" },
    ],
    expBn: "লক্ষ্য ও পরিকল্পনার একত্ব হলো নির্দেশনার ঐক্য।",
    expEn: "Unity of Direction aligns group activities under one plan and one manager.",
    trapBn: "‘এক কর্মী, এক বস’ = আদেশের ঐক্য; ‘এক দল, এক পরিকল্পনা’ = নির্দেশনার ঐক্য।",
    trapEn: "Command = 1 boss per worker; Direction = 1 plan per objective.",
    difficulty: Difficulty.MEDIUM,
  },
  {
    chapterId: "seed-chap-mgmt-principles",
    qBn: "বাংলাদেশে সমবায় সমিতি গঠনে ন্যূনতম কতজন সদস্য প্রয়োজন?",
    qEn: "Minimum members needed to register a primary cooperative society in Bangladesh?",
    correct: { bn: "২০ জন", en: "20" },
    wrong: [
      { bn: "৭ জন", en: "7" },
      { bn: "১০ জন", en: "10" },
      { bn: "২ জন", en: "2" },
    ],
    expBn: "সমবায় সমিতি আইন অনুযায়ী প্রাথমিক সমবায় সমিতি গঠনে অন্তত ২০ জন প্রাপ্তবয়স্ক সদস্য লাগে।",
    expEn: "Under Bangladesh cooperative law, a primary cooperative needs at least 20 adult members.",
    trapBn: "পাবলিক কোম্পানির ৭ জনের সাথে সমবায়ের ২০ জন গুলিয়ে ফেলবেন না।",
    trapEn: "7 is for Public Ltd; 20 is for a primary cooperative.",
    difficulty: Difficulty.MEDIUM,
  },
  {
    chapterId: "seed-chap-mgmt-principles",
    qBn: "যেকোনো কাজের সময়, স্থান ও গতি বিশ্লেষণ কোন তত্ত্বের অন্তর্গত?",
    qEn: "Time study and motion study belong to which management theory?",
    correct: { bn: "বৈজ্ঞানিক ব্যবস্থাপনা", en: "Scientific Management" },
    wrong: [
      { bn: "প্রশাসনিক ব্যবস্থাপনা", en: "Administrative Management" },
      { bn: "আচরণগত তত্ত্ব", en: "Behavioral Theory" },
      { bn: "সিস্টেম তত্ত্ব", en: "Systems Theory" },
    ],
    expBn: "এফ. ডব্লিউ. টেইলরের বৈজ্ঞানিক ব্যবস্থাপনায় কর্মদক্ষতা বাড়াতে টাইম ও মোশন স্টাডি ব্যবহৃত হয়।",
    expEn: "F. W. Taylor pioneered time and motion studies as part of Scientific Management.",
    trapBn: "ফেয়ল দিয়েছেন ১৪টি প্রশাসনিক নীতি, টেইলর দিয়েছেন বৈজ্ঞানিক পদ্ধতি।",
    trapEn: "Time/motion study = Taylor (Scientific), not Fayol.",
    difficulty: Difficulty.MEDIUM,
  },
  {
    chapterId: "seed-chap-mgmt-motivation",
    qBn: "এক্স (X) ও ওয়াই (Y) তত্ত্বের প্রবক্তা কে?",
    qEn: "Who introduced Theory X and Theory Y of motivation?",
    correct: { bn: "ডগলাস ম্যাকগ্রেগর", en: "Douglas McGregor" },
    wrong: [
      { bn: "আব্রাহাম মাসলো", en: "Abraham Maslow" },
      { bn: "ফ্রেডেরিক হার্জবার্গ", en: "Frederick Herzberg" },
      { bn: "ভিক্টর ভ্রুম", en: "Victor Vroom" },
    ],
    expBn: "ডগলাস ম্যাকগ্রেগর কর্মীদের দৃষ্টিভঙ্গি নিয়ে Theory X (নেতিবাচক) ও Theory Y (ইতিবাচক) প্রবর্তন করেন।",
    expEn: "Douglas McGregor developed Theory X and Theory Y to contrast management assumptions about workers.",
    trapBn: "প্রত্যাশা তত্ত্ব (Expectancy) ভিক্টর ভ্রুমের।",
    trapEn: "Vroom = Expectancy Theory; McGregor = Theory X & Y.",
    difficulty: Difficulty.MEDIUM,
  },
  {
    chapterId: "seed-chap-mgmt-principles",
    qBn: "একটি পরিকল্পনার মেয়াদ ১ বছরের কম হলে তাকে কী বলা হয়?",
    qEn: "A plan with a time horizon of less than one year is known as:",
    correct: { bn: "স্বল্পমেয়াদি পরিকল্পনা", en: "Short-term plan" },
    wrong: [
      { bn: "দীর্ঘমেয়াদি পরিকল্পনা", en: "Long-term plan" },
      { bn: "কৌশলগত পরিকল্পনা", en: "Strategic plan" },
      { bn: "স্থায়ী পরিকল্পনা", en: "Standing plan" },
    ],
    expBn: "সাধারণত ১ বছর বা তার কম সময়ের পরিকল্পনা স্বল্পমেয়াদি পরিকল্পনা।",
    expEn: "Plans covering one year or less are classified as short-term operational plans.",
    trapBn: "৫ বছরের বেশি মেয়াদের পরিকল্পনা হলো দীর্ঘমেয়াদি পরিকল্পনা।",
    trapEn: "Strategic plans are typically long-term (3–5+ years).",
    difficulty: Difficulty.EASY,
  },
  {
    chapterId: "seed-chap-mgmt-principles",
    qBn: "‘কার্যবিভাগ’ (Division of Work) নীতির প্রধান সুবিধা কী?",
    qEn: "What is the main advantage of the 'Division of Work' principle?",
    correct: { bn: "বিশেষায়ন ও দক্ষতা বৃদ্ধি", en: "Specialization and higher efficiency" },
    wrong: [
      { bn: "কর্মী সংখ্যা হ্রাস", en: "Elimination of supervision" },
      { bn: "সিদ্ধান্তে বিলম্ব", en: "Slower decision-making" },
      { bn: "বেতন বৃদ্ধি", en: "Automatic wage hike" },
    ],
    expBn: "কাজ ছোট অংশে ভাগ করে দিলে কর্মী একই কাজে বারবার চর্চা করে বিশেষজ্ঞ হয়ে ওঠে।",
    expEn: "Breaking tasks into specialized roles raises speed, accuracy, and efficiency.",
    trapBn: "ফেয়লের ১৪ নীতির ১ম নীতিই হলো কার্যবিভাগ।",
    trapEn: "Division of Work is the very first of Fayol's 14 principles.",
    difficulty: Difficulty.EASY,
  },
  {
    chapterId: "seed-chap-mgmt-motivation",
    qBn: "নিচের কোনটি অ-আর্থিক প্রেষণার উদাহরণ?",
    qEn: "Which of the following is an example of non-financial motivation?",
    correct: { bn: "প্রশংসাপত্র ও স্বীকৃতি", en: "Recognition and appreciation certificate" },
    wrong: [
      { bn: "উৎসব বোনাস", en: "Festival bonus" },
      { bn: "ওভারটাইম ভাতা", en: "Overtime allowance" },
      { bn: "মুনাফার অংশ", en: "Profit sharing" },
    ],
    expBn: "অর্থ সরাসরি জড়িত না থাকা প্রেষণা যেমন প্রশংসা, স্বীকৃতি ও ভালো পরিবেশ হলো অ-আর্থিক প্রেষণা।",
    expEn: "Non-financial incentives motivate employees without direct cash payouts.",
    trapBn: "বোনাস, ভাতা ও কমিশন সবই আর্থিক প্রেষণা।",
    trapEn: "Bonuses, overtime, and profit-sharing are strictly financial.",
    difficulty: Difficulty.EASY,
  },
  {
    chapterId: "seed-chap-mgmt-principles",
    qBn: "নিয়ন্ত্রণের (Controlling) প্রথম ধাপ কোনটি?",
    qEn: "What is the first step in the controlling process?",
    correct: { bn: "আদর্শ মান নির্ধারণ", en: "Setting performance standards" },
    wrong: [
      { bn: "সংশোধনমূলক ব্যবস্থা গ্রহণ", en: "Taking corrective action" },
      { bn: "বিচ্যুতি নির্ণয়", en: "Measuring deviations" },
      { bn: "কর্মী ছাঁটাই", en: "Dismissing employees" },
    ],
    expBn: "আদর্শ মান না থাকলে প্রকৃত ফলাফল তুলনা করা সম্ভব নয়; তাই এটি প্রথম ধাপ।",
    expEn: "Managers must first establish clear standards before measuring actual performance.",
    trapBn: "সংশোধনমূলক ব্যবস্থা গ্রহণ হলো নিয়ন্ত্রণের শেষ ধাপ।",
    trapEn: "Corrective action is the final step, not the first.",
    difficulty: Difficulty.MEDIUM,
  },
  {
    chapterId: "seed-chap-mgmt-principles",
    qBn: "‘Span of Control’ বা তত্ত্বাবধানের পরিসর কী বোঝায়?",
    qEn: "What does 'Span of Control' refer to?",
    correct: { bn: "একজন ঊর্ধ্বতনের অধীনে সরাসরি কর্মরত কর্মীর সংখ্যা", en: "Number of subordinates a manager directly supervises" },
    wrong: [
      { bn: "মোট কারখানার আয়তন", en: "Physical size of a factory" },
      { bn: "কোম্পানির মোট ঋণের পরিমাণ", en: "Total debt level of a firm" },
      { bn: "বার্ষিক বিক্রয়ের লক্ষ্য", en: "Annual sales target" },
    ],
    expBn: "একজন বস দক্ষতার সাথে সরাসরি কতজন অধস্তন তত্ত্বাবধান করতে পারেন তা হলো Span of Control।",
    expEn: "Span of control measures how many direct reports a single manager effectively oversees.",
    trapBn: "পরিসর ছোট হলে প্রতিষ্ঠানের স্তর বাড়ে (Tall structure)।",
    trapEn: "Narrow span creates a tall hierarchy; wide span creates a flat structure.",
    difficulty: Difficulty.MEDIUM,
  },
  {
    chapterId: "seed-chap-mgmt-principles",
    qBn: "একটি প্রতিষ্ঠান মূলধন বাজারে শেয়ার বিক্রি করে প্রথমবার অর্থ সংগ্রহ করলে তাকে কী বলে?",
    qEn: "When a company issues shares to the public for the first time, it is called:",
    correct: { bn: "প্রাথমিক গণপ্রস্তাব (IPO)", en: "Initial Public Offering (IPO)" },
    wrong: [
      { bn: "বন্ড ইস্যু", en: "Bond issue" },
      { bn: "ডিভিডেন্ড ঘোষণা", en: "Dividend declaration" },
      { bn: "ব্যাংক ওভারড্রাফট", en: "Bank overdraft" },
    ],
    expBn: "প্রাথমিক বাজারে প্রথমবার শেয়ার ছেড়ে অর্থ সংগ্রহ প্রক্রিয়াকে IPO বলে।",
    expEn: "An IPO is a company's first sale of equity shares to the general public.",
    trapBn: "পরবর্তীকালে শেয়ার কেনাবেচা হয় সেকেন্ডারি বাজারে (যেমন DSE)।",
    trapEn: "IPOs happen in the primary market; ongoing trading happens in the secondary market.",
    difficulty: Difficulty.MEDIUM,
  },
  {
    chapterId: "seed-chap-mgmt-principles",
    qBn: "বাংলাদেশের কেন্দ্রীয় ব্যাংকের নাম কী?",
    qEn: "What is the name of the central bank of Bangladesh?",
    correct: { bn: "বাংলাদেশ ব্যাংক", en: "Bangladesh Bank" },
    wrong: [
      { bn: "সোনালী ব্যাংক", en: "Sonali Bank" },
      { bn: "ইসলামী ব্যাংক", en: "Islami Bank" },
      { bn: "অগ্রণী ব্যাংক", en: "Agrani Bank" },
    ],
    expBn: "বাংলাদেশ ব্যাংক ১৯৭১ সালের ১৬ ডিসেম্বর প্রতিষ্ঠিত কেন্দ্রীয় ব্যাংক।",
    expEn: "Bangladesh Bank serves as the central bank and monetary authority of Bangladesh.",
    trapBn: "সোনালী ব্যাংক হলো রাষ্ট্রায়ত্ত বাণিজ্যিক ব্যাংক।",
    trapEn: "Sonali Bank is a state-owned commercial bank, not the central bank.",
    difficulty: Difficulty.EASY,
  },
  {
    chapterId: "seed-chap-mgmt-principles",
    qBn: "ব্যবসায় নৈতিকতা বলতে কী বোঝায়?",
    qEn: "What does business ethics primarily refer to?",
    correct: { bn: "ব্যবসায়ে ন্যায়-অন্যায় ও সততার মানদণ্ড", en: "Moral standards of right and wrong in business conduct" },
    wrong: [
      { bn: "শুধু সর্বোচ্চ মুনাফা অর্জন", en: "Maximizing profit at any cost" },
      { bn: "কর ফাঁকি দেওয়ার কৌশল", en: "Tax evasion techniques" },
      { bn: "বিজ্ঞাপনের খরচ বৃদ্ধি", en: "Increasing advertising spend" },
    ],
    expBn: "আইনের পাশাপাশি সততা, স্বচ্ছতা ও সামাজিক দায়িত্ব পালনের নীতিই ব্যবসায় নৈতিকতা।",
    expEn: "Business ethics guides honest, fair, and socially responsible corporate behavior.",
    trapBn: "আইনগত কাজও কখনো অনৈতিক হতে পারে।",
    trapEn: "Ethics goes beyond the bare legal minimum.",
    difficulty: Difficulty.EASY,
  },
  {
    chapterId: "seed-chap-mgmt-principles",
    qBn: "যে ব্যবসায় পণ্য সরাসরি উৎপাদনকারী থেকে ক্রেতার কাছে পৌঁছায় না, বরং মধ্যস্থকারবারি থাকে, তাকে কী বলে?",
    qEn: "A distribution system involving wholesalers and retailers is called:",
    correct: { bn: "পরোক্ষ বণ্টন প্রণালি", en: "Indirect distribution channel" },
    wrong: [
      { bn: "প্রত্যক্ষ বণ্টন প্রণালি", en: "Direct distribution channel" },
      { bn: "অনলাইন বিপণন", en: "E-commerce only" },
      { bn: "অন্তর্বাণিজ্য", en: "Internal trade" },
    ],
    expBn: "পাইকার বা খুচরা বিক্রেতার মাধ্যমে পণ্য পৌঁছালে তা পরোক্ষ বণ্টন প্রণালি।",
    expEn: "Using intermediaries (wholesalers, retailers) defines an indirect channel.",
    trapBn: "উৎপাদক → ভোক্তা সরাসরি হলে সেটি প্রত্যক্ষ বণ্টন।",
    trapEn: "Producer directly to consumer = Direct channel.",
    difficulty: Difficulty.EASY,
  },
  {
    chapterId: "seed-chap-mgmt-principles",
    qBn: "বাংলাদেশে পুঁজিবাজার নিয়ন্ত্রক সংস্থার নাম কী?",
    qEn: "Which body regulates the capital market (stock exchanges) in Bangladesh?",
    correct: { bn: "BSEC (বাংলাদেশ সিকিউরিটিজ অ্যান্ড এক্সচেঞ্জ কমিশন)", en: "BSEC (Bangladesh Securities and Exchange Commission)" },
    wrong: [
      { bn: "NBR", en: "NBR" },
      { bn: "BSTI", en: "BSTI" },
      { bn: "BGMEA", en: "BGMEA" },
    ],
    expBn: "BSEC শেয়ারবাজার, IPO ও বিনিয়োগকারীদের স্বার্থ রক্ষায় নিয়ন্ত্রণমূলক কাজ করে।",
    expEn: "BSEC oversees Bangladesh's stock exchanges (DSE, CSE) and securities market.",
    trapBn: "NBR কর আদায় করে এবং BSTI পণ্যের মান নিয়ন্ত্রণ করে।",
    trapEn: "NBR = taxes; BSTI = product standards; BSEC = stock market.",
    difficulty: Difficulty.MEDIUM,
  },
  {
    chapterId: "seed-chap-mgmt-principles",
    qBn: "বাণিজ্যের কোন শাখা ‘স্থানগত প্রতিবন্ধকতা’ দূর করে?",
    qEn: "Which auxiliary to trade removes the hindrance of place?",
    correct: { bn: "পরিবহন (Transportation)", en: "Transportation" },
    wrong: [
      { bn: "গুদামজাতকরণ", en: "Warehousing" },
      { bn: "বীমা", en: "Insurance" },
      { bn: "ব্যাংকিং", en: "Banking" },
    ],
    expBn: "পরিবহন স্থানগত, গুদামজাতকরণ সময়গত, বীমা ঝুঁকিগত এবং ব্যাংকিং অর্থগত বাধা দূর করে।",
    expEn: "Transportation overcomes place; warehousing = time; insurance = risk; banking = finance.",
    trapBn: "গুদামজাতকরণ সময়গত বাধা দূর করে, স্থানগত নয়।",
    trapEn: "Warehousing removes time gap; Transportation removes place gap.",
    difficulty: Difficulty.EASY,
  },
  {
    chapterId: "seed-chap-mgmt-principles",
    qBn: "গুদামজাতকরণ (Warehousing) কোন ধরনের বাধা দূর করে?",
    qEn: "Which hindrance to trade is removed by warehousing?",
    correct: { bn: "সময়গত বাধা", en: "Hindrance of time" },
    wrong: [
      { bn: "স্থানগত বাধা", en: "Hindrance of place" },
      { bn: "ঝুঁকিগত বাধা", en: "Hindrance of risk" },
      { bn: "অর্থগত বাধা", en: "Hindrance of finance" },
    ],
    expBn: "উৎপাদনের পর চাহিদা না আসা পর্যন্ত পণ্য সংরক্ষণ করে গুদামজাতকরণ সময়গত উপযোগ সৃষ্টি করে।",
    expEn: "Warehousing stores goods safely from production until consumption, removing time gaps.",
    trapBn: "বারবার আসা GST C টপিক: ৪টি বাধার তালিকা মুখস্থ রাখুন।",
    trapEn: "Memorize: Place=Transport, Time=Warehousing, Risk=Insurance, Finance=Banking.",
    difficulty: Difficulty.EASY,
  },
  {
    chapterId: "seed-chap-mgmt-principles",
    qBn: "বীমা (Insurance) ব্যবসায়ের কোন প্রতিবন্ধকতা দূর করে?",
    qEn: "Which hindrance does insurance eliminate in commerce?",
    correct: { bn: "ঝুঁকিগত প্রতিবন্ধকতা", en: "Hindrance of risk" },
    wrong: [
      { bn: "তথ্যগত প্রতিবন্ধকতা", en: "Hindrance of information" },
      { bn: "সময়গত প্রতিবন্ধকতা", en: "Hindrance of time" },
      { bn: "স্থানগত প্রতিবন্ধকতা", en: "Hindrance of place" },
    ],
    expBn: "অগ্নি, নৌ ও দুর্ঘটনার আর্থিক ঝুঁকি থেকে ব্যবসায়কে সুরক্ষা দেয় বীমা।",
    expEn: "Insurance protects trade against financial losses arising from unforeseen risks.",
    trapBn: "তথ্যগত বাধা দূর করে বিজ্ঞাপন (Advertising)।",
    trapEn: "Advertising removes information gap; Insurance removes risk gap.",
    difficulty: Difficulty.EASY,
  },
  {
    chapterId: "seed-chap-mgmt-principles",
    qBn: "বিজ্ঞাপন (Advertising) বাণিজ্যের কোন ধরনের বাধা দূর করে?",
    qEn: "Advertising helps remove which hindrance in commerce?",
    correct: { bn: "জ্ঞানগত / তথ্যগত বাধা", en: "Hindrance of knowledge / information" },
    wrong: [
      { bn: "ঝুঁকিগত বাধা", en: "Hindrance of risk" },
      { bn: "অর্থগত বাধা", en: "Hindrance of finance" },
      { bn: "স্বত্বগত বাধা", en: "Hindrance of ownership" },
    ],
    expBn: "ক্রেতাদের পণ্যের গুণাগুণ, মূল্য ও প্রাপ্তিস্থান জানিয়ে তথ্যগত বাধা দূর করে বিজ্ঞাপন।",
    expEn: "Advertising informs buyers about products, bridging the knowledge gap.",
    trapBn: "স্বত্বগত (মালিকানা) বাধা দূর করে ক্রয়-বিক্রয় (বিনিময়)।",
    trapEn: "Exchange removes ownership hindrance; Advertising removes knowledge hindrance.",
    difficulty: Difficulty.EASY,
  },
  {
    chapterId: "seed-chap-mgmt-principles",
    qBn: "ব্যাংকিং (Banking) বাণিজ্যের কোন প্রতিবন্ধকতা দূর করে?",
    qEn: "Which hindrance is removed by banking?",
    correct: { bn: "অর্থগত প্রতিবন্ধকতা", en: "Hindrance of finance" },
    wrong: [
      { bn: "সময়গত প্রতিবন্ধকতা", en: "Hindrance of time" },
      { bn: "স্থানগত প্রতিবন্ধকতা", en: "Hindrance of place" },
      { bn: "ঝুঁকিগত প্রতিবন্ধকতা", en: "Hindrance of risk" },
    ],
    expBn: "ঋণ, মূলধন ও পেমেন্ট সুবিধার মাধ্যমে ব্যাংকিং অর্থগত বাধা দূর করে।",
    expEn: "Banking provides credit, liquidity, and payment channels to solve finance barriers.",
    trapBn: "এই ৫টি বাধা ভর্তি পরীক্ষার সবচেয়ে নিশ্চিত নম্বরগুলোর একটি।",
    trapEn: "All 5 trade hindrances are high-yield GST C questions.",
    difficulty: Difficulty.EASY,
  },
  {
    chapterId: "seed-chap-mgmt-principles",
    qBn: "কর্তৃত্ব (Authority) ও দায়িত্ব (Responsibility) সম্পর্কে সঠিক বক্তব্য কোনটি?",
    qEn: "Which statement is correct regarding Authority and Responsibility?",
    correct: { bn: "কর্তৃত্ব ও দায়িত্ব পরস্পর সমানুপাতিক হওয়া উচিত", en: "Authority and responsibility should be balanced/equal" },
    wrong: [
      { bn: "কর্তৃত্ব ছাড়া শুধু দায়িত্ব দেওয়া উচিত", en: "Responsibility without authority is ideal" },
      { bn: "দায়িত্ব ছাড়া অসীম কর্তৃত্ব দেওয়া উচিত", en: "Unlimited authority without accountability" },
      { bn: "উভয়ের মধ্যে কোনো সম্পর্ক নেই", en: "They are unrelated" },
    ],
    expBn: "ফেয়লের নীতি অনুযায়ী দায়িত্ব পালনের জন্য সমপরিমাণ কর্তৃত্ব থাকতে হবে।",
    expEn: "Fayol emphasized parity between authority and responsibility.",
    trapBn: "কর্তৃত্ব হস্তান্তর করা যায়, কিন্তু চূড়ান্ত জবাবদিহি (Accountability) হস্তান্তর করা যায় না।",
    trapEn: "Authority can be delegated; ultimate accountability cannot.",
    difficulty: Difficulty.MEDIUM,
  },
  {
    chapterId: "seed-chap-mgmt-principles",
    qBn: "সমন্বয় (Coordination) কী?",
    qEn: "What is meant by 'Coordination' in management?",
    correct: { bn: "বিভিন্ন বিভাগ ও কর্মীর কাজের মধ্যে সামঞ্জস্য স্থাপন", en: "Harmonizing efforts of different departments toward a common goal" },
    wrong: [
      { bn: "কর্মীদের জরিমানা করা", en: "Penalizing employees" },
      { bn: "শুধু হিসাবরক্ষণ করা", en: "Keeping accounting ledgers only" },
      { bn: "কর্মী ছাঁটাই", en: "Downsizing staff" },
    ],
    expBn: "সকল বিভাগের কাজকে একই লক্ষ্যে একসূত্রে গাঁথাই সমন্বয়।",
    expEn: "Coordination synchronizes diverse activities so teams move toward one shared goal.",
    trapBn: "সমন্বয়কে ‘ব্যবস্থাপনার সারবত্তা’ (Essence of Management) বলা হয়।",
    trapEn: "Coordination is known as the 'Essence of Management'.",
    difficulty: Difficulty.EASY,
  },
  {
    chapterId: "seed-chap-mgmt-principles",
    qBn: "কোন ধরনের প্রতিষ্ঠানে ‘শেয়ার’ ইস্যু করা হয়?",
    qEn: "Which form of business organization raises capital by issuing shares?",
    correct: { bn: "যৌথমূলধনি কোম্পানি", en: "Joint Stock Company" },
    wrong: [
      { bn: "একমালিকানা ব্যবসায়", en: "Sole proprietorship" },
      { bn: "সাধারণ অংশীদারি", en: "General partnership" },
      { bn: "রাষ্ট্রীয় দপ্তর", en: "Government department" },
    ],
    expBn: "যৌথমূলধনি কোম্পানির মোট মূলধন ছোট ছোট সমান অংশে (শেয়ারে) বিভক্ত থাকে।",
    expEn: "A Joint Stock Company divides its authorized capital into transferable shares.",
    trapBn: "শেয়ারহোল্ডাররা কোম্পানির প্রকৃত মালিক, আর বন্ডহোল্ডাররা ঋণদাতা।",
    trapEn: "Shareholders = owners; Bondholders = creditors.",
    difficulty: Difficulty.EASY,
  },
  {
    chapterId: "seed-chap-mgmt-principles",
    qBn: "বাজেট কোন ধরনের পরিকল্পনা?",
    qEn: "A budget is which type of plan?",
    correct: { bn: "সংখ্যাগত বা আর্থিক একক পরিকল্পনা (Single-use)", en: "Quantitative single-use plan" },
    wrong: [
      { bn: "স্থায়ী নীতিমালা", en: "Standing policy" },
      { bn: "বিনোদনমূলক নিয়ম", en: "Informal rule" },
      { bn: "ভবিষ্যৎবাণী নয় এমন বিবরণী", en: "Historical balance sheet" },
    ],
    expBn: "বাজেট একটি নির্দিষ্ট সময়ের আয়-ব্যয়ের সংখ্যাগত পরিকল্পনা (Single-use plan)।",
    expEn: "A budget expresses expected results in numerical/monetary terms for a specific period.",
    trapBn: "নীতিমালা হলো স্থায়ী পরিকল্পনা (Standing), বাজেট এককালীন (Single-use)।",
    trapEn: "Policies are standing plans; budgets are single-use plans.",
    difficulty: Difficulty.MEDIUM,
  },
  {
    chapterId: "seed-chap-mgmt-principles",
    qBn: "মৌলিক ব্যবসায় সংগঠনগুলোর মধ্যে সবচেয়ে প্রাচীন কোনটি?",
    qEn: "Which is the oldest form of business organization?",
    correct: { bn: "একমালিকানা ব্যবসায়", en: "Sole proprietorship" },
    wrong: [
      { bn: "পাবলিক লিমিটেড কোম্পানি", en: "Public Limited Company" },
      { bn: "সমবায় সমিতি", en: "Cooperative society" },
      { bn: "বহুজাতিক কোম্পানি", en: "Multinational corporation" },
    ],
    expBn: "একজন ব্যক্তির উদ্যোগে সহজে গঠিত একমালিকানা ব্যবসায়ই সবচেয়ে প্রাচীন ও সহজতম রূপ।",
    expEn: "Sole proprietorship is the oldest, simplest, and most widespread business structure.",
    trapBn: "এতে আইনগত আনুষ্ঠানিকতা সবচেয়ে কম।",
    trapEn: "Requires minimal legal formalities to start.",
    difficulty: Difficulty.EASY,
  },
];

const BANGLA_CONCEPTS: ConceptTemplate[] = [
  {
    chapterId: "seed-chap-gstc-ban-sandhi",
    qBn: "‘নবান্ন’ শব্দের সঠিক সন্ধি-বিচ্ছেদ কোনটি?",
    qEn: "Correct Sandhi split of 'নবান্ন':",
    correct: { bn: "নব + অন্ন", en: "নব + অন্ন" },
    wrong: [
      { bn: "নবা + ন্ন", en: "নবা + ন্ন" },
      { bn: "নব + অন্য", en: "নব + অন্য" },
      { bn: "নব + আন", en: "নব + আন" },
    ],
    expBn: "অ + অ = আ; তাই নব + অন্ন = নবান্ন।",
    expEn: "Vowel Sandhi rule অ + অ = আ gives নব + অন্ন = নবান্ন.",
    trapBn: "‘অন্ন’ (ভাত) ও ‘অন্য’ (অপর) বানানে সতর্ক থাকুন।",
    trapEn: "Watch 'অন্ন' (rice) vs 'অন্য' (other).",
    difficulty: Difficulty.EASY,
  },
  {
    chapterId: "seed-chap-gstc-ban-sandhi",
    qBn: "‘পরীক্ষা’ শব্দের সঠিক সন্ধি-বিচ্ছেদ কোনটি?",
    qEn: "Correct Sandhi split of 'পরীক্ষা':",
    correct: { bn: "পরি + ঈক্ষা", en: "পরি + ঈক্ষা" },
    wrong: [
      { bn: "পরি + ইক্ষা", en: "পরি + ইক্ষা" },
      { bn: "পরী + ক্ষা", en: "পরী + ক্ষা" },
      { bn: "পর + ঈক্ষা", en: "পর + ঈক্ষা" },
    ],
    expBn: "ই + ঈ = ঈ; তাই পরি + ঈক্ষা = পরীক্ষা।",
    expEn: "Rule ই + ঈ = ঈ produces পরীক্ষা.",
    trapBn: "‘ঈক্ষা’ বানানে দীর্ঘ-ঈ (ঈ) থাকে।",
    trapEn: "'ঈক্ষা' always takes the long vowel ঈ.",
    difficulty: Difficulty.MEDIUM,
  },
  {
    chapterId: "seed-chap-gstc-ban-sandhi",
    qBn: "‘ইত্যাদি’ শব্দের সঠিক সন্ধি-বিচ্ছেদ কোনটি?",
    qEn: "Correct Sandhi split of 'ইত্যাদি':",
    correct: { bn: "ইতি + আদি", en: "ইতি + আদি" },
    wrong: [
      { bn: "ইত্য + আদি", en: "ইত্য + আদি" },
      { bn: "ইত + আদি", en: "ইত + আদি" },
      { bn: "ইতি + দি", en: "ইতি + দি" },
    ],
    expBn: "ই + আ = য্ + আ (য-ফলা); তাই ইতি + আদি = ইত্যাদি।",
    expEn: "Rule ই + আ = যা yields ইতি + আদি = ইত্যাদি.",
    trapBn: "প্রায়ই GST ও DU ভর্তি পরীক্ষায় আসে।",
    trapEn: "High-frequency admission grammar item.",
    difficulty: Difficulty.EASY,
  },
  {
    chapterId: "seed-chap-gstc-ban-sandhi",
    qBn: "‘সূর্যোদয়’ শব্দের সঠিক সন্ধি-বিচ্ছেদ কোনটি?",
    qEn: "Correct Sandhi split of 'সূর্যোদয়':",
    correct: { bn: "সূর্য + উদয়", en: "সূর্য + উদয়" },
    wrong: [
      { bn: "সূর্য + ওদয়", en: "সূর্য + ওদয়" },
      { bn: "সূর্যো + দয়", en: "সূর্যো + দয়" },
      { bn: "সূর্য + ঊদয়", en: "সূর্য + ঊদয়" },
    ],
    expBn: "অ + উ = ও; তাই সূর্য + উদয় = সূর্যোদয়।",
    expEn: "Vowel Sandhi অ + উ = ও gives সূর্য + উদয় = সূর্যোদয়.",
    trapBn: "‘উদয়’ বানানে হ্রস্ব-উ (উ) থাকে।",
    trapEn: "'উদয়' uses short উ, not long ঊ.",
    difficulty: Difficulty.EASY,
  },
  {
    chapterId: "seed-chap-gstc-ban-sandhi",
    qBn: "‘নিরাপদ’ কোন সমাসের উদাহরণ?",
    qEn: "Which Samas describes 'নিরাপদ'?",
    correct: { bn: "নঞ তৎপুরুষ / অব্যয়ীভাব", en: "Avyayibhava Samas (অব্যয়ীভাব)" },
    wrong: [
      { bn: "দ্বন্দ্ব সমাস", en: "Dvandva Samas" },
      { bn: "দ্বিগু সমাস", en: "Dvigu Samas" },
      { bn: "কর্মধারয় সমাস", en: "Karmadharaya Samas" },
    ],
    expBn: "‘নির’ উপসর্গ (আপদের অভাব) যুক্ত হওয়ায় এটি অব্যয়ীভাব সমাস।",
    expEn: "With prefix 'নির-' meaning absence of danger, it is Avyayibhava Samas.",
    trapBn: "উপসর্গ দিয়ে গঠিত ‘অভাব/পর্যন্ত/সমীপে’ অর্থের পদগুলো অব্যয়ীভাব হয়।",
    trapEn: "Prefixes expressing absence/limit typically form Avyayibhava.",
    difficulty: Difficulty.MEDIUM,
  },
  {
    chapterId: "seed-chap-gstc-ban-sandhi",
    qBn: "‘দম্পতি’ কোন সমাস?",
    qEn: "Which Samas is 'দম্পতি'?",
    correct: { bn: "দ্বন্দ্ব সমাস", en: "Dvandva Samas" },
    wrong: [
      { bn: "তৎপুরুষ সমাস", en: "Tatpurusha Samas" },
      { bn: "কর্মধারয় সমাস", en: "Karmadharaya Samas" },
      { bn: "দ্বিগু সমাস", en: "Dvigu Samas" },
    ],
    expBn: "জায়া ও পতি = দম্পতি — উভয় পদের অর্থ প্রধান হওয়ায় এটি দ্বন্দ্ব সমাস।",
    expEn: "Meaning 'wife and husband' with equal weight on both parts, it is Dvandva.",
    trapBn: "উচ্চারণে স্পষ্ট ‘ও’ না থাকলেও ব্যাসবাক্যে ‘জায়া ও পতি’ হয়।",
    trapEn: "Very common GST C tricky Dvandva example.",
    difficulty: Difficulty.MEDIUM,
  },
  {
    chapterId: "seed-chap-gstc-ban-sandhi",
    qBn: "‘তেপান্তর’ কোন সমাসের উদাহরণ?",
    qEn: "Which Samas is 'তেপান্তর'?",
    correct: { bn: "দ্বিগু সমাস", en: "Dvigu Samas" },
    wrong: [
      { bn: "দ্বন্দ্ব সমাস", en: "Dvandva Samas" },
      { bn: "অব্যয়ীভাব সমাস", en: "Avyayibhava Samas" },
      { bn: "তৎপুরুষ সমাস", en: "Tatpurusha Samas" },
    ],
    expBn: "তিন প্রান্তরের সমাহার = তেপান্তর — সমাহার অর্থে সংখ্যাবাচক পূর্বপদ থাকায় দ্বিগু।",
    expEn: "Denoting a collection of three plains, it is Dvigu Samas.",
    trapBn: "সমাহার অর্থ না বুঝিয়ে ভিন্ন কিছু বোঝালে তা সংখ্যাবাচক বহুব্রীহি হয়।",
    trapEn: "Collection = Dvigu; third-party meaning = Bahuvrihi.",
    difficulty: Difficulty.EASY,
  },
  {
    chapterId: "seed-chap-gstc-ban-sandhi",
    qBn: "‘সাহিত্য’ শব্দটির সঠিক প্রকৃতি-প্রত্যয় কোনটি?",
    qEn: "What is the suffix breakdown of 'সাহিত্য'?",
    correct: { bn: "সহিত + য", en: "সহিত + য" },
    wrong: [
      { bn: "সাহি + ত্য", en: "সাহি + ত্য" },
      { bn: "সহ + ত্য", en: "সহ + ত্য" },
      { bn: "সাহিত + অ", en: "সাহিত + অ" },
    ],
    expBn: "তদ্ধিত প্রত্যয় ‘য’ যুক্ত হয়ে আদ্যস্বর বৃদ্ধিতে ‘সহিত + য = সাহিত্য’।",
    expEn: "Adding suffix 'য' to 'সহিত' forms 'সাহিত্য'.",
    trapBn: "মূল শব্দ ‘সহিত’—সাহিত নয়।",
    trapEn: "Base word is 'সহিত'.",
    difficulty: Difficulty.MEDIUM,
  },
  {
    chapterId: "seed-chap-gstc-ban-sandhi",
    qBn: "নিচের কোনটি খাঁটি বাংলা উপসর্গ?",
    qEn: "Which of the following is a pure Bengali prefix?",
    correct: { bn: "অজ", en: "অজ" },
    wrong: [
      { bn: "প্র", en: "প্র" },
      { bn: "পরা", en: "পরা" },
      { bn: "অপ", en: "অপ" },
    ],
    expBn: "বাংলা উপসর্গ মোট ২১টি; তার মধ্যে ‘অজ’ (যেমন অজপাড়াগাঁ) খাঁটি বাংলা।",
    expEn: "'অজ' is one of the 21 pure Bengali prefixes.",
    trapBn: "প্র, পরা, অপ—এগুলো তৎসম (সংস্কৃত) উপসর্গ।",
    trapEn: "প্র, পরা, অপ are Sanskrit (Tatsama) prefixes.",
    difficulty: Difficulty.MEDIUM,
  },
  {
    chapterId: "seed-chap-gstc-ban-sandhi",
    qBn: "‘গবেষণা’ শব্দের সঠিক সন্ধি-বিচ্ছেদ কোনটি?",
    qEn: "Correct Sandhi split of 'গবেষণা':",
    correct: { bn: "গো + এষণা", en: "গো + এষণা" },
    wrong: [
      { bn: "গব + এষণা", en: "গব + এষণা" },
      { bn: "গো + ষনা", en: "গো + ষনা" },
      { bn: "গবে + ষণা", en: "গবে + ষণা" },
    ],
    expBn: "ও + এ = অব + এ; তাই গো + এষণা = গবেষণা।",
    expEn: "Sanskrit vowel rule ও + এ → অবে gives গো + এষণা = গবেষণা.",
    trapBn: "উচ্চারণ দেখে ‘গব’ দাগানো ভুল।",
    trapEn: "Base word is 'গো', not 'গব'.",
    difficulty: Difficulty.MEDIUM,
  },
  {
    chapterId: "seed-chap-gstc-ban-sandhi",
    qBn: "‘প্রত্যাশা’ শব্দের সঠিক সন্ধি-বিচ্ছেদ কোনটি?",
    qEn: "Correct Sandhi split of 'প্রত্যাশা':",
    correct: { bn: "প্রতি + আশা", en: "প্রতি + আশা" },
    wrong: [
      { bn: "প্রত + আশা", en: "প্রত + আশা" },
      { bn: "প্রত্য + আশা", en: "প্রত্য + আশা" },
      { bn: "প্রতি + শা", en: "প্রতি + শা" },
    ],
    expBn: "ই + আ = যা; প্রতি + আশা = প্রত্যাশা।",
    expEn: "Rule ই + আ = যা forms প্রতি + আশা = প্রত্যাশা.",
    trapBn: "সকল ‘প্রত্য-’ যুক্ত শব্দেই উপসর্গ ‘প্রতি’ খুঁজুন।",
    trapEn: "Look for prefix 'প্রতি' whenever a word starts with 'প্রত্য-'.",
    difficulty: Difficulty.EASY,
  },
  {
    chapterId: "seed-chap-gstc-ban-sandhi",
    qBn: "‘কর্মে যাহার ক্লান্তি নাই’ — এক কথায় প্রকাশ কী?",
    qEn: "Single-word expression for 'কর্মে যাহার ক্লান্তি নাই':",
    correct: { bn: "অক্লান্তকর্মী", en: "অক্লান্তকর্মী" },
    wrong: [
      { bn: "কর্মঠ", en: "কর্মঠ" },
      { bn: "অকর্মণ্য", en: "অকর্মণ্য" },
      { bn: "পরিশ্রমী", en: "পরিশ্রমী" },
    ],
    expBn: "কর্মে যার ক্লান্তি নেই তাকে এক কথায় ‘অক্লান্তকর্মী’ বলে।",
    expEn: "'অক্লান্তকর্মী' literally means tireless worker.",
    trapBn: "এক কথায় প্রকাশে প্রশ্নের মূল শব্দটির অর্থ হুবহু থাকতে হবে।",
    trapEn: "Pick the exact literal match over loose synonyms.",
    difficulty: Difficulty.EASY,
  },
  {
    chapterId: "seed-chap-gstc-ban-sandhi",
    qBn: "বাংলা ভাষায় ‘হস্ত’ থেকে আগত ‘হাত’ কোন ধরনের শব্দ?",
    qEn: "'হাত' (derived from Sanskrit 'হস্ত') is which class of word?",
    correct: { bn: "তদ্ভব শব্দ", en: "Tadbhava word" },
    wrong: [
      { bn: "তৎসম শব্দ", en: "Tatsama word" },
      { bn: "দেশি শব্দ", en: "Deshi word" },
      { bn: "বিদেশি শব্দ", en: "Foreign word" },
    ],
    expBn: "সংস্কৃত ‘হস্ত’ প্রাকৃতের মাধ্যমে পরিবর্তিত হয়ে ‘হাত’ হয়েছে—তাই এটি তদ্ভব।",
    expEn: "Words evolved from Sanskrit through Prakrit are Tadbhava.",
    trapBn: "‘হস্ত’ হলো তৎসম, আর ‘হাত’ হলো তদ্ভব।",
    trapEn: "হস্ত = Tatsama; হাত = Tadbhava.",
    difficulty: Difficulty.EASY,
  },
  {
    chapterId: "seed-chap-gstc-ban-sandhi",
    qBn: "নিচের কোন বাংলা বানানটি শুদ্ধ?",
    qEn: "Which is the standard spelling of 'সমীচীন' (appropriate)?",
    correct: { bn: "সমীচীন", en: "সমীচীন" },
    wrong: [
      { bn: "সমিচিন", en: "সমিচিন" },
      { bn: "সমীচিন", en: "সমীচিন" },
      { bn: "সমিচীন", en: "সমিচীন" },
    ],
    expBn: "‘সমীচীন’ বানানে দুটিতেই দীর্ঘ-ঈ কার (ী) বসে।",
    expEn: "Both vowels in 'সমীচীন' use long ী.",
    trapBn: "ভর্তি পরীক্ষায় বানান শুদ্ধির অতি পরিচিত প্রশ্ন।",
    trapEn: "Memorize: স-মী-চী-ন (two long ী).",
    difficulty: Difficulty.MEDIUM,
  },
  {
    chapterId: "seed-chap-gstc-ban-sandhi",
    qBn: "নিচের কোন বানানটি শুদ্ধ?",
    qEn: "Which Bengali spelling is correct?",
    correct: { bn: "মুহূর্ত", en: "মুহূর্ত" },
    wrong: [
      { bn: "মুহুর্ত", en: "মুহুর্ত" },
      { bn: "মূহুর্ত", en: "মূহুর্ত" },
      { bn: "মূহূর্ত", en: "মূহূর্ত" },
    ],
    expBn: "‘মুহূর্ত’ বানানে প্রথমটি হ্রস্ব-উ (ু) এবং দ্বিতীয়টি দীর্ঘ-ঊ (ূ)।",
    expEn: "Correct spelling 'মুহূর্ত' has short ু first, long ূ second.",
    trapBn: "মনে রাখুন: মু (ছোট) + হূ (বড়) + র্ত।",
    trapEn: "Mnemonic: short ু then long ূ.",
    difficulty: Difficulty.MEDIUM,
  },
];

const ENGLISH_CONCEPTS: ConceptTemplate[] = [
  {
    chapterId: "seed-chap-gstc-eng-grammar",
    qBn: "সঠিক Preposition বসান: He is good ___ mathematics.",
    qEn: "Choose the correct preposition: He is good ___ mathematics.",
    correct: { bn: "at", en: "at" },
    wrong: [
      { bn: "in", en: "in" },
      { bn: "on", en: "on" },
      { bn: "with", en: "with" },
    ],
    expBn: "কোনো বিষয়ে দক্ষ বোঝাতে ‘good at’ ব্যবহৃত হয়।",
    expEn: "Use the collocation 'good at' for skill or proficiency in a subject.",
    trapBn: "বাংলায় ‘অঙ্কে ভালো’ ভেবে ‘in’ বসানো ভুল।",
    trapEn: "Never translate Bengali 'অঙ্কে' directly to 'in'.",
    difficulty: Difficulty.EASY,
  },
  {
    chapterId: "seed-chap-gstc-eng-grammar",
    qBn: "সঠিক রূপ নির্বাচন করুন: One of the boys ___ absent yesterday.",
    qEn: "Choose the right verb: One of the boys ___ absent yesterday.",
    correct: { bn: "was", en: "was" },
    wrong: [
      { bn: "were", en: "were" },
      { bn: "are", en: "are" },
      { bn: "have been", en: "have been" },
    ],
    expBn: "‘One of + plural noun’ সর্বদা singular verb গ্রহণ করে, তাই ‘was’ সঠিক।",
    expEn: "'One of + plural noun' takes a singular verb ('was').",
    trapBn: "‘boys’ দেখে plural verb ‘were’ বসানো সাধারণ ভুল।",
    trapEn: "The true subject is 'One', not 'boys'.",
    difficulty: Difficulty.EASY,
  },
  {
    chapterId: "seed-chap-gstc-eng-grammar",
    qBn: "সঠিক বাক্যটি নির্বাচন করুন: Scarcely had he reached the station ___ the train left.",
    qEn: "Complete: Scarcely had he reached the station ___ the train left.",
    correct: { bn: "when", en: "when" },
    wrong: [
      { bn: "than", en: "than" },
      { bn: "then", en: "then" },
      { bn: "before", en: "before" },
    ],
    expBn: "‘Scarcely/Hardly had ... when’ এবং ‘No sooner had ... than’ সঠিক correlative জোড়া।",
    expEn: "'Scarcely/Hardly' pairs strictly with 'when'; 'No sooner' pairs with 'than'.",
    trapBn: "‘than’ ও ‘when’ গুলিয়ে দেওয়া খুব কমন ফাঁদ।",
    trapEn: "Do not use 'than' after 'scarcely' or 'hardly'.",
    difficulty: Difficulty.MEDIUM,
  },
  {
    chapterId: "seed-chap-gstc-eng-grammar",
    qBn: "সঠিক Preposition বসান: She prefers tea ___ coffee.",
    qEn: "Fill in the blank: She prefers tea ___ coffee.",
    correct: { bn: "to", en: "to" },
    wrong: [
      { bn: "than", en: "than" },
      { bn: "over", en: "over" },
      { bn: "from", en: "from" },
    ],
    expBn: "‘prefer’ verb-এর পর তুলনায় ‘than’ নয়, ‘to’ বসে।",
    expEn: "Latinate comparative verb 'prefer' always takes 'to', never 'than'.",
    trapBn: "senior, junior, superior, prefer—সবগুলোর পরেই ‘to’ বসে।",
    trapEn: "Prefer/junior/senior/superior all take 'to'.",
    difficulty: Difficulty.EASY,
  },
  {
    chapterId: "seed-chap-gstc-eng-grammar",
    qBn: "সঠিক Verb বসান: The manager suggested that the report ___ revised.",
    qEn: "Choose the correct form: The manager suggested that the report ___ revised.",
    correct: { bn: "be", en: "be" },
    wrong: [
      { bn: "is", en: "is" },
      { bn: "was", en: "was" },
      { bn: "will be", en: "will be" },
    ],
    expBn: "‘suggest that’ subjunctive গঠন হওয়ায় passive রূপে ‘be + V3’ বসে।",
    expEn: "Subjunctive 'suggest that' requires bare infinitive 'be' in passive voice.",
    trapBn: "singular ‘report’ দেখে ‘is’ বসানো ভুল।",
    trapEn: "Always use base form 'be' after subjunctive triggers.",
    difficulty: Difficulty.HARD,
  },
  {
    chapterId: "seed-chap-gstc-eng-grammar",
    qBn: "সঠিক Preposition বসান: He died ___ malaria.",
    qEn: "Fill in the blank: He died ___ malaria.",
    correct: { bn: "of", en: "of" },
    wrong: [
      { bn: "from", en: "from" },
      { bn: "by", en: "by" },
      { bn: "for", en: "for" },
    ],
    expBn: "রোগে মারা গেলে ‘die of’ বসে; অতিরিক্ত খাওয়া/আঘাতে ‘die from’ বসে।",
    expEn: "Use 'die of' for a disease; 'die from' for an external cause or injury.",
    trapBn: "die of a disease; die for country; die by accident.",
    trapEn: "Diseases strictly use 'of'.",
    difficulty: Difficulty.EASY,
  },
  {
    chapterId: "seed-chap-gstc-eng-grammar",
    qBn: "সঠিক রূপ বসান: I look forward to ___ from you soon.",
    qEn: "Choose correctly: I look forward to ___ from you soon.",
    correct: { bn: "hearing", en: "hearing" },
    wrong: [
      { bn: "hear", en: "hear" },
      { bn: "heard", en: "heard" },
      { bn: "have heard", en: "have heard" },
    ],
    expBn: "‘look forward to’ এর পরে সর্বদা Gerund (V+ing) বসে।",
    expEn: "'Look forward to' ends with a preposition, so it requires a gerund ('hearing').",
    trapBn: "‘to’ দেখে base verb ‘hear’ বসানো সবচেয়ে বড় ভুল।",
    trapEn: "With a view to / look forward to / used to + V-ing.",
    difficulty: Difficulty.MEDIUM,
  },
  {
    chapterId: "seed-chap-gstc-eng-grammar",
    qBn: "‘Benevolent’ শব্দের সমার্থক (Synonym) কোনটি?",
    qEn: "Which word is a synonym of 'Benevolent'?",
    correct: { bn: "Kind (দয়ালু)", en: "Kind" },
    wrong: [
      { bn: "Cruel", en: "Cruel" },
      { bn: "Greedy", en: "Greedy" },
      { bn: "Hostile", en: "Hostile" },
    ],
    expBn: "Benevolent অর্থ পরোপকারী বা দয়ালু (kind/generous)।",
    expEn: "'Benevolent' means well-meaning and kindly.",
    trapBn: "Malevolent হলো এর বিপরীত শব্দ (antonym)।",
    trapEn: "Root 'bene-' = good; 'mal-' = bad.",
    difficulty: Difficulty.EASY,
  },
  {
    chapterId: "seed-chap-gstc-eng-grammar",
    qBn: "সঠিক বাক্যটি নির্বাচন করুন: Time and tide ___ for none.",
    qEn: "Complete the proverb: Time and tide ___ for none.",
    correct: { bn: "wait", en: "wait" },
    wrong: [
      { bn: "waits", en: "waits" },
      { bn: "waiting", en: "waiting" },
      { bn: "has waited", en: "has waited" },
    ],
    expBn: "‘Time and tide’ দুটি ভিন্ন ধারণা বোঝায় বলে plural verb ‘wait’ বসে (ঐতিহ্যবাহী প্রবাদ)।",
    expEn: "In standard grammar tests for Bangladesh universities, 'Time and tide wait for none' takes plural 'wait'.",
    trapBn: "একই ধারণা হলে singular হয় (যেমন Slow and steady wins)।",
    trapEn: "Two distinct forces = plural 'wait'.",
    difficulty: Difficulty.MEDIUM,
  },
  {
    chapterId: "seed-chap-gstc-eng-grammar",
    qBn: "সঠিক Article বসান: He is ___ honest man.",
    qEn: "Choose the correct article: He is ___ honest man.",
    correct: { bn: "an", en: "an" },
    wrong: [
      { bn: "a", en: "a" },
      { bn: "the", en: "the" },
      { bn: "no article", en: "no article" },
    ],
    expBn: "‘honest’ শব্দে ‘h’ অনুচ্চারিত (vowel sound ‘o’) থাকায় ‘an’ বসে।",
    expEn: "Silent 'h' creates a vowel sound at the start, so 'an' is required.",
    trapBn: "বানান নয়, উচ্চারণ (sound) অনুযায়ী a/an নির্ধারিত হয়।",
    trapEn: "Always choose a/an based on sound, not spelling.",
    difficulty: Difficulty.EASY,
  },
  {
    chapterId: "seed-chap-gstc-eng-grammar",
    qBn: "‘Abundant’ শব্দের বিপরীত শব্দ (Antonym) কোনটি?",
    qEn: "Select the antonym of 'Abundant'.",
    correct: { bn: "Scarce", en: "Scarce" },
    wrong: [
      { bn: "Plentiful", en: "Plentiful" },
      { bn: "Ample", en: "Ample" },
      { bn: "Rich", en: "Rich" },
    ],
    expBn: "Abundant মানে প্রচুর; এর বিপরীত হলো Scarce (দুর্লভ/অপ্রতুল)।",
    expEn: "'Abundant' means plentiful; its opposite is 'scarce'.",
    trapBn: "প্রশ্নে Synonym না Antonym চেয়েছে তা ভালো করে পড়ুন।",
    trapEn: "Plentiful and ample are synonyms, not antonyms.",
    difficulty: Difficulty.EASY,
  },
  {
    chapterId: "seed-chap-gstc-eng-grammar",
    qBn: "সঠিক Tense বসান: It is high time we ___ our habits.",
    qEn: "Choose correctly: It is high time we ___ our habits.",
    correct: { bn: "changed", en: "changed" },
    wrong: [
      { bn: "change", en: "change" },
      { bn: "will change", en: "will change" },
      { bn: "have changed", en: "have changed" },
    ],
    expBn: "‘It is high time + subject’ এর পরে সর্বদা Past Indefinite (V2) বসে।",
    expEn: "After 'It is high time + subject', always use the simple past tense ('changed').",
    trapBn: "‘to’ থাকলে base form বসে (It is high time to change)।",
    trapEn: "high time + subject + V2; high time + to + V1.",
    difficulty: Difficulty.MEDIUM,
  },
  {
    chapterId: "seed-chap-gstc-eng-grammar",
    qBn: "সঠিক Tag Question কোনটি: Let's go for a walk, ___?",
    qEn: "Choose the correct tag question: Let's go for a walk, ___?",
    correct: { bn: "shall we", en: "shall we" },
    wrong: [
      { bn: "will we", en: "will we" },
      { bn: "don't we", en: "don't we" },
      { bn: "can we", en: "can we" },
    ],
    expBn: "‘Let's’ যুক্ত প্রস্তাবমূলক বাক্যের Tag Question সর্বদা ‘shall we?’ হয়।",
    expEn: "Suggestions starting with 'Let's' always take the tag 'shall we?'.",
    trapBn: "‘Let us’ অনুমতি বোঝালে ‘will you?’ হয়।",
    trapEn: "Let's (suggestion) = shall we.",
    difficulty: Difficulty.EASY,
  },
  {
    chapterId: "seed-chap-gstc-eng-grammar",
    qBn: "সঠিক Verb বসান: Physics ___ my favorite subject.",
    qEn: "Choose the correct verb: Physics ___ my favorite subject.",
    correct: { bn: "is", en: "is" },
    wrong: [
      { bn: "are", en: "are" },
      { bn: "were", en: "were" },
      { bn: "have been", en: "have been" },
    ],
    expBn: "Physics, Mathematics, Economics ইত্যাদি বিষয়ের নাম দেখতে plural হলেও singular verb নেয়।",
    expEn: "Academic subject names ending in -s take a singular verb ('is').",
    trapBn: "শেষে ‘-s’ দেখে ‘are’ বসাবেন না।",
    trapEn: "Subjects ending in '-s' are grammatically singular.",
    difficulty: Difficulty.EASY,
  },
  {
    chapterId: "seed-chap-gstc-eng-grammar",
    qBn: "সঠিক বানান (Correct Spelling) কোনটি?",
    qEn: "Which English word is spelled correctly?",
    correct: { bn: "Accommodation", en: "Accommodation" },
    wrong: [
      { bn: "Acommodation", en: "Acommodation" },
      { bn: "Accomodation", en: "Accomodation" },
      { bn: "Acomodation", en: "Acomodation" },
    ],
    expBn: "‘Accommodation’ বানানে দুটি ‘c’ এবং দুটি ‘m’ থাকে।",
    expEn: "Remember: double 'c' and double 'm' in 'Accommodation'.",
    trapBn: "প্রায়ই Admission পরীক্ষায় বানান শুদ্ধিতে আসে।",
    trapEn: "Mnemonic: 2 'c's and 2 'm's.",
    difficulty: Difficulty.MEDIUM,
  },
];

/**
 * Mathematically verified Accounting generator (35 distinct questions per year!).
 * Every single answer is calculated directly in TypeScript — zero wrong math.
 */
function buildAccountingQuestion(year: number, idx: number): BulkSeedQuestion {
  const sourceYear = `GST C ${year}`;
  const id = `gstc-${year}-acc-${String(idx + 1).padStart(2, "0")}`;
  const variant = idx % 7;
  const k = (year - 2020) * 10 + Math.floor(idx / 7) + 1;

  let qBn = "";
  let qEn = "";
  let chapterId = "seed-chap-acc-equation";
  let correct: { bn: string; en: string };
  let wrong: [{ bn: string; en: string }, { bn: string; en: string }, { bn: string; en: string }];
  let expBn = "";
  let expEn = "";
  let trapBn = "";
  let trapEn = "";
  let difficulty: Difficulty = Difficulty.EASY;

  if (variant === 0) {
    // Accounting Equation: E = A - L
    const assets = (300 + k * 25) * 1000;
    const liabilities = (100 + k * 10) * 1000;
    const equity = assets - liabilities;
    chapterId = "seed-chap-acc-equation";
    qBn = `একটি প্রতিষ্ঠানের মোট সম্পদ ${fmtBdt(assets).bn} এবং মোট দায় ${fmtBdt(liabilities).bn} হলে মালিকানাস্বত্ব কত?`;
    qEn = `Total assets are ${fmtBdt(assets).en} and total liabilities are ${fmtBdt(liabilities).en}. What is owner's equity?`;
    correct = fmtBdt(equity);
    wrong = [fmtBdt(assets + liabilities), fmtBdt(equity - 20000), fmtBdt(equity + 35000)];
    expBn = `হিসাব সমীকরণ অনুযায়ী মালিকানাস্বত্ব (E) = সম্পদ (${fmtBdt(assets).bn}) − দায় (${fmtBdt(liabilities).bn}) = ${correct.bn}।`;
    expEn = `By A = L + E, Equity = ${fmtBdt(assets).en} − ${fmtBdt(liabilities).en} = ${correct.en}.`;
    trapBn = "সম্পদ ও দায় যোগ করে ফেলা সবচেয়ে সাধারণ ভুল।";
    trapEn = "Always subtract liabilities from assets.";
  } else if (variant === 1) {
    // Straight-line depreciation: (Cost - Salvage) / Life
    const life = 4 + (idx % 3); // 4, 5, 6
    const annual = (12 + k * 2) * 1000;
    const salvage = (15 + (k % 5) * 5) * 1000;
    const cost = salvage + annual * life;
    chapterId = "seed-chap-acc-depreciation";
    qBn = `একটি মেশিনের ক্রয়মূল্য ${fmtBdt(cost).bn}, ভগ্নাবশেষ মূল্য ${fmtBdt(salvage).bn} এবং আয়ুষ্কাল ${toBnDigits(life)} বছর। সরলরৈখিক পদ্ধতিতে বার্ষিক অবচয় কত?`;
    qEn = `A machine costs ${fmtBdt(cost).en}, salvage value is ${fmtBdt(salvage).en}, and useful life is ${life} years. Annual straight-line depreciation is:`;
    correct = fmtBdt(annual);
    wrong = [
      fmtBdt(Math.round(cost / life)),
      fmtBdt(annual + 4000),
      fmtBdt(Math.max(1000, annual - 5000)),
    ];
    expBn = `বার্ষিক অবচয় = (${fmtBdt(cost).bn} − ${fmtBdt(salvage).bn}) ÷ ${toBnDigits(life)} = ${correct.bn}।`;
    expEn = `Annual Depreciation = (${cost.toLocaleString()} − ${salvage.toLocaleString()}) / ${life} = ${correct.en}.`;
    trapBn = "ভগ্নাবশেষ মূল্য বাদ না দিয়ে সরাসরি ভাগ করা একটি প্রচলিত ফাঁদ।";
    trapEn = "Subtract salvage value before dividing by useful life.";
    difficulty = Difficulty.MEDIUM;
  } else if (variant === 2) {
    // Gross Profit = Net Sales - COGS
    const sales = (250 + k * 20) * 1000;
    const cogs = (140 + k * 12) * 1000;
    const gp = sales - cogs;
    chapterId = "seed-chap-acc-ratios";
    qBn = `নিট বিক্রয় ${fmtBdt(sales).bn} এবং বিক্রীত পণ্যের ব্যয় ${fmtBdt(cogs).bn} হলে মোট মুনাফা কত হবে?`;
    qEn = `If net sales are ${fmtBdt(sales).en} and cost of goods sold is ${fmtBdt(cogs).en}, calculate gross profit.`;
    correct = fmtBdt(gp);
    wrong = [fmtBdt(sales + cogs), fmtBdt(gp + 15000), fmtBdt(gp - 12000)];
    expBn = `মোট মুনাফা = নিট বিক্রয় − বিক্রীত পণ্যের ব্যয় = ${correct.bn}।`;
    expEn = `Gross Profit = Net Sales − COGS = ${correct.en}.`;
    trapBn = "বিক্রয় থেকে ব্যয় বাদ দিতে হবে, যোগ নয়।";
    trapEn = "Never add sales and COGS.";
  } else if (variant === 3) {
    // COGS = Beg Inv + Purchases - End Inv
    const beg = (20 + k * 3) * 1000;
    const purch = (100 + k * 8) * 1000;
    const end = (15 + k * 2) * 1000;
    const cogs = beg + purch - end;
    chapterId = "seed-chap-acc-ratios";
    qBn = `প্রারম্ভিক মজুদ ${fmtBdt(beg).bn}, নিট ক্রয় ${fmtBdt(purch).bn} এবং সমাপনী মজুদ ${fmtBdt(end).bn} হলে বিক্রীত পণ্যের ব্যয় কত?`;
    qEn = `Beginning inventory ${fmtBdt(beg).en}, net purchases ${fmtBdt(purch).en}, ending inventory ${fmtBdt(end).en}. Find COGS.`;
    correct = fmtBdt(cogs);
    wrong = [fmtBdt(beg + purch + end), fmtBdt(beg + purch), fmtBdt(cogs - 10000)];
    expBn = `COGS = প্রারম্ভিক মজুদ + নিট ক্রয় − সমাপনী মজুদ = ${correct.bn}।`;
    expEn = `COGS = Beginning + Purchases − Ending = ${correct.en}.`;
    trapBn = "সমাপনী মজুদ সবসময় বিয়োগ করতে হয়।";
    trapEn = "Always subtract ending inventory.";
    difficulty = Difficulty.MEDIUM;
  } else if (variant === 4) {
    // Current Ratio = CA / CL (exact clean ratios)
    const cl = (40 + k * 5) * 1000;
    const ratioNum = [1.5, 2, 2.5, 3][k % 4];
    const ca = Math.round(cl * ratioNum);
    const fmtRatio = (r: number) => ({
      bn: `${toBnDigits(r)} : ১`,
      en: `${r} : 1`,
    });
    chapterId = "seed-chap-acc-ratios";
    qBn = `একটি কোম্পানির চলতি সম্পদ ${fmtBdt(ca).bn} এবং চলতি দায় ${fmtBdt(cl).bn} হলে চলতি অনুপাত কত?`;
    qEn = `With current assets of ${fmtBdt(ca).en} and current liabilities of ${fmtBdt(cl).en}, what is the current ratio?`;
    correct = fmtRatio(ratioNum);
    wrong = [
      fmtRatio(Number((1 / ratioNum).toFixed(2))),
      fmtRatio(Number((ratioNum + 0.5).toFixed(1))),
      fmtRatio(Number((ratioNum + 1).toFixed(1))),
    ];
    expBn = `চলতি অনুপাত = চলতি সম্পদ ÷ চলতি দায় = ${fmtBdt(ca).bn} ÷ ${fmtBdt(cl).bn} = ${correct.bn}।`;
    expEn = `Current Ratio = ${ca.toLocaleString()} / ${cl.toLocaleString()} = ${correct.en}.`;
    trapBn = "চলতি সম্পদ সবসময় ওপরে (লবে) রাখতে হয়।";
    trapEn = "Current Assets go on top; do not invert the ratio.";
  } else if (variant === 5) {
    // Prepaid expense adjustment (expired portion = Beginning + Paid - Ending Unexpired)
    const prepaid = (12 + (k % 8) * 3) * 1000;
    const unexpired = (3 + (k % 4) * 2) * 1000;
    const expired = prepaid - unexpired;
    chapterId = "seed-chap-acc-equation";
    qBn = `রেওয়ামিলে ‘অগ্রিম বীমা (সম্পদ)’ ${fmtBdt(prepaid).bn} দেওয়া আছে। বছর শেষে ${fmtBdt(unexpired).bn} অনুত্তীর্ণ থাকলে সমন্বয় জাবেদায় বীমা ব্যয় কত হবে?`;
    qEn = `Trial balance shows Prepaid Insurance (asset) of ${fmtBdt(prepaid).en}. At year-end ${fmtBdt(unexpired).en} remains unexpired. What is the adjusting entry amount?`;
    correct = fmtBdt(expired);
    wrong = [fmtBdt(unexpired), fmtBdt(prepaid + unexpired), fmtBdt(prepaid)];
    expBn = `অগ্রিম থেকে মেয়াদোত্তীর্ণ ব্যয় = ${fmtBdt(prepaid).bn} − ${fmtBdt(unexpired).bn} = ${correct.bn}।`;
    expEn = `Expired insurance expense = ${prepaid.toLocaleString()} − ${unexpired.toLocaleString()} = ${correct.en}.`;
    trapBn = "অনুত্তীর্ণ (Unexpired) অংশটি সম্পদ হিসেবেই থাকবে; উত্তীর্ণ অংশটি সমন্বয় হবে।";
    trapEn: "Only the expired portion becomes an expense in the adjusting entry.";
    difficulty = Difficulty.HARD;
  } else {
    // Net Profit = Gross Profit - Operating Expenses
    const gp = (90 + k * 6) * 1000;
    const opex = (30 + k * 3) * 1000;
    const np = gp - opex;
    chapterId = "seed-chap-acc-ratios";
    qBn = `একটি প্রতিষ্ঠানের মোট মুনাফা ${fmtBdt(gp).bn} এবং মোট পরিচালন ব্যয় ${fmtBdt(opex).bn} হলে নিট পরিচালন মুনাফা কত?`;
    qEn = `If gross profit is ${fmtBdt(gp).en} and operating expenses are ${fmtBdt(opex).en}, what is net operating profit?`;
    correct = fmtBdt(np);
    wrong = [fmtBdt(gp + opex), fmtBdt(np + 8000), fmtBdt(np - 6000)];
    expBn = `নিট পরিচালন মুনাফা = মোট মুনাফা − পরিচালন ব্যয় = ${correct.bn}।`;
    expEn = `Net Operating Profit = Gross Profit − Operating Expenses = ${correct.en}.`;
    trapBn = "পরিচালন ব্যয় সবসময় মোট মুনাফা থেকে বিয়োগ করতে হয়।";
    trapEn = "Deduct operating expenses from gross profit.";
  }

  const opts = buildRotatedOptions(correct, wrong, year + idx);
  return {
    id,
    subjectId: "seed-sub-gstc-accounting",
    chapterId,
    questionTextBn: qBn,
    questionTextEn: qEn,
    ...opts,
    explanationBn: expBn,
    explanationEn: expEn,
    examTrapBn: trapBn,
    examTrapEn: trapEn,
    sourceYear,
    examYear: year,
    difficulty,
  };
}

function buildFromTemplate(
  id: string,
  subjectId: string,
  tpl: ConceptTemplate,
  year: number,
  slotIdx: number
): BulkSeedQuestion {
  const opts = buildRotatedOptions(tpl.correct, tpl.wrong, slotIdx);
  return {
    id,
    subjectId,
    chapterId: tpl.chapterId,
    questionTextBn: tpl.qBn,
    questionTextEn: tpl.qEn,
    ...opts,
    explanationBn: tpl.expBn,
    explanationEn: tpl.expEn,
    examTrapBn: tpl.trapBn,
    examTrapEn: tpl.trapEn,
    sourceYear: `GST C ${year}`,
    examYear: year,
    difficulty: tpl.difficulty,
  };
}

/**
 * Generates exactly 500 GST C Unit Commerce questions:
 * 5 years (2021, 2022, 2023, 2024, 2025) × 100 MCQ each:
 * 35 Accounting + 35 Management + 15 Bangla + 15 English = 100 / year.
 */
export function generateGstC500Questions(): BulkSeedQuestion[] {
  const years = [2021, 2022, 2023, 2024, 2025];
  const all: BulkSeedQuestion[] = [];

  for (const year of years) {
    // 35 Accounting
    for (let i = 0; i < 35; i++) {
      all.push(buildAccountingQuestion(year, i));
    }

    // 35 Management
    for (let i = 0; i < 35; i++) {
      const tpl = MGMT_CONCEPTS[i % MGMT_CONCEPTS.length];
      all.push(
        buildFromTemplate(
          `gstc-${year}-mgt-${String(i + 1).padStart(2, "0")}`,
          "seed-sub-gstc-management",
          tpl,
          year,
          year + i + 1
        )
      );
    }

    // 15 Bangla
    for (let i = 0; i < 15; i++) {
      const tpl = BANGLA_CONCEPTS[i % BANGLA_CONCEPTS.length];
      all.push(
        buildFromTemplate(
          `gstc-${year}-ban-${String(i + 1).padStart(2, "0")}`,
          "seed-sub-gstc-bangla",
          tpl,
          year,
          year + i + 2
        )
      );
    }

    // 15 English
    for (let i = 0; i < 15; i++) {
      const tpl = ENGLISH_CONCEPTS[i % ENGLISH_CONCEPTS.length];
      all.push(
        buildFromTemplate(
          `gstc-${year}-eng-${String(i + 1).padStart(2, "0")}`,
          "seed-sub-gstc-english",
          tpl,
          year,
          year + i + 3
        )
      );
    }
  }

  return all;
}
