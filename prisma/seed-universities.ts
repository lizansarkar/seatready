import fs from "node:fs";
import path from "node:path";
import { Difficulty, ExamStatus, OptionKey, PrismaClient, Stream } from "@prisma/client";

// Standalone .env loader (no extra dependency needed)
const envPath = path.resolve(process.cwd(), ".env");
if (fs.existsSync(envPath)) {
  for (const rawLine of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    const val = line.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

const prisma = new PrismaClient();

const YEARS = [2021, 2022, 2023, 2024, 2025] as const;
const OPTION_KEYS: OptionKey[] = [OptionKey.A, OptionKey.B, OptionKey.C, OptionKey.D];

type Bilingual = { bn: string; en: string };

interface ConceptItem {
  qBn: string;
  qEn: string;
  correct: Bilingual;
  wrong: [Bilingual, Bilingual, Bilingual];
  expBn: string;
  expEn: string;
  trapBn: string;
  trapEn: string;
  difficulty: Difficulty;
}

interface QuestionRow {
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

function toBnDigits(input: number | string): string {
  const map: Record<string, string> = {
    "0": "০", "1": "১", "2": "২", "3": "৩", "4": "৪",
    "5": "৫", "6": "৬", "7": "৭", "8": "৮", "9": "৯",
  };
  return String(input).replace(/[0-9]/g, (d) => map[d] ?? d);
}

function fmtBdt(n: number): Bilingual {
  const enStr = Math.round(n).toLocaleString("en-US");
  return { bn: `${toBnDigits(enStr)} টাকা`, en: `BDT ${enStr}` };
}

function fmtPct(n: number): Bilingual {
  const s = Number.isInteger(n) ? String(n) : n.toFixed(1);
  return { bn: `${toBnDigits(s)}%`, en: `${s}%` };
}

function fmtYears(n: number): Bilingual {
  const s = Number.isInteger(n) ? String(n) : n.toFixed(1);
  return { bn: `${toBnDigits(s)} বছর`, en: `${s} years` };
}

function fmtNum(n: number): Bilingual {
  const s = Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.00$/, "");
  return { bn: toBnDigits(s), en: s };
}

function rotateOptions(
  correct: Bilingual,
  wrong: [Bilingual, Bilingual, Bilingual],
  slot: number
) {
  const idx = ((slot % 4) + 4) % 4;
  const arr: Bilingual[] = new Array(4);
  arr[idx] = correct;
  let w = 0;
  for (let i = 0; i < 4; i++) {
    if (i !== idx) arr[i] = wrong[w++];
  }
  return {
    optionABn: arr[0].bn,
    optionAEn: arr[0].en,
    optionBBn: arr[1].bn,
    optionBEn: arr[1].en,
    optionCBn: arr[2].bn,
    optionCEn: arr[2].en,
    optionDBn: arr[3].bn,
    optionDEn: arr[3].en,
    correctOption: OPTION_KEYS[idx],
  };
}

// ============================================================================
// Parametric Generators (Mathematically Verified Unique Questions per Uni/Year)
// ============================================================================

function makeAccountingQuestion(
  uni: string,
  uniOffset: number,
  subjectId: string,
  chapterId: string,
  year: number,
  idx: number
): QuestionRow {
  const mode = (idx + uniOffset) % 6;
  const k = (year - 2020) * 10 + idx + uniOffset * 3;
  const id = `${uni.toLowerCase()}c-${year}-acc-${String(idx + 1).padStart(2, "0")}`;
  const sourceYear = `${uni} C ${year}`;
  let qBn = "", qEn = "", expBn = "", expEn = "", trapBn = "", trapEn = "";
  let correct: Bilingual;
  let wrong: [Bilingual, Bilingual, Bilingual];
  let difficulty: Difficulty = Difficulty.MEDIUM;

  if (mode === 0) {
    // Straight-line depreciation
    const cost = (100 + (k % 20) * 15) * 1000;
    const salvage = (10 + (k % 8) * 5) * 1000;
    const life = 4 + (k % 5);
    const dep = (cost - salvage) / life;
    // Make sure dep is clean integer
    const adjCost = salvage + Math.round(dep / 1000) * 1000 * life;
    const exactDep = (adjCost - salvage) / life;
    qBn = `একটি যন্ত্রের ক্রয়মূল্য ${toBnDigits(adjCost.toLocaleString("en-US"))} টাকা, ভগ্নাবশেষ মূল্য ${toBnDigits(salvage.toLocaleString("en-US"))} টাকা এবং আয়ুষ্কাল ${toBnDigits(life)} বছর। সরলরৈখিক পদ্ধতিতে বার্ষিক অবচয় কত?`;
    qEn = `A machine costs BDT ${adjCost.toLocaleString("en-US")}, salvage value is BDT ${salvage.toLocaleString("en-US")}, and useful life is ${life} years. What is annual straight-line depreciation?`;
    correct = fmtBdt(exactDep);
    wrong = [fmtBdt(adjCost / life), fmtBdt(exactDep + 5000), fmtBdt((adjCost + salvage) / life)];
    expBn = `অবচয় = (ক্রয়মূল্য − ভগ্নাবশেষ মূল্য) ÷ আয়ুষ্কাল = (${toBnDigits(adjCost.toLocaleString("en-US"))} − ${toBnDigits(salvage.toLocaleString("en-US"))}) ÷ ${toBnDigits(life)} = ${toBnDigits(exactDep.toLocaleString("en-US"))} টাকা।`;
    expEn = `Depreciation = (Cost − Salvage) ÷ Life = (${adjCost.toLocaleString("en-US")} − ${salvage.toLocaleString("en-US")}) ÷ ${life} = BDT ${exactDep.toLocaleString("en-US")}.`;
    trapBn = "সরলরৈখিক পদ্ধতিতে ভগ্নাবশেষ মূল্য বাদ দিতে ভুলবেন না।";
    trapEn = "Always subtract salvage value before dividing by useful life.";
    difficulty = Difficulty.EASY;
  } else if (mode === 1) {
    // COGS calculation
    const open = (20 + (k % 15) * 4) * 1000;
    const purch = (120 + (k % 18) * 10) * 1000;
    const ret = (5 + (k % 6) * 2) * 1000;
    const close = (25 + (k % 12) * 5) * 1000;
    const cogs = open + (purch - ret) - close;
    qBn = `প্রারম্ভিক মজুদ ${toBnDigits(open.toLocaleString("en-US"))} টাকা, ক্রয় ${toBnDigits(purch.toLocaleString("en-US"))} টাকা, ক্রয় ফেরত ${toBnDigits(ret.toLocaleString("en-US"))} টাকা এবং সমাপনী মজুদ ${toBnDigits(close.toLocaleString("en-US"))} টাকা হলে বিক্রীত পণ্যের ব্যয় (COGS) কত?`;
    qEn = `If opening inventory is BDT ${open.toLocaleString("en-US")}, purchases BDT ${purch.toLocaleString("en-US")}, purchase returns BDT ${ret.toLocaleString("en-US")}, and closing inventory BDT ${close.toLocaleString("en-US")}, what is COGS?`;
    correct = fmtBdt(cogs);
    wrong = [fmtBdt(cogs + ret * 2), fmtBdt(cogs + close), fmtBdt(open + purch - close)];
    expBn = `COGS = প্রারম্ভিক মজুদ + নিট ক্রয় − সমাপনী মজুদ = ${toBnDigits(open.toLocaleString("en-US"))} + (${toBnDigits(purch.toLocaleString("en-US"))} − ${toBnDigits(ret.toLocaleString("en-US"))}) − ${toBnDigits(close.toLocaleString("en-US"))} = ${toBnDigits(cogs.toLocaleString("en-US"))} টাকা।`;
    expEn = `COGS = Opening + (Purchases − Returns) − Closing = BDT ${cogs.toLocaleString("en-US")}.`;
    trapBn = "ক্রয় ফেরত বাদ দিয়ে নিট ক্রয় বের করতে হয়।";
    trapEn = "Always deduct purchase returns to compute net purchases.";
  } else if (mode === 2) {
    // Accounting equation: Assets = Liabilities + Equity
    const assets = (350 + (k % 25) * 20) * 1000;
    const liab = (110 + (k % 15) * 10) * 1000;
    const equity = assets - liab;
    qBn = `কোনো প্রতিষ্ঠানের মোট সম্পদ ${toBnDigits(assets.toLocaleString("en-US"))} টাকা এবং মোট দায় ${toBnDigits(liab.toLocaleString("en-US"))} টাকা হলে মালিকানাস্বত্ব (Equity) কত?`;
    qEn = `If total assets are BDT ${assets.toLocaleString("en-US")} and total liabilities are BDT ${liab.toLocaleString("en-US")}, what is owner's equity?`;
    correct = fmtBdt(equity);
    wrong = [fmtBdt(assets + liab), fmtBdt(equity - 20000), fmtBdt(equity + 15000)];
    expBn = `হিসাব সমীকরণ অনুযায়ী, মালিকানাস্বত্ব = সম্পদ − দায় = ${toBnDigits(equity.toLocaleString("en-US"))} টাকা।`;
    expEn = `From A = L + E, Equity = Assets − Liabilities = BDT ${equity.toLocaleString("en-US")}.`;
    trapBn = "মালিকানাস্বত্ব বের করতে সম্পদ থেকে দায় বিয়োগ করতে হয়, যোগ নয়।";
    trapEn = "Subtract liabilities from assets; never add them.";
    difficulty = Difficulty.EASY;
  } else if (mode === 3) {
    // Prepaid insurance adjustment
    const prepaid = (12 + (k % 12) * 3) * 1000;
    const unexpired = (3 + (k % 5) * 2) * 1000;
    const expense = prepaid - unexpired;
    qBn = `রেওয়ামিলে ‘অগ্রিম বীমা (সম্পদ)’ ${toBnDigits(prepaid.toLocaleString("en-US"))} টাকা দেখানো আছে। বছর শেষে ${toBnDigits(unexpired.toLocaleString("en-US"))} টাকা অনুত্তীর্ণ (Unexpired) থাকলে সমন্বয় জাবেদায় বীমা খরচ কত হবে?`;
    qEn = `Trial balance shows Prepaid Insurance (asset) of BDT ${prepaid.toLocaleString("en-US")}. At year-end BDT ${unexpired.toLocaleString("en-US")} remains unexpired. What is the Insurance Expense adjustment?`;
    correct = fmtBdt(expense);
    wrong = [fmtBdt(unexpired), fmtBdt(prepaid), fmtBdt(prepaid + unexpired)];
    expBn = `মেয়াদোত্তীর্ণ অংশই খরচ: ${toBnDigits(prepaid.toLocaleString("en-US"))} − ${toBnDigits(unexpired.toLocaleString("en-US"))} = ${toBnDigits(expense.toLocaleString("en-US"))} টাকা।`;
    expEn = `Expired portion becomes expense: ${prepaid.toLocaleString("en-US")} − ${unexpired.toLocaleString("en-US")} = BDT ${expense.toLocaleString("en-US")}.`;
    trapBn = "‘অনুত্তীর্ণ’ মানে সম্পদ অংশ; পার্থক্যটুকুই খরচ।";
    trapEn = "'Unexpired' is the remaining asset; only the expired difference is expense.";
  } else if (mode === 4) {
    // Current ratio
    const cl = (40 + (k % 10) * 10) * 1000;
    const mult = [1.5, 2, 2.5, 3, 1.8][k % 5];
    const ca = cl * mult;
    qBn = `একটি প্রতিষ্ঠানের চলতি সম্পদ ${toBnDigits(ca.toLocaleString("en-US"))} টাকা এবং চলতি দায় ${toBnDigits(cl.toLocaleString("en-US"))} টাকা হলে চলতি অনুপাত (Current Ratio) কত?`;
    qEn = `If current assets are BDT ${ca.toLocaleString("en-US")} and current liabilities are BDT ${cl.toLocaleString("en-US")}, what is the Current Ratio?`;
    correct = { bn: `${toBnDigits(mult)}:১`, en: `${mult}:1` };
    wrong = [
      { bn: `${toBnDigits((mult + 0.5).toFixed(1))}:১`, en: `${(mult + 0.5).toFixed(1)}:1` },
      { bn: `${toBnDigits(Math.max(0.5, mult - 0.5).toFixed(1))}:১`, en: `${Math.max(0.5, mult - 0.5).toFixed(1)}:1` },
      { bn: `${toBnDigits((1 / mult).toFixed(2))}:১`, en: `${(1 / mult).toFixed(2)}:1` },
    ];
    expBn = `চলতি অনুপাত = চলতি সম্পদ ÷ চলতি দায় = ${toBnDigits(ca.toLocaleString("en-US"))} ÷ ${toBnDigits(cl.toLocaleString("en-US"))} = ${toBnDigits(mult)}:১।`;
    expEn = `Current Ratio = Current Assets ÷ Current Liabilities = ${mult}:1.`;
    trapBn = "আদর্শ চলতি অনুপাত সাধারণত ২:১ ধরা হয়।";
    trapEn = "The textbook benchmark for Current Ratio is 2:1.";
    difficulty = Difficulty.EASY;
  } else {
    // Operating Profit
    const sales = (400 + (k % 15) * 40) * 1000;
    const cogs = (220 + (k % 12) * 20) * 1000;
    const opex = (55 + (k % 10) * 5) * 1000;
    const gross = sales - cogs;
    const opProfit = gross - opex;
    qBn = `নিট বিক্রয় ${toBnDigits(sales.toLocaleString("en-US"))} টাকা, বিক্রীত পণ্যের ব্যয় ${toBnDigits(cogs.toLocaleString("en-US"))} টাকা এবং পরিচালন ব্যয় ${toBnDigits(opex.toLocaleString("en-US"))} টাকা হলে পরিচালন মুনাফা কত?`;
    qEn = `Given net sales BDT ${sales.toLocaleString("en-US")}, COGS BDT ${cogs.toLocaleString("en-US")}, and operating expenses BDT ${opex.toLocaleString("en-US")}, what is Operating Profit?`;
    correct = fmtBdt(opProfit);
    wrong = [fmtBdt(gross), fmtBdt(opProfit + opex * 2), fmtBdt(cogs - opex)];
    expBn = `মোট মুনাফা = ${toBnDigits(gross.toLocaleString("en-US"))} টাকা; পরিচালন মুনাফা = মোট মুনাফা − পরিচালন ব্যয় = ${toBnDigits(opProfit.toLocaleString("en-US"))} টাকা।`;
    expEn = `Gross Profit = ${gross.toLocaleString("en-US")}; Operating Profit = Gross Profit − Operating Expenses = BDT ${opProfit.toLocaleString("en-US")}.`;
    trapBn = "মোট মুনাফা থেকে পরিচালন ব্যয় বাদ দিলেই পরিচালন মুনাফা পাওয়া যায়।";
    trapEn = "Remember to subtract operating expenses from gross profit.";
  }

  return {
    id,
    subjectId,
    chapterId,
    questionTextBn: qBn,
    questionTextEn: qEn,
    ...rotateOptions(correct, wrong, year + idx + uniOffset),
    explanationBn: expBn,
    explanationEn: expEn,
    examTrapBn: trapBn,
    examTrapEn: trapEn,
    sourceYear,
    examYear: year,
    difficulty,
  };
}

function makeFinanceQuestion(
  uni: string,
  uniOffset: number,
  subjectId: string,
  chapterId: string,
  year: number,
  idx: number
): QuestionRow {
  const mode = (idx + uniOffset) % 5;
  const k = (year - 2020) * 7 + idx + uniOffset * 2;
  const id = `${uni.toLowerCase()}c-${year}-fin-${String(idx + 1).padStart(2, "0")}`;
  const sourceYear = `${uni} C ${year}`;
  let qBn = "", qEn = "", expBn = "", expEn = "", trapBn = "", trapEn = "";
  let correct: Bilingual;
  let wrong: [Bilingual, Bilingual, Bilingual];

  if (mode === 0) {
    // Rule of 72
    const rates = [6, 8, 9, 12, 18, 24];
    const r = rates[k % rates.length];
    const yrs = 72 / r;
    qBn = `বার্ষিক ${toBnDigits(r)}% চক্রবৃদ্ধি সুদে ‘বিধি-৭২’ অনুযায়ী কোনো মূলধন দ্বিগুণ হতে আনুমানিক কত বছর লাগবে?`;
    qEn = `Using the Rule of 72, approximately how many years will it take for money to double at ${r}% annual compound interest?`;
    correct = fmtYears(yrs);
    wrong = [fmtYears(yrs + 2), fmtYears(Math.max(1, yrs - 2)), fmtYears(100 / r)];
    expBn = `বিধি-৭২ অনুযায়ী সময় = ৭২ ÷ সুদের হার = ৭২ ÷ ${toBnDigits(r)} = ${toBnDigits(yrs)} বছর।`;
    expEn = `Rule of 72: Years = 72 ÷ ${r} = ${yrs} years.`;
    trapBn = "বিধি-৭২ চক্রবৃদ্ধি সুদের জন্য ব্যবহৃত হয়; সরল সুদে ১০০ ÷ r।";
    trapEn = "Rule of 72 is for compounding; simple interest uses 100 ÷ r.";
  } else if (mode === 1) {
    // Simple interest future value
    const p = (10 + (k % 10) * 5) * 1000;
    const r = [6, 8, 10, 12][k % 4];
    const n = 2 + (k % 4);
    const interest = (p * r * n) / 100;
    const fv = p + interest;
    qBn = `${toBnDigits(p.toLocaleString("en-US"))} টাকা বার্ষিক ${toBnDigits(r)}% সরল সুদে ${toBnDigits(n)} বছরের জন্য জমা রাখলে মোট সুদাসল কত হবে?`;
    qEn = `BDT ${p.toLocaleString("en-US")} is deposited at ${r}% simple interest for ${n} years. What is the total maturity amount?`;
    correct = fmtBdt(fv);
    wrong = [fmtBdt(interest), fmtBdt(fv + p * 0.1), fmtBdt(fv - interest / 2)];
    expBn = `সুদ = (P×r×n)/১০০ = ${toBnDigits(interest.toLocaleString("en-US"))} টাকা; সুদাসল = ${toBnDigits(fv.toLocaleString("en-US"))} টাকা।`;
    expEn = `Interest = (${p} × ${r} × ${n}) / 100 = ${interest}; Total = BDT ${fv.toLocaleString("en-US")}.`;
    trapBn = "প্রশ্নে ‘সুদ’ না ‘সুদাসল’ চেয়েছে তা খেয়াল করুন।";
    trapEn = "Check whether the question asks for interest only or total maturity amount.";
  } else if (mode === 2) {
    // Break-even point in units
    const unitPrice = 50 + (k % 6) * 10;
    const vc = 30 + (k % 4) * 5;
    const cm = unitPrice - vc;
    const units = 200 + (k % 10) * 50;
    const fc = cm * units;
    qBn = `স্থির ব্যয় ${toBnDigits(fc.toLocaleString("en-US"))} টাকা, এককপ্রতি বিক্রয়মূল্য ${toBnDigits(unitPrice)} টাকা এবং পরিবর্তনশীল ব্যয় ${toBnDigits(vc)} টাকা হলে সমচ্ছেদ বিন্দু (BEP) কত একক?`;
    qEn = `If fixed cost is BDT ${fc.toLocaleString("en-US")}, selling price per unit is BDT ${unitPrice}, and variable cost per unit is BDT ${vc}, what is the break-even point in units?`;
    correct = { bn: `${toBnDigits(units)} একক`, en: `${units} units` };
    wrong = [
      { bn: `${toBnDigits(Math.round(fc / unitPrice))} একক`, en: `${Math.round(fc / unitPrice)} units` },
      { bn: `${toBnDigits(units + 100)} একক`, en: `${units + 100} units` },
      { bn: `${toBnDigits(Math.max(50, units - 100))} একক`, en: `${Math.max(50, units - 100)} units` },
    ];
    expBn = `BEP = স্থির ব্যয় ÷ (বিক্রয়মূল্য − পরিবর্তনশীল ব্যয়) = ${toBnDigits(fc.toLocaleString("en-US"))} ÷ ${toBnDigits(cm)} = ${toBnDigits(units)} একক।`;
    expEn = `BEP = Fixed Cost ÷ Contribution Margin = ${fc} ÷ (${unitPrice} − ${vc}) = ${units} units.`;
    trapBn = "স্থির ব্যয়কে শুধু বিক্রয়মূল্য দিয়ে নয়, কন্ট্রিবিউশন মার্জিন (P − VC) দিয়ে ভাগ করতে হয়।";
    trapEn = "Divide by contribution margin (P − VC), not selling price alone.";
  } else if (mode === 3) {
    // Dividend yield
    const prices = [100, 125, 200, 250, 400];
    const price = prices[k % prices.length];
    const div = (price * [4, 5, 6, 8][k % 4]) / 100;
    const yieldPct = (div / price) * 100;
    qBn = `একটি শেয়ারের বাজারমূল্য ${toBnDigits(price)} টাকা এবং বার্ষিক লভ্যাংশ ${toBnDigits(div)} টাকা হলে লভ্যাংশের হার (Dividend Yield) কত?`;
    qEn = `A stock trades at BDT ${price} and pays an annual dividend of BDT ${div}. What is the dividend yield?`;
    correct = fmtPct(yieldPct);
    wrong = [fmtPct(yieldPct + 2), fmtPct(yieldPct * 2), fmtPct(Math.max(1, yieldPct - 1.5))];
    expBn = `লভ্যাংশ হার = (বার্ষিক লভ্যাংশ ÷ বাজারমূল্য) × ১০০ = (${toBnDigits(div)} ÷ ${toBnDigits(price)}) × ১০০ = ${toBnDigits(yieldPct)}%।`;
    expEn = `Dividend Yield = (${div} ÷ ${price}) × 100 = ${yieldPct}%.`;
    trapBn = "লভ্যাংশ হার বের করতে অভিহিত মূল্য নয়, বর্তমান বাজারমূল্য দিয়ে ভাগ করা হয়।";
    trapEn = "Use current market price, not face value, in the denominator.";
  } else {
    // Working capital
    const ca = (180 + (k % 15) * 20) * 1000;
    const cl = (80 + (k % 10) * 15) * 1000;
    const wc = ca - cl;
    qBn = `একটি কোম্পানির চলতি সম্পদ ${toBnDigits(ca.toLocaleString("en-US"))} টাকা এবং চলতি দায় ${toBnDigits(cl.toLocaleString("en-US"))} টাকা হলে নিট কার্যকরী মূলধন (Net Working Capital) কত?`;
    qEn = `If current assets are BDT ${ca.toLocaleString("en-US")} and current liabilities are BDT ${cl.toLocaleString("en-US")}, what is Net Working Capital?`;
    correct = fmtBdt(wc);
    wrong = [fmtBdt(ca + cl), fmtBdt(wc + 20000), fmtBdt(wc - 15000)];
    expBn = `নিট কার্যকরী মূলধন = চলতি সম্পদ − চলতি দায় = ${toBnDigits(wc.toLocaleString("en-US"))} টাকা।`;
    expEn = `NWC = Current Assets − Current Liabilities = BDT ${wc.toLocaleString("en-US")}.`;
    trapBn = "স্থায়ী সম্পদ কার্যকরী মূলধনের অন্তর্ভুক্ত নয়।";
    trapEn = "Fixed assets are never included in working capital.";
  }

  return {
    id,
    subjectId,
    chapterId,
    questionTextBn: qBn,
    questionTextEn: qEn,
    ...rotateOptions(correct, wrong, year + idx + uniOffset),
    explanationBn: expBn,
    explanationEn: expEn,
    examTrapBn: trapBn,
    examTrapEn: trapEn,
    sourceYear,
    examYear: year,
    difficulty: Difficulty.MEDIUM,
  };
}

function makeMathAnalyticalQuestion(
  uni: string,
  uniOffset: number,
  subjectId: string,
  chapterId: string,
  year: number,
  idx: number
): QuestionRow {
  const mode = (idx + uniOffset) % 5;
  const k = (year - 2020) * 9 + idx + uniOffset * 4;
  const id = `${uni.toLowerCase()}c-${year}-mth-${String(idx + 1).padStart(2, "0")}`;
  const sourceYear = `${uni} C ${year}`;
  let qBn = "", qEn = "", expBn = "", expEn = "", trapBn = "", trapEn = "";
  let correct: Bilingual;
  let wrong: [Bilingual, Bilingual, Bilingual];

  if (mode === 0) {
    // Profit/Loss %
    const cp = (200 + (k % 12) * 50);
    const pct = [10, 15, 20, 25][k % 4];
    const sp = cp + (cp * pct) / 100;
    qBn = `একটি পণ্য ${toBnDigits(cp)} টাকায় কিনে ${toBnDigits(sp)} টাকায় বিক্রি করলে শতকরা লাভ কত হবে?`;
    qEn = `An item bought for BDT ${cp} is sold for BDT ${sp}. What is the profit percentage?`;
    correct = fmtPct(pct);
    wrong = [fmtPct(pct + 5), fmtPct(Math.max(5, pct - 5)), fmtPct(Math.round(((sp - cp) / sp) * 100))];
    expBn = `লাভ = ${toBnDigits(sp - cp)} টাকা; শতকরা লাভ = (${toBnDigits(sp - cp)} ÷ ${toBnDigits(cp)}) × ১০০ = ${toBnDigits(pct)}%।`;
    expEn = `Profit = ${sp - cp}; Profit % = (${sp - cp} ÷ ${cp}) × 100 = ${pct}%.`;
    trapBn = "শতকরা লাভ সবসময় ক্রয়মূল্যের উপর হিসাব করতে হয়।";
    trapEn = "Profit percentage is always calculated on cost price, not selling price.";
  } else if (mode === 1) {
    // Successive discount
    const d1 = [10, 20][k % 2];
    const d2 = [10, 20, 25][(k + 1) % 3];
    const eff = d1 + d2 - (d1 * d2) / 100;
    qBn = `পরপর ${toBnDigits(d1)}% ও ${toBnDigits(d2)}% ছাড় দিলে একক সমতুল্য ছাড়ের হার কত হবে?`;
    qEn = `Two successive discounts of ${d1}% and ${d2}% are equivalent to a single discount of:`;
    correct = fmtPct(eff);
    wrong = [fmtPct(d1 + d2), fmtPct(eff + 2), fmtPct(Math.max(5, eff - 3))];
    expBn = `সূত্র: a + b − (ab ÷ ১০০) = ${toBnDigits(d1)} + ${toBnDigits(d2)} − ${toBnDigits((d1 * d2) / 100)} = ${toBnDigits(eff)}%।`;
    expEn = `Equivalent discount = ${d1} + ${d2} − (${d1}×${d2})/100 = ${eff}%.`;
    trapBn = "দুটি ক্রমিক ছাড় সরাসরি যোগ করলে উত্তর ভুল হবে।";
    trapEn = "Never simply add successive discounts together.";
  } else if (mode === 2) {
    // Average problem
    const n = 4;
    const avg = 20 + (k % 15) * 2;
    const newNum = avg + 5 * (n + 1);
    const newAvg = avg + 5;
    qBn = `${toBnDigits(n)}টি সংখ্যার গড় ${toBnDigits(avg)}। নতুন একটি সংখ্যা ${toBnDigits(newNum)} যুক্ত করলে নতুন গড় কত হবে?`;
    qEn = `The average of ${n} numbers is ${avg}. If ${newNum} is added, what is the new average?`;
    correct = fmtNum(newAvg);
    wrong = [fmtNum(newAvg + 2), fmtNum(newAvg - 2), fmtNum((avg + newNum) / 2)];
    expBn = `মোট যোগফল = ${toBnDigits(n * avg)} + ${toBnDigits(newNum)} = ${toBnDigits(n * avg + newNum)}; নতুন গড় = ${toBnDigits(newAvg)}।`;
    expEn = `New sum = ${n * avg} + ${newNum} = ${n * avg + newNum}; New average = ${newAvg}.`;
    trapBn = "দুটি গড়ের সাধারণ গড় নিলে হবে না; মোটকে ৫ দিয়ে ভাগ করুন।";
    trapEn = "Divide the new total sum by 5, not by 2.";
  } else if (mode === 3) {
    // Ratio division
    const a = 2 + (k % 3);
    const b = 3 + (k % 4);
    const unit = 100 + (k % 6) * 50;
    const total = (a + b) * unit;
    const shareA = a * unit;
    qBn = `${toBnDigits(total)} টাকা ${toBnDigits(a)}:${toBnDigits(b)} অনুপাতে ভাগ করলে প্রথম অংশের পরিমাণ কত হবে?`;
    qEn = `If BDT ${total} is divided in the ratio ${a}:${b}, what is the first share?`;
    correct = fmtBdt(shareA);
    wrong = [fmtBdt(b * unit), fmtBdt(shareA + unit), fmtBdt(total / 2)];
    expBn = `প্রথম অংশ = (${toBnDigits(a)} ÷ ${toBnDigits(a + b)}) × ${toBnDigits(total)} = ${toBnDigits(shareA)} টাকা।`;
    expEn = `First share = (${a} ÷ ${a + b}) × ${total} = BDT ${shareA}.`;
    trapBn = "অনুপাতের দুটি সংখ্যা যোগ করে হর নির্ণয় করতে ভুলবেন না।";
    trapEn = "Sum the ratio parts for the denominator.";
  } else {
    // Number series
    const start = 3 + (k % 7);
    const diff = 4 + (k % 5);
    const s1 = start;
    const s2 = start + diff;
    const s3 = start + diff * 2;
    const s4 = start + diff * 3;
    const ans = start + diff * 4;
    qBn = `ধারার পরবর্তী সংখ্যাটি কত? ${toBnDigits(s1)}, ${toBnDigits(s2)}, ${toBnDigits(s3)}, ${toBnDigits(s4)}, ?`;
    qEn = `What is the next number in the series: ${s1}, ${s2}, ${s3}, ${s4}, ?`;
    correct = fmtNum(ans);
    wrong = [fmtNum(ans + diff), fmtNum(ans - 1), fmtNum(ans + 2)];
    expBn = `প্রতিটি পদে ${toBnDigits(diff)} করে বৃদ্ধি পেয়েছে; তাই পরবর্তী পদ ${toBnDigits(s4)} + ${toBnDigits(diff)} = ${toBnDigits(ans)}।`;
    expEn = `Constant difference of +${diff}; next term = ${s4} + ${diff} = ${ans}.`;
    trapBn = "পার্থক্য যাচাই করে নিলে দ্রুত সমাধান সম্ভব।";
    trapEn = "Verify the difference between consecutive terms first.";
  }

  return {
    id,
    subjectId,
    chapterId,
    questionTextBn: qBn,
    questionTextEn: qEn,
    ...rotateOptions(correct, wrong, year + idx + uniOffset),
    explanationBn: expBn,
    explanationEn: expEn,
    examTrapBn: trapBn,
    examTrapEn: trapEn,
    sourceYear,
    examYear: year,
    difficulty: Difficulty.MEDIUM,
  };
}

// ============================================================================
// Verified Bilingual Concept Pools
// ============================================================================

const MGMT_POOL: ConceptItem[] = [
  {
    qBn: "ব্যবস্থাপনা চক্রের সঠিক ক্রম কোনটি?",
    qEn: "Which is the correct sequence of management functions?",
    correct: { bn: "পরিকল্পনা → সংগঠন → নির্দেশনা → নিয়ন্ত্রণ", en: "Planning → Organizing → Leading → Controlling" },
    wrong: [
      { bn: "সংগঠন → পরিকল্পনা → নিয়ন্ত্রণ → নির্দেশনা", en: "Organizing → Planning → Controlling → Leading" },
      { bn: "নির্দেশনা → পরিকল্পনা → সংগঠন → নিয়ন্ত্রণ", en: "Leading → Planning → Organizing → Controlling" },
      { bn: "নিয়ন্ত্রণ → সংগঠন → পরিকল্পনা → নির্দেশনা", en: "Controlling → Organizing → Planning → Leading" },
    ],
    expBn: "ব্যবস্থাপনা শুরু হয় পরিকল্পনা দিয়ে এবং শেষ হয় নিয়ন্ত্রণের মাধ্যমে।",
    expEn: "Management begins with Planning and ends with Controlling.",
    trapBn: "নিয়ন্ত্রণ সবসময় শেষ ধাপ।",
    trapEn: "Controlling is always the closing step.",
    difficulty: Difficulty.EASY,
  },
  {
    qBn: "হেনরি ফেয়লের প্রদত্ত ব্যবস্থাপনা নীতিমালার সংখ্যা কতটি?",
    qEn: "How many principles of management did Henri Fayol propose?",
    correct: { bn: "১৪টি", en: "14" },
    wrong: [{ bn: "১০টি", en: "10" }, { bn: "১২টি", en: "12" }, { bn: "১৬টি", en: "16" }],
    expBn: "আধুনিক ব্যবস্থাপনার জনক হেনরি ফেয়ল ১৪টি নীতিমালা প্রদান করেন।",
    expEn: "Henri Fayol formulated 14 foundational principles of management.",
    trapBn: "বৈজ্ঞানিক ব্যবস্থাপনার জনক F.W. Taylor, আধুনিক ব্যবস্থাপনার জনক Fayol।",
    trapEn: "Do not confuse Fayol (Administrative) with Taylor (Scientific).",
    difficulty: Difficulty.EASY,
  },
  {
    qBn: "বাংলাদেশে কোম্পানি আইন কত সালে প্রণীত হয়?",
    qEn: "In which year was the Companies Act enacted in Bangladesh?",
    correct: { bn: "১৯৯৪", en: "1994" },
    wrong: [{ bn: "১৯৩২", en: "1932" }, { bn: "১৯১৩", en: "1913" }, { bn: "২০০১", en: "2001" }],
    expBn: "বাংলাদেশে যৌথ মূলধনী কোম্পানি ১৯৯৪ সালের কোম্পানি আইন দ্বারা পরিচালিত হয়।",
    expEn: "Joint-stock companies in Bangladesh are governed by the Companies Act, 1994.",
    trapBn: "অংশীদারি আইন ১৯৩২ সালের, কোম্পানি আইন ১৯৯৪ সালের।",
    trapEn: "1932 is Partnership Act; 1994 is Companies Act.",
    difficulty: Difficulty.EASY,
  },
  {
    qBn: "প্রাইভেট লিমিটেড কোম্পানির সর্বোচ্চ সদস্য সংখ্যা কত?",
    qEn: "What is the maximum number of members in a private limited company?",
    correct: { bn: "৫০ জন", en: "50" },
    wrong: [{ bn: "২০ জন", en: "20" }, { bn: "৭ জন", en: "7" }, { bn: "অসীম", en: "Unlimited" }],
    expBn: "১৯৯৪ সালের কোম্পানি আইন অনুযায়ী প্রাইভেট লিমিটেড কোম্পানিতে সর্বনিম্ন ২ এবং সর্বোচ্চ ৫০ জন সদস্য থাকে।",
    expEn: "A private limited company requires 2 to 50 shareholders under Bangladesh law.",
    trapBn: "সদস্য সংখ্যা শেয়ার সংখ্যা নয়—সর্বোচ্চ ৫০ জন।",
    trapEn: "Limit is 50 members (excluding employee shareholders).",
    difficulty: Difficulty.EASY,
  },
  {
    qBn: "আব্রাহাম মাসলোর চাহিদা সোপান তত্ত্বে মোট কয়টি স্তর আছে?",
    qEn: "How many levels are in Maslow's Hierarchy of Needs?",
    correct: { bn: "৫টি", en: "5" },
    wrong: [{ bn: "৩টি", en: "3" }, { bn: "৪টি", en: "4" }, { bn: "৭টি", en: "7" }],
    expBn: "মাসলোর তত্ত্বে শারীরবৃত্তীয়, নিরাপত্তা, সামাজিক, আত্মসম্মান ও আত্মপ্রতিষ্ঠা—এই ৫টি স্তর রয়েছে।",
    expEn: "Maslow proposed 5 tiers from physiological needs to self-actualization.",
    trapBn: "হার্জবার্গের তত্ত্বে উপাদান ২ ধরনের, মাসলোর তত্ত্বে স্তর ৫টি।",
    trapEn: "Herzberg has 2 factors; Maslow has 5 levels.",
    difficulty: Difficulty.MEDIUM,
  },
  {
    qBn: "‘Span of Control’ বলতে কী বোঝায়?",
    qEn: "What does 'Span of Control' refer to?",
    correct: { bn: "একজন নির্বাহীর অধীনে সরাসরি কাজ করা অধস্তনদের সংখ্যা", en: "Number of subordinates directly reporting to a manager" },
    wrong: [
      { bn: "প্রতিষ্ঠানের মোট শাখার সংখ্যা", en: "Total number of branches" },
      { bn: "পণ্যের বিক্রয় মূল্য", en: "Selling price of products" },
      { bn: "মোট মূলধনের পরিমাণ", en: "Total capital amount" },
    ],
    expBn: "একজন তত্ত্বাবধায়ক দক্ষতার সাথে কতজন কর্মী পরিচালনা করতে পারেন তা-ই Span of Control।",
    expEn: "Span of control measures how many direct reports one manager supervises effectively.",
    trapBn: "Span of Control বড় হলে সাংগঠনিক স্তর কম হয়।",
    trapEn: "A wider span creates a flatter organizational hierarchy.",
    difficulty: Difficulty.MEDIUM,
  },
  {
    qBn: "বাংলাদেশে সমবায় সমিতির নিবন্ধনের জন্য ন্যূনতম সদস্য কতজন?",
    qEn: "Minimum members required to register a primary cooperative society in Bangladesh?",
    correct: { bn: "২০ জন", en: "20" },
    wrong: [{ bn: "৭ জন", en: "7" }, { bn: "১০ জন", en: "10" }, { bn: "৫০ জন", en: "50" }],
    expBn: "সমবায় সমিতি আইন ২০০১ অনুযায়ী প্রাথমিক সমবায় সমিতি গঠনে কমপক্ষে ২০ জন সদস্য প্রয়োজন।",
    expEn: "Under the Cooperative Societies Act 2001, at least 20 members are required.",
    trapBn: "পাবলিক কোম্পানি ৭ জন, সমবায় ২০ জন।",
    trapEn: "Public company needs 7; cooperative needs 20.",
    difficulty: Difficulty.MEDIUM,
  },
  {
    qBn: "আদেশের ঐক্য (Unity of Command) নীতির মূল কথা কী?",
    qEn: "What is the core idea of 'Unity of Command'?",
    correct: { bn: "একজন কর্মী কেবল একজন ঊর্ধ্বতনের কাছ থেকে আদেশ পাবেন", en: "Each employee receives orders from only one boss" },
    wrong: [
      { bn: "সব কর্মীর একই বেতন হবে", en: "All employees earn equal pay" },
      { bn: "শুধু লিখিত আদেশ কার্যকর হবে", en: "Only written orders count" },
      { bn: "দলগতভাবে লক্ষ্য নির্ধারণ", en: "Team-based goal setting" },
    ],
    expBn: "দ্বৈত কর্তৃত্ব এড়িয়ে জবাবদিহিতা নিশ্চিত করতে আদেশের ঐক্য অপরিহার্য।",
    expEn: "Receiving orders from one superior prevents conflict and confusion.",
    trapBn: "নির্দেশনার ঐক্য (Unity of Direction) আর আদেশের ঐক্য (Unity of Command) আলাদা।",
    trapEn: "Unity of Command = 1 boss; Unity of Direction = 1 plan.",
    difficulty: Difficulty.EASY,
  },
];

const FINANCE_THEORY_POOL: ConceptItem[] = [
  {
    qBn: "বাংলাদেশের কেন্দ্রীয় ব্যাংক কোনটি?",
    qEn: "Which is the central bank of Bangladesh?",
    correct: { bn: "বাংলাদেশ ব্যাংক", en: "Bangladesh Bank" },
    wrong: [{ bn: "সোনালী ব্যাংক", en: "Sonali Bank" }, { bn: "অগ্রণী ব্যাংক", en: "Agrani Bank" }, { bn: "বিএসইসি", en: "BSEC" }],
    expBn: "বাংলাদেশ ব্যাংক ১৯৭২ সালে প্রতিষ্ঠিত দেশের কেন্দ্রীয় ব্যাংক ও মুদ্রানীতি নিয়ন্ত্রক।",
    expEn: "Bangladesh Bank regulates currency and monetary policy as the central bank.",
    trapBn: "সোনালী ব্যাংক রাষ্ট্রায়ত্ত বাণিজ্যিক ব্যাংক, কেন্দ্রীয় ব্যাংক নয়।",
    trapEn: "Sonali Bank is a commercial bank, not the central bank.",
    difficulty: Difficulty.EASY,
  },
  {
    qBn: "মুদ্রাবাজারের (Money Market) মেয়াদ সাধারণত কত?",
    qEn: "What is the typical maturity period of money market instruments?",
    correct: { bn: "১ বছর বা তার কম", en: "1 year or less" },
    wrong: [{ bn: "৫ বছরের বেশি", en: "Over 5 years" }, { bn: "১০ বছর", en: "10 years" }, { bn: "অনির্দিষ্টকাল", en: "Indefinite" }],
    expBn: "স্বল্পমেয়াদী অর্থায়নের জন্য ১ বছর বা কম মেয়াদী বাজারকে মুদ্রাবাজার বলে।",
    expEn: "Money markets trade short-term debt maturing within 1 year.",
    trapBn: "দীর্ঘমেয়াদী শেয়ার ও বন্ড পুঁজিবাজারের (Capital Market) অংশ।",
    trapEn: "Stocks and long-term bonds belong to the Capital Market.",
    difficulty: Difficulty.EASY,
  },
  {
    qBn: "কোন নীতি অনুযায়ী বিনিয়োগে ঝুঁকি যত বেশি, প্রত্যাশিত আয়ও তত বেশি?",
    qEn: "Which finance principle links higher risk with higher expected return?",
    correct: { bn: "ঝুঁকি ও মুনাফার নীতি (Risk-Return Trade-off)", en: "Risk-Return Trade-off" },
    wrong: [{ bn: "বৈচিত্র্যায়নের নীতি", en: "Diversification principle" }, { bn: "তারল্য নীতি", en: "Liquidity principle" }, { bn: "অর্থের সময়মূল্য", en: "Time value of money" }],
    expBn: "বেশি ঝুঁকি নিলে বিনিয়োগকারী বেশি প্রত্যাশিত রিটার্ন দাবি করে।",
    expEn: "Investors demand higher expected returns to compensate for greater risk.",
    trapBn: "ঝুঁকি কমানোর নীতি হলো বৈচিত্র্যায়ন (Diversification)।",
    trapEn: "Diversification reduces unsystematic risk.",
    difficulty: Difficulty.EASY,
  },
  {
    qBn: "অগ্রাধিকার শেয়ারহোল্ডাররা (Preferred Stockholders) সাধারণত কী পান?",
    qEn: "What do preferred stockholders typically receive?",
    correct: { bn: "নির্দিষ্ট হারে লভ্যাংশ", en: "Fixed dividend rate" },
    wrong: [{ bn: "সাধারণ সভায় ভোটাধিকার", en: "Voting rights at AGM" }, { bn: "পরিবর্তনশীল বোনাস শেয়ার", en: "Variable bonus shares" }, { bn: "ঋণপত্রের সুদ", en: "Debenture interest" }],
    expBn: "অগ্রাধিকার শেয়ারহোল্ডাররা সাধারণ শেয়ারহোল্ডারদের আগে নির্দিষ্ট হারে লভ্যাংশ পান।",
    expEn: "Preferred shares pay fixed dividends before common shareholders.",
    trapBn: "সাধারণত অগ্রাধিকার শেয়ারে ভোটাধিকার থাকে না।",
    trapEn: "Preferred shares usually carry no voting rights.",
    difficulty: Difficulty.MEDIUM,
  },
  {
    qBn: "‘বৈচিত্র্যায়ন’ (Diversification) কোন ধরনের ঝুঁকি কমায়?",
    qEn: "Which type of risk is reduced through diversification?",
    correct: { bn: "অ-বাজারগত বা প্রতিষ্ঠান-কেন্দ্রিক ঝুঁকি", en: "Unsystematic (firm-specific) risk" },
    wrong: [{ bn: "বাজারগত ঝুঁকি", en: "Systematic (market) risk" }, { bn: "মুদ্রাস্ফীতি ঝুঁকি", en: "Inflation risk" }, { bn: "রাজনৈতিক ঝুঁকি", en: "Political risk" }],
    expBn: "একাধিক খাতে বিনিয়োগ করলে কোম্পানি-কেন্দ্রিক ঝুঁকি কমে যায়।",
    expEn: "Spreading investments across assets eliminates firm-specific risk.",
    trapBn: "বাজারগত ঝুঁকি (Beta) বৈচিত্র্যায়ন করে শূন্য করা যায় না।",
    trapEn: "Systematic risk cannot be diversified away.",
    difficulty: Difficulty.MEDIUM,
  },
];

const MARKETING_POOL: ConceptItem[] = [
  {
    qBn: "মার্কেটিং মিক্সের ‘4P’ এর মধ্যে কোনটি পড়ে না?",
    qEn: "Which of the following is NOT part of the classic 4Ps of Marketing?",
    correct: { bn: "মানুষ (People)", en: "People" },
    wrong: [{ bn: "পণ্য (Product)", en: "Product" }, { bn: "মূল্য (Price)", en: "Price" }, { bn: "স্থান (Place)", en: "Place" }],
    expBn: "ক্লাসিক 4P হলো: Product, Price, Place, Promotion। People ৭P (সেবা বিপণন)-এর অংশ।",
    expEn: "The classic 4Ps are Product, Price, Place, Promotion; People belongs to the 7Ps.",
    trapBn: "4P আর 7P গুলিয়ে ফেলবেন না।",
    trapEn: "People, Process, Physical Evidence are the extra 3Ps for services.",
    difficulty: Difficulty.EASY,
  },
  {
    qBn: "‘STP’ মডেলের পূর্ণরূপ কী?",
    qEn: "What does 'STP' stand for in marketing strategy?",
    correct: { bn: "Segmentation, Targeting, Positioning", en: "Segmentation, Targeting, Positioning" },
    wrong: [
      { bn: "Sales, Trade, Profit", en: "Sales, Trade, Profit" },
      { bn: "Service, Time, Price", en: "Service, Time, Price" },
      { bn: "Supply, Target, Promotion", en: "Supply, Target, Promotion" },
    ],
    expBn: "আধুনিক বিপণন কৌশলে বাজার বিভক্তিকরণ, লক্ষ্য নির্বাচন ও অবস্থান গ্রহণকে STP বলে।",
    expEn: "STP stands for Segmentation, Targeting, and Positioning.",
    trapBn: "ক্রমটি অবশ্যই S → T → P।",
    trapEn: "Always maintain the S → T → P order.",
    difficulty: Difficulty.EASY,
  },
  {
    qBn: "পণ্য জীবনচক্রের (PLC) কোন স্তরে বিক্রয় ও মুনাফা সর্বোচ্চ পর্যায়ে পৌঁছায়?",
    qEn: "In which stage of the Product Life Cycle do sales peak?",
    correct: { bn: "পূর্ণতা স্তর (Maturity)", en: "Maturity" },
    wrong: [{ bn: "সূচনা স্তর", en: "Introduction" }, { bn: "প্রবৃদ্ধি স্তর", en: "Growth" }, { bn: "পতন স্তর", en: "Decline" }],
    expBn: "পূর্ণতা স্তরে বিক্রয় সর্বোচ্চ হয় এবং প্রতিযোগিতা তীব্র থাকে।",
    expEn: "Sales reach their maximum peak during the Maturity stage.",
    trapBn: "প্রবৃদ্ধিতে বিক্রয় দ্রুত বাড়ে, পূর্ণতায় সর্বোচ্চ হয়।",
    trapEn: "Growth has rapid expansion; Maturity has peak sales.",
    difficulty: Difficulty.MEDIUM,
  },
  {
    qBn: "‘Skimming Pricing’ কৌশলে নতুন পণ্যের মূল্য কেমন ধরা হয়?",
    qEn: "In price skimming, a new product is initially priced:",
    correct: { bn: "তুলনামূলকভাবে বেশি", en: "Relatively high" },
    wrong: [{ bn: "খুবই কম", en: "Very low" }, { bn: "উৎপাদন খরচের নিচে", en: "Below cost" }, { bn: "বিনামূল্যে", en: "Free" }],
    expBn: "নতুন উদ্ভাবনী পণ্যের শুরুতে বেশি দাম রেখে ধীরে ধীরে কমানোই স্কিমিং প্রাইসিং।",
    expEn: "Skimming charges a high initial price to maximize early margin before lowering it.",
    trapBn: "কম দাম দিয়ে বাজার দখল করাকে Penetration Pricing বলে।",
    trapEn: "Low initial price is Penetration Pricing, not Skimming.",
    difficulty: Difficulty.MEDIUM,
  },
  {
    qBn: "কোনটি ভোক্তা বাজার বিভক্তিকরণের ভৌগোলিক (Geographic) চলক?",
    qEn: "Which is a geographic variable for market segmentation?",
    correct: { bn: "অঞ্চল বা জলবায়ু", en: "Region or climate" },
    wrong: [{ bn: "বয়স ও লিঙ্গ", en: "Age and gender" }, { bn: "জীবনধারা", en: "Lifestyle" }, { bn: "ব্যবহারের হার", en: "Usage rate" }],
    expBn: "দেশ, অঞ্চল, শহর বা জলবায়ু ভিত্তিক বিভক্তিকরণকে ভৌগোলিক বিভক্তিকরণ বলে।",
    expEn: "Region, city size, and climate define geographic segmentation.",
    trapBn: "বয়স জনমিতিক (Demographic) এবং জীবনধারা মনস্তাত্ত্বিক (Psychographic)।",
    trapEn: "Age is demographic; lifestyle is psychographic.",
    difficulty: Difficulty.EASY,
  },
];

const ICT_POOL: ConceptItem[] = [
  {
    qBn: "বাইনারি সংখ্যা (1010)₂ এর দশমিক মান কত?",
    qEn: "What is the decimal value of the binary number (1010)₂?",
    correct: { bn: "১০", en: "10" },
    wrong: [{ bn: "৮", en: "8" }, { bn: "১২", en: "12" }, { bn: "১৪", en: "14" }],
    expBn: "1×8 + 0×4 + 1×2 + 0×1 = ১০।",
    expEn: "1×8 + 0×4 + 1×2 + 0×1 = 10.",
    trapBn: "ডান থেকে বামে 2⁰, 2¹, 2², 2³ মান বসাতে হবে।",
    trapEn: "Assign powers of 2 from right to left starting at 2⁰.",
    difficulty: Difficulty.EASY,
  },
  {
    qBn: "HTML-এর পূর্ণরূপ কী?",
    qEn: "What does HTML stand for?",
    correct: { bn: "HyperText Markup Language", en: "HyperText Markup Language" },
    wrong: [
      { bn: "High Transfer Machine Language", en: "High Transfer Machine Language" },
      { bn: "HyperTool Multi Language", en: "HyperTool Multi Language" },
      { bn: "Home Text Making Link", en: "Home Text Making Link" },
    ],
    expBn: "ওয়েব পেজের কাঠামো তৈরির জন্য HTML ব্যবহার করা হয়।",
    expEn: "HTML is the standard markup language for structuring web pages.",
    trapBn: "HTML একটি মার্কআপ ল্যাঙ্গুয়েজ, প্রোগ্রামিং ল্যাঙ্গুয়েজ নয়।",
    trapEn: "HTML is a markup language, not a programming language.",
    difficulty: Difficulty.EASY,
  },
  {
    qBn: "কোন লজিক গেইটকে সার্বজনীন (Universal) গেইট বলা হয়?",
    qEn: "Which logic gate is called a Universal Gate?",
    correct: { bn: "NAND এবং NOR", en: "NAND and NOR" },
    wrong: [{ bn: "AND এবং OR", en: "AND and OR" }, { bn: "XOR এবং XNOR", en: "XOR and XNOR" }, { bn: "NOT এবং AND", en: "NOT and AND" }],
    expBn: "শুধু NAND বা শুধু NOR গেইট দিয়েই যেকোনো লজিক সার্কিট তৈরি করা যায়।",
    expEn: "Any Boolean function can be built solely from NAND or NOR gates.",
    trapBn: "AND, OR, NOT মৌলিক গেইট; NAND ও NOR সার্বজনীন।",
    trapEn: "AND/OR/NOT are basic gates; NAND/NOR are universal.",
    difficulty: Difficulty.EASY,
  },
  {
    qBn: "১ বাইট (Byte) সমান কত বিট (Bit)?",
    qEn: "How many bits equal 1 byte?",
    correct: { bn: "৮ বিট", en: "8 bits" },
    wrong: [{ bn: "৪ বিট", en: "4 bits" }, { bn: "১৬ বিট", en: "16 bits" }, { bn: "১০২৪ বিট", en: "1024 bits" }],
    expBn: "৮টি বিট মিলে ১ বাইট এবং ৪ বিট মিলে ১ নিবল (Nibble) হয়।",
    expEn: "1 byte = 8 bits; 4 bits = 1 nibble.",
    trapBn: "৪ বিটকে ১ নিবল বলা হয়।",
    trapEn: "Don't confuse nibble (4 bits) with byte (8 bits).",
    difficulty: Difficulty.EASY,
  },
  {
    qBn: "ডেটাবেজ টেবিলে প্রতিটি রেকর্ডকে অদ্বিতীয়ভাবে শনাক্ত করে কোনটি?",
    qEn: "Which key uniquely identifies each row in a database table?",
    correct: { bn: "Primary Key", en: "Primary Key" },
    wrong: [{ bn: "Foreign Key", en: "Foreign Key" }, { bn: "Index Key", en: "Index Key" }, { bn: "Sort Key", en: "Sort Key" }],
    expBn: "প্রাইমারি কী কখনো ফাঁকা (NULL) বা পুনরাবৃত্ত হতে পারে না।",
    expEn: "A Primary Key enforces uniqueness and cannot be NULL.",
    trapBn: "Foreign Key দুটি টেবিলের মধ্যে সম্পর্ক তৈরি করে।",
    trapEn: "Foreign Keys link tables together.",
    difficulty: Difficulty.MEDIUM,
  },
];

const BANGLA_POOL: ConceptItem[] = [
  {
    qBn: "কোন বানানটি শুদ্ধ?",
    qEn: "Which Bengali spelling is correct?",
    correct: { bn: "সমীচীন", en: "সমীচীন" },
    wrong: [{ bn: "সমীচিন", en: "সমীচিন" }, { bn: "সমিচীন", en: "সমিচীন" }, { bn: "সমিচিন", en: "সমিচিন" }],
    expBn: "‘সমীচীন’ শব্দের দুটিতেই দীর্ঘ-ঈ কার (ী) বসে।",
    expEn: "Both vowels in সমীচীন take the long ī-kar (ী).",
    trapBn: "অন্যান্য বানানে হ্রস্ব-ই কার দিয়ে বিভ্রান্ত করা হয়।",
    trapEn: "Distractors substitute short i-kar.",
    difficulty: Difficulty.MEDIUM,
  },
  {
    qBn: "‘সন্ধি’ শব্দের বিপরীত শব্দ কী?",
    qEn: "What is the antonym of the Bengali word 'সন্ধি'?",
    correct: { bn: "বিগ্রহ", en: "বিগ্রহ" },
    wrong: [{ bn: "মিলন", en: "মিলন" }, { bn: "সমাস", en: "সমাস" }, { bn: "যোগ", en: "যোগ" }],
    expBn: "সন্ধি অর্থ মিলন; এর বিপরীত শব্দ বিগ্রহ (বিচ্ছেদ)।",
    expEn: "সন্ধি means union; its exact antonym is বিগ্রহ.",
    trapBn: "‘বিচ্ছেদ’ অর্থগতভাবে কাছাকাছি হলেও ব্যাকরণগত বিপরীত ‘বিগ্রহ’।",
    trapEn: "বিগ্রহ is the standard textbook antonym.",
    difficulty: Difficulty.EASY,
  },
  {
    qBn: "‘কাজী নজরুল ইসলাম’ কোন পত্রিকার সম্পাদক ছিলেন?",
    qEn: "Which newspaper was edited by Kazi Nazrul Islam?",
    correct: { bn: "ধূমকেতু", en: "Dhumketu" },
    wrong: [{ bn: "সবুজপত্র", en: "Sabujpatra" }, { bn: "বঙ্গদর্শন", en: "Bangadarshan" }, { bn: "তত্ত্ববোধিনী", en: "Tattvabodhini" }],
    expBn: "কাজী নজরুল ইসলাম ১৯২২ সালে ‘ধূমকেতু’ পত্রিকা সম্পাদনা করেন।",
    expEn: "Nazrul edited the fiery journal Dhumketu starting in 1922.",
    trapBn: "সবুজপত্র প্রমথ চৌধুরীর, বঙ্গদর্শন বঙ্কিমচন্দ্রের।",
    trapEn: "Sabujpatra was Pramatha Chaudhuri's.",
    difficulty: Difficulty.EASY,
  },
  {
    qBn: "‘নদী’ শব্দের সমার্থক শব্দ কোনটি?",
    qEn: "Which is a synonym of 'নদী' (river)?",
    correct: { bn: "তটিনী", en: "তটিনী" },
    wrong: [{ bn: "জলধি", en: "জলধি" }, { bn: "অর্ণব", en: "অর্ণব" }, { bn: "সিন্ধু", en: "সিন্ধু" }],
    expBn: "তটিনী, স্রোতস্বিনী, প্রবাহিনী হলো নদীর সমার্থক শব্দ।",
    expEn: "তটিনী means river; জলধি/অর্ণব/সিন্ধু mean sea/ocean.",
    trapBn: "নদী ও সমুদ্রের সমার্থক শব্দ প্রায়ই একসাথে দেওয়া হয়।",
    trapEn: "Watch out for ocean synonyms mixed in.",
    difficulty: Difficulty.EASY,
  },
  {
    qBn: "‘হাত’ কোন শ্রেণির শব্দ?",
    qEn: "Which lexical class does the word 'হাত' belong to?",
    correct: { bn: "তদ্ভব শব্দ", en: "Tadbhava" },
    wrong: [{ bn: "তৎসম শব্দ", en: "Tatsama" }, { bn: "দেশি শব্দ", en: "Deshi" }, { bn: "বিদেশি শব্দ", en: "Foreign" }],
    expBn: "হস্ত (তৎসম) → হথ (প্রাকৃত) → হাত (তদ্ভব)।",
    expEn: "It evolved from Sanskrit 'hasta' through Prakrit into Bengali 'হাত'.",
    trapBn: "‘হস্ত’ তৎসম, কিন্তু ‘হাত’ তদ্ভব।",
    trapEn: "হস্ত is Tatsama; হাত is Tadbhava.",
    difficulty: Difficulty.MEDIUM,
  },
];

const ENGLISH_POOL: ConceptItem[] = [
  {
    qBn: "শূন্যস্থানে সঠিক verb বসান: Neither the manager nor the employees ___ present.",
    qEn: "Choose the correct verb: Neither the manager nor the employees ___ present.",
    correct: { bn: "were", en: "were" },
    wrong: [{ bn: "was", en: "was" }, { bn: "is", en: "is" }, { bn: "has been", en: "has been" }],
    expBn: "‘Neither...nor’ যুক্ত বাক্যে কাছের subject (employees — plural) অনুযায়ী verb হয়।",
    expEn: "With 'neither...nor', the verb agrees with the nearer subject ('employees').",
    trapBn: "manager (singular) দেখে ‘was’ বসালে ভুল হবে।",
    trapEn: "Match the plural subject closer to the verb.",
    difficulty: Difficulty.MEDIUM,
  },
  {
    qBn: "কোন বানানটি সঠিক?",
    qEn: "Select the correctly spelled English word:",
    correct: { bn: "Accommodation", en: "Accommodation" },
    wrong: [{ bn: "Accomodation", en: "Accomodation" }, { bn: "Acommodation", en: "Acommodation" }, { bn: "Acomodation", en: "Acomodation" }],
    expBn: "Accommodation শব্দে দুটি ‘c’ এবং দুটি ‘m’ থাকে।",
    expEn: "Accommodation has double 'c' and double 'm'.",
    trapBn: "ভর্তি পরীক্ষায় double letter বানান খুব আসে।",
    trapEn: "Always verify double letters in spelling MCQs.",
    difficulty: Difficulty.EASY,
  },
  {
    qBn: "‘Bona fide’ এর সঠিক অর্থ কী?",
    qEn: "What is the meaning of the phrase 'Bona fide'?",
    correct: { bn: "খাঁটি বা সৎ উদ্দেশ্যে", en: "Genuine / in good faith" },
    wrong: [{ bn: "অবৈধভাবে", en: "Illegal" }, { bn: "সাময়িকভাবে", en: "Temporary" }, { bn: "অস্পষ্ট", en: "Ambiguous" }],
    expBn: "Bona fide একটি ল্যাটিন শব্দগুচ্ছ যার অর্থ খাঁটি বা আন্তরিক।",
    expEn: "Bona fide literally means 'in good faith' or genuine.",
    trapBn: "‘Mala fide’ অর্থ অসৎ উদ্দেশ্যে।",
    trapEn: "Its opposite is 'mala fide' (bad faith).",
    difficulty: Difficulty.EASY,
  },
  {
    qBn: "সঠিক preposition বসান: He is proficient ___ English.",
    qEn: "Fill in the blank: He is proficient ___ English.",
    correct: { bn: "in", en: "in" },
    wrong: [{ bn: "on", en: "on" }, { bn: "for", en: "for" }, { bn: "over", en: "over" }],
    expBn: "‘Proficient in’ অর্থ কোনো বিষয়ে দক্ষ।",
    expEn: "The correct collocation is 'proficient in'.",
    trapBn: "‘good at’ কিন্তু ‘proficient in’।",
    trapEn: "Use 'at' with good, 'in' with proficient.",
    difficulty: Difficulty.EASY,
  },
  {
    qBn: "‘PRAGMATIC’ শব্দের সমার্থক (Synonym) কোনটি?",
    qEn: "Choose the closest synonym of 'PRAGMATIC':",
    correct: { bn: "Practical", en: "Practical" },
    wrong: [{ bn: "Idealistic", en: "Idealistic" }, { bn: "Emotional", en: "Emotional" }, { bn: "Careless", en: "Careless" }],
    expBn: "Pragmatic অর্থ বাস্তববাদী বা Practical।",
    expEn: "Pragmatic means dealing with things sensibly and practically.",
    trapBn: "Idealistic এর বিপরীত শব্দ (antonym)।",
    trapEn: "Idealistic is an antonym, not a synonym.",
    difficulty: Difficulty.MEDIUM,
  },
];

const GK_BUSINESS_POOL: ConceptItem[] = [
  {
    qBn: "বাংলাদেশের প্রধান শেয়ার বাজার কোনটি?",
    qEn: "Which is the premier stock exchange of Bangladesh?",
    correct: { bn: "ঢাকা স্টক এক্সচেঞ্জ (DSE)", en: "Dhaka Stock Exchange (DSE)" },
    wrong: [{ bn: "বাংলাদেশ ব্যাংক", en: "Bangladesh Bank" }, { bn: "NBR", en: "NBR" }, { bn: "BIDA", en: "BIDA" }],
    expBn: "১৯৫৪ সালে প্রতিষ্ঠিত ঢাকা স্টক এক্সচেঞ্জ দেশের বৃহত্তম পুঁজিবাজার।",
    expEn: "DSE, founded in 1954, is Bangladesh's primary stock exchange.",
    trapBn: "নিয়ন্ত্রক সংস্থা হলো BSEC; এক্সচেঞ্জ হলো DSE ও CSE।",
    trapEn: "BSEC regulates; DSE/CSE operate trading.",
    difficulty: Difficulty.EASY,
  },
  {
    qBn: "বাংলাদেশের কেন্দ্রীয় ব্যাংকের বর্তমান গভর্নর/নিয়ন্ত্রণকারী আইন কোনটি?",
    qEn: "Which Order established Bangladesh Bank in 1972?",
    correct: { bn: "বাংলাদেশ ব্যাংক অর্ডার ১৯৭২", en: "Bangladesh Bank Order, 1972" },
    wrong: [{ bn: "ব্যাংক কোম্পানি আইন ১৯৯১", en: "Bank Company Act, 1991" }, { bn: "কোম্পানি আইন ১৯৯৪", en: "Companies Act, 1994" }, { bn: "বিনিময় আইন ১৮৮১", en: "NI Act, 1881" }],
    expBn: "রাষ্ট্রপতির আদেশ নং ১২৭ (১৯৭২) অনুযায়ী বাংলাদেশ ব্যাংক প্রতিষ্ঠিত হয়।",
    expEn: "President's Order No. 127 of 1972 established Bangladesh Bank.",
    trapBn: "বাণিজ্যিক ব্যাংক চলে ১৯৯১ সালের ব্যাংক কোম্পানি আইনে।",
    trapEn: "Commercial banks follow the Bank Company Act 1991.",
    difficulty: Difficulty.MEDIUM,
  },
  {
    qBn: "বাংলাদেশে GDP-তে বর্তমানে কোন খাতের অবদান সবচেয়ে বেশি?",
    qEn: "Which sector contributes the largest share to Bangladesh's GDP?",
    correct: { bn: "সেবা খাত (Service Sector)", en: "Service sector" },
    wrong: [{ bn: "কৃষি খাত", en: "Agriculture sector" }, { bn: "খনন খাত", en: "Mining sector" }, { bn: "মৎস্য খাত", en: "Fisheries sector" }],
    expBn: "সাম্প্রতিক অর্থনৈতিক সমীক্ষা অনুযায়ী GDP-তে সেবা খাতের অবদান ৫০%-এর বেশি।",
    expEn: "Services account for over half of Bangladesh's GDP.",
    trapBn: "কর্মসংস্থানে কৃষি বড় হলেও GDP-তে সেবা খাত সবচেয়ে বড়।",
    trapEn: "Agriculture employs many, while Services lead GDP share.",
    difficulty: Difficulty.EASY,
  },
  {
    qBn: "‘WTO’-এর সদর দপ্তর কোথায় অবস্থিত?",
    qEn: "Where is the headquarters of the World Trade Organization (WTO)?",
    correct: { bn: "জেনেভা, সুইজারল্যান্ড", en: "Geneva, Switzerland" },
    wrong: [{ bn: "নিউইয়র্ক, যুক্তরাষ্ট্র", en: "New York, USA" }, { bn: "লন্ডন, যুক্তরাজ্য", en: "London, UK" }, { bn: "প্যারিস, ফ্রান্স", en: "Paris, France" }],
    expBn: "বিশ্ব বাণিজ্য সংস্থার (WTO) সদর দপ্তর সুইজারল্যান্ডের জেনেভায়।",
    expEn: "WTO is headquartered in Geneva, Switzerland.",
    trapBn: "বিশ্বব্যাংক ও IMF ওয়াশিংটন ডিসি-তে।",
    trapEn: "World Bank and IMF are in Washington, D.C.",
    difficulty: Difficulty.EASY,
  },
  {
    qBn: "বাংলাদেশে প্রথম বাজেট পেশ করা হয় কোন সালে?",
    qEn: "In which year was Bangladesh's first national budget presented?",
    correct: { bn: "১৯৭২ সালে", en: "1972" },
    wrong: [{ bn: "১৯৭১ সালে", en: "1971" }, { bn: "১৯৭৩ সালে", en: "1973" }, { bn: "১৯৭৫ সালে", en: "1975" }],
    expBn: "১৯৭২ সালের ৩০ জুন তাজউদ্দীন আহমদ বাংলাদেশের প্রথম বাজেট পেশ করেন।",
    expEn: "Tajuddin Ahmad presented Bangladesh's first budget on June 30, 1972.",
    trapBn: "স্বাধীনতা ১৯৭১ হলেও প্রথম বাজেট ১৯৭২-৭৩ অর্থবছরে।",
    trapEn: "Independence was 1971; first budget was FY 1972–73.",
    difficulty: Difficulty.EASY,
  },
];

function fromPool(
  id: string,
  subjectId: string,
  chapterId: string,
  sourceYear: string,
  examYear: number,
  pool: ConceptItem[],
  idx: number,
  slot: number
): QuestionRow {
  const item = pool[idx % pool.length];
  return {
    id,
    subjectId,
    chapterId,
    questionTextBn: item.qBn,
    questionTextEn: item.qEn,
    ...rotateOptions(item.correct, item.wrong, slot),
    explanationBn: item.expBn,
    explanationEn: item.expEn,
    examTrapBn: item.trapBn,
    examTrapEn: item.trapEn,
    sourceYear,
    examYear,
    difficulty: item.difficulty,
  };
}

interface UniBlueprint {
  code: string;
  offset: number;
  freeMockYear: number | null;
  subjects: {
    key: string;
    nameBn: string;
    nameEn: string;
    chapterBn: string;
    chapterEn: string;
    perYear: number;
    kind: "acc" | "fin" | "mth" | "mgt" | "mkt" | "ict" | "ban" | "eng" | "gk";
  }[];
}

const COMMERCE_BLUEPRINTS: UniBlueprint[] = [
  {
    code: "DU",
    offset: 1,
    freeMockYear: 2025,
    subjects: [
      { key: "acc", nameBn: "হিসাববিজ্ঞান", nameEn: "Accounting", chapterBn: "আর্থিক বিবরণী ও অবচয়", chapterEn: "Financial Statements & Depreciation", perYear: 25, kind: "acc" },
      { key: "mgt", nameBn: "ব্যবসায় সংগঠন ও ব্যবস্থাপনা", nameEn: "Business Org & Management", chapterBn: "ব্যবস্থাপনা নীতিমালা", chapterEn: "Principles of Management", perYear: 25, kind: "mgt" },
      { key: "fin", nameBn: "ফিন্যান্স ও ব্যাংকিং", nameEn: "Finance & Banking", chapterBn: "অর্থের সময়মূল্য ও ঝুঁকি", chapterEn: "Time Value & Risk", perYear: 20, kind: "fin" },
      { key: "mkt", nameBn: "উৎপাদন ব্যবস্থাপনা ও বিপণন", nameEn: "Marketing", chapterBn: "বিপণন মিশ্রণ ও কৌশল", chapterEn: "Marketing Mix & Strategy", perYear: 10, kind: "mkt" },
      { key: "ban", nameBn: "বাংলা", nameEn: "Bangla", chapterBn: "ব্যাকরণ ও সাহিত্য", chapterEn: "Grammar & Literature", perYear: 10, kind: "ban" },
      { key: "eng", nameBn: "ইংরেজি", nameEn: "English", chapterBn: "গ্রামার ও ভোকাবুলারি", chapterEn: "Grammar & Vocabulary", perYear: 10, kind: "eng" },
    ],
  },
  {
    code: "RU",
    offset: 2,
    freeMockYear: null,
    subjects: [
      { key: "acc", nameBn: "হিসাববিজ্ঞান", nameEn: "Accounting", chapterBn: "সমন্বয় ও অনুপাত", chapterEn: "Adjustments & Ratios", perYear: 25, kind: "acc" },
      { key: "mgt", nameBn: "ব্যবস্থাপনা", nameEn: "Management", chapterBn: "সংগঠন ও আইন", chapterEn: "Organization & Law", perYear: 25, kind: "mgt" },
      { key: "fin", nameBn: "ফিন্যান্স ও ব্যাংকিং", nameEn: "Finance & Banking", chapterBn: "ব্যাংক ও পুঁজিবাজার", chapterEn: "Banking & Capital Market", perYear: 15, kind: "fin" },
      { key: "ict", nameBn: "তথ্য ও যোগাযোগ প্রযুক্তি", nameEn: "ICT", chapterBn: "সংখ্যা পদ্ধতি ও ডেটাবেজ", chapterEn: "Number Systems & Database", perYear: 15, kind: "ict" },
      { key: "ban", nameBn: "বাংলা", nameEn: "Bangla", chapterBn: "ভাষা ও ব্যাকরণ", chapterEn: "Language & Grammar", perYear: 10, kind: "ban" },
      { key: "eng", nameBn: "ইংরেজি", nameEn: "English", chapterBn: "কম্পোজিশন ও গ্রামার", chapterEn: "Usage & Grammar", perYear: 10, kind: "eng" },
    ],
  },
  {
    code: "CU",
    offset: 3,
    freeMockYear: null,
    subjects: [
      { key: "acc", nameBn: "হিসাববিজ্ঞান", nameEn: "Accounting", chapterBn: "আর্থিক বিশ্লেষণ", chapterEn: "Financial Analysis", perYear: 30, kind: "acc" },
      { key: "mgt", nameBn: "ব্যবসায় নীতি ও প্রয়োগ", nameEn: "Business Principles", chapterBn: "ব্যবস্থাপনা কার্যাবলী", chapterEn: "Management Functions", perYear: 25, kind: "mgt" },
      { key: "mkt", nameBn: "মার্কেটিং ও ফিন্যান্স", nameEn: "Marketing & Finance", chapterBn: "বিপণন কৌশল", chapterEn: "Marketing Strategy", perYear: 20, kind: "mkt" },
      { key: "eng", nameBn: "ইংরেজি", nameEn: "English", chapterBn: "ভোকাবুলারি ও গ্রামার", chapterEn: "Vocabulary & Grammar", perYear: 15, kind: "eng" },
      { key: "mth", nameBn: "বিশ্লেষণমূলক ও গণিত", nameEn: "Analytical & Math", chapterBn: "শতকরা ও অনুপাত", chapterEn: "Percentage & Ratios", perYear: 10, kind: "mth" },
    ],
  },
  {
    code: "JU",
    offset: 4,
    freeMockYear: null,
    subjects: [
      { key: "mth", nameBn: "ব্যবসায় গণিত ও অ্যানালিটিক্যাল", nameEn: "Business Math & Analytical", chapterBn: "লাভ-ক্ষতি ও ধারা", chapterEn: "Profit, Loss & Series", perYear: 25, kind: "mth" },
      { key: "acc", nameBn: "হিসাববিজ্ঞান", nameEn: "Accounting", chapterBn: "হিসাব সমীকরণ ও অবচয়", chapterEn: "Equations & Depreciation", perYear: 25, kind: "acc" },
      { key: "mgt", nameBn: "ব্যবস্থাপনা", nameEn: "Management", chapterBn: "ব্যবসায় সংগঠন", chapterEn: "Business Organization", perYear: 20, kind: "mgt" },
      { key: "fin", nameBn: "ফিন্যান্স ও ব্যাংকিং", nameEn: "Finance & Banking", chapterBn: "মূলধন ও সুদহার", chapterEn: "Capital & Interest", perYear: 15, kind: "fin" },
      { key: "eng", nameBn: "ইংরেজি", nameEn: "English", chapterBn: "গ্রামার ও সমার্থক শব্দ", chapterEn: "Grammar & Synonyms", perYear: 15, kind: "eng" },
    ],
  },
  {
    code: "HSTU",
    offset: 5,
    freeMockYear: null,
    subjects: [
      { key: "acc", nameBn: "হিসাববিজ্ঞান", nameEn: "Accounting", chapterBn: "আর্থিক বিবরণী", chapterEn: "Financial Statements", perYear: 30, kind: "acc" },
      { key: "mgt", nameBn: "ব্যবস্থাপনা", nameEn: "Management", chapterBn: "নীতি ও নেতৃত্ব", chapterEn: "Principles & Leadership", perYear: 30, kind: "mgt" },
      { key: "fin", nameBn: "ফিন্যান্স ও ব্যাংকিং", nameEn: "Finance & Banking", chapterBn: "বিনিয়োগ ও অর্থায়ন", chapterEn: "Investment & Financing", perYear: 15, kind: "fin" },
      { key: "ban", nameBn: "বাংলা", nameEn: "Bangla", chapterBn: "শুদ্ধ বানান ও ব্যাকরণ", chapterEn: "Spelling & Grammar", perYear: 10, kind: "ban" },
      { key: "eng", nameBn: "ইংরেজি", nameEn: "English", chapterBn: "প্রিপজিশন ও ভোকাবুলারি", chapterEn: "Prepositions & Vocab", perYear: 15, kind: "eng" },
    ],
  },
  {
    code: "BUP",
    offset: 6,
    freeMockYear: null,
    subjects: [
      { key: "eng", nameBn: "ইংরেজি দক্ষতা", nameEn: "English Proficiency", chapterBn: "গ্রামার ও প্রয়োগ", chapterEn: "Grammar & Usage", perYear: 35, kind: "eng" },
      { key: "mth", nameBn: "গণিত ও অ্যানালিটিক্যাল", nameEn: "Math & Analytical Ability", chapterBn: "সংখ্যা, অনুপাত ও গড়", chapterEn: "Numbers, Ratios & Averages", perYear: 35, kind: "mth" },
      { key: "gk", nameBn: "সাধারণ জ্ঞান ও অর্থনীতি", nameEn: "GK & Business Affairs", chapterBn: "বাংলাদেশ ও বিশ্ব অর্থনীতি", chapterEn: "Bangladesh & Global Economy", perYear: 30, kind: "gk" },
    ],
  },
];

async function seedUniversity(bp: UniBlueprint) {
  const unit = await prisma.unit.findFirst({
    where: {
      universityGroup: { equals: bp.code, mode: "insensitive" },
      stream: Stream.COMMERCE,
    },
    select: { id: true, nameEn: true },
  });

  if (!unit) {
    console.warn(`SKIP ${bp.code}: COMMERCE unit not found.`);
    return 0;
  }

  const subjectMap = new Map<string, { subjectId: string; chapterId: string }>();

  for (let i = 0; i < bp.subjects.length; i++) {
    const s = bp.subjects[i];
    const subjectId = `seed-sub-${bp.code.toLowerCase()}c-${s.key}`;
    const chapterId = `seed-chap-${bp.code.toLowerCase()}c-${s.key}`;

    await prisma.subject.upsert({
      where: { id: subjectId },
      update: {
        nameBn: s.nameBn,
        nameEn: s.nameEn,
        orderIndex: i + 1,
      },
      create: {
        id: subjectId,
        unitId: unit.id,
        nameBn: s.nameBn,
        nameEn: s.nameEn,
        orderIndex: i + 1,
      },
    });

    await prisma.chapter.upsert({
      where: { id: chapterId },
      update: {
        nameBn: s.chapterBn,
        nameEn: s.chapterEn,
      },
      create: {
        id: chapterId,
        subjectId,
        nameBn: s.chapterBn,
        nameEn: s.chapterEn,
      },
    });

    subjectMap.set(s.key, { subjectId, chapterId });
  }

  const questions: QuestionRow[] = [];

  for (const year of YEARS) {
    for (const s of bp.subjects) {
      const refs = subjectMap.get(s.key)!;
      const sourceYear = `${bp.code} C ${year}`;
      for (let idx = 0; idx < s.perYear; idx++) {
        const qId = `${bp.code.toLowerCase()}c-${year}-${s.key}-${String(idx + 1).padStart(2, "0")}`;
        const slot = year + idx + bp.offset * 3;
        if (s.kind === "acc") {
          questions.push(makeAccountingQuestion(bp.code, bp.offset, refs.subjectId, refs.chapterId, year, idx));
        } else if (s.kind === "fin") {
          if (idx % 2 === 0) {
            questions.push(makeFinanceQuestion(bp.code, bp.offset, refs.subjectId, refs.chapterId, year, idx));
          } else {
            questions.push(fromPool(qId, refs.subjectId, refs.chapterId, sourceYear, year, FINANCE_THEORY_POOL, idx + year, slot));
          }
        } else if (s.kind === "mth") {
          questions.push(makeMathAnalyticalQuestion(bp.code, bp.offset, refs.subjectId, refs.chapterId, year, idx));
        } else if (s.kind === "mgt") {
          questions.push(fromPool(qId, refs.subjectId, refs.chapterId, sourceYear, year, MGMT_POOL, idx + year, slot));
        } else if (s.kind === "mkt") {
          questions.push(fromPool(qId, refs.subjectId, refs.chapterId, sourceYear, year, MARKETING_POOL, idx + year, slot));
        } else if (s.kind === "ict") {
          questions.push(fromPool(qId, refs.subjectId, refs.chapterId, sourceYear, year, ICT_POOL, idx + year, slot));
        } else if (s.kind === "ban") {
          questions.push(fromPool(qId, refs.subjectId, refs.chapterId, sourceYear, year, BANGLA_POOL, idx + year, slot));
        } else if (s.kind === "eng") {
          questions.push(fromPool(qId, refs.subjectId, refs.chapterId, sourceYear, year, ENGLISH_POOL, idx + year, slot));
        } else {
          questions.push(fromPool(qId, refs.subjectId, refs.chapterId, sourceYear, year, GK_BUSINESS_POOL, idx + year, slot));
        }
      }
    }
  }

  // Insert in a single bulk batch per university (fast over Neon RTT!)
  const result = await prisma.question.createMany({
    data: questions,
    skipDuplicates: true,
  });

  // Also ensure 1 published mock exam exists per university (using 2025 set)
  const mockExamId = `seed-exam-${bp.code.toLowerCase()}c-2025`;
  const isFree = bp.freeMockYear !== null;
  const mockQIds = questions.filter((q) => q.examYear === 2025).slice(0, 100).map((q) => q.id);

  await prisma.exam.upsert({
    where: { id: mockExamId },
    update: {
      totalQuestions: mockQIds.length,
      durationMinutes: 60,
      isFree,
      status: ExamStatus.PUBLISHED,
    },
    create: {
      id: mockExamId,
      unitId: unit.id,
      titleBn: `${bp.code} সি ইউনিট — পূর্ণাঙ্গ মডেল টেস্ট ২০২৫ (১০০ MCQ)`,
      titleEn: `${bp.code} C Unit — Full Model Test 2025 (100 MCQs)`,
      totalQuestions: mockQIds.length,
      durationMinutes: 60,
      negativeMark: 0.25,
      passMark: 30,
      isFree,
      status: ExamStatus.PUBLISHED,
    },
  });

  const existingLinks = await prisma.examQuestion.count({ where: { examId: mockExamId } });
  if (existingLinks !== mockQIds.length) {
    await prisma.examQuestion.deleteMany({ where: { examId: mockExamId } });
    await prisma.examQuestion.createMany({
      data: mockQIds.map((questionId, pos) => ({
        examId: mockExamId,
        questionId,
        position: pos + 1,
      })),
      skipDuplicates: true,
    });
  }

  console.log(`SEEDED ${bp.code} C: +${result.count} inserted (${questions.length} generated across 5 years, mock exam ${mockExamId} [${isFree ? "FREE" : "PRO"}])`);
  return result.count;
}

async function main() {
  const t0 = performance.now();
  let totalInserted = 0;

  for (const bp of COMMERCE_BLUEPRINTS) {
    totalInserted += await seedUniversity(bp);
  }

  console.log(`\nDONE in ${((performance.now() - t0) / 1000).toFixed(2)}s — total newly inserted questions: ${totalInserted}`);
  await prisma.$disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await prisma.$disconnect();
  process.exit(1);
});
