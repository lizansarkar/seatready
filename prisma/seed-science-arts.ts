import fs from "node:fs";
import path from "node:path";
import { Difficulty, ExamStatus, OptionKey, PrismaClient, Stream } from "@prisma/client";

// Standalone .env loader
const envPath = path.resolve(process.cwd(), ".env");
if (fs.existsSync(envPath)) {
  for (const rawLine of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    const val = line.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = val;
  }
}

const prisma = new PrismaClient();
const YEARS = [2021, 2022, 2023, 2024, 2025] as const;
const OPTION_KEYS: OptionKey[] = [OptionKey.A, OptionKey.B, OptionKey.C, OptionKey.D];
const UNIS = ["GST", "DU", "RU", "CU", "JU", "HSTU", "BUP"] as const;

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

function bn(input: number | string): string {
  const m: Record<string, string> = {
    "0": "০", "1": "১", "2": "২", "3": "৩", "4": "৪",
    "5": "৫", "6": "৬", "7": "৭", "8": "৮", "9": "৯",
  };
  return String(input).replace(/[0-9]/g, (d) => m[d] ?? d);
}

function b(n: number, unitBn: string, unitEn: string): Bilingual {
  const s = Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, "");
  return { bn: `${bn(s)} ${unitBn}`, en: `${s} ${unitEn}` };
}

function rotateOptions(correct: Bilingual, wrong: [Bilingual, Bilingual, Bilingual], slot: number) {
  const idx = ((slot % 4) + 4) % 4;
  const arr: Bilingual[] = new Array(4);
  arr[idx] = correct;
  let w = 0;
  for (let i = 0; i < 4; i++) {
    if (i !== idx) arr[i] = wrong[w++];
  }
  return {
    optionABn: arr[0].bn, optionAEn: arr[0].en,
    optionBBn: arr[1].bn, optionBEn: arr[1].en,
    optionCBn: arr[2].bn, optionCEn: arr[2].en,
    optionDBn: arr[3].bn, optionDEn: arr[3].en,
    correctOption: OPTION_KEYS[idx],
  };
}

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
  const t = pool[idx % pool.length];
  return {
    id, subjectId, chapterId,
    questionTextBn: t.qBn, questionTextEn: t.qEn,
    ...rotateOptions(t.correct, t.wrong, slot),
    explanationBn: t.expBn, explanationEn: t.expEn,
    examTrapBn: t.trapBn, examTrapEn: t.trapEn,
    sourceYear, examYear, difficulty: t.difficulty,
  };
}

// ============================================================================
// Science Parametric Generators (Physics, Chemistry, Higher Math)
// ============================================================================

function makePhysics(uni: string, offset: number, subjectId: string, chapterId: string, year: number, idx: number): QuestionRow {
  const k = (year - 2020) * 9 + idx + offset * 3;
  const mode = (idx + offset) % 5;
  const id = `${uni.toLowerCase()}a-${year}-phy-${String(idx + 1).padStart(2, "0")}`;
  let qBn = "", qEn = "", expBn = "", expEn = "", trapBn = "", trapEn = "";
  let correct: Bilingual;
  let wrong: [Bilingual, Bilingual, Bilingual];

  if (mode === 0) {
    // KE = 1/2 m v^2
    const m = 2 * (1 + (k % 6));
    const v = 2 + (k % 8);
    const ke = 0.5 * m * v * v;
    qBn = `${bn(m)} kg ভরের একটি বস্তু ${bn(v)} m/s বেগে গতিশীল হলে এর গতিশক্তি কত?`;
    qEn = `An object of mass ${m} kg moves at ${v} m/s. What is its kinetic energy?`;
    correct = b(ke, "J", "J");
    wrong = [b(m * v, "J", "J"), b(m * v * v, "J", "J"), b(ke + 10, "J", "J")];
    expBn = `Eₖ = ½mv² = ½ × ${bn(m)} × ${bn(v)}² = ${bn(ke)} J।`;
    expEn = `KE = ½mv² = ½ × ${m} × ${v}² = ${ke} J.`;
    trapBn = "½ গুণ করতে ও বেগকে বর্গ করতে ভুলবেন না।";
    trapEn = "Remember both the ½ factor and squaring the velocity.";
  } else if (mode === 1) {
    // Ohm's law V = IR
    const iVal = 2 + (k % 8);
    const rVal = 5 + (k % 10) * 2;
    const vVal = iVal * rVal;
    qBn = `${bn(rVal)} Ω রোধের মধ্য দিয়ে ${bn(iVal)} A তড়িৎ প্রবাহিত হলে দুই প্রান্তের বিভব পার্থক্য কত?`;
    qEn = `A current of ${iVal} A flows through a ${rVal} Ω resistor. What is the potential difference?`;
    correct = b(vVal, "V", "V");
    wrong = [b(rVal / iVal, "V", "V"), b(vVal + 5, "V", "V"), b(Math.max(1, vVal - 6), "V", "V")];
    expBn = `ওহমের সূত্র: V = IR = ${bn(iVal)} × ${bn(rVal)} = ${bn(vVal)} V।`;
    expEn = `Ohm's law: V = IR = ${iVal} × ${rVal} = ${vVal} V.`;
    trapBn = "একক ভোল্ট (V) এবং সূত্র V = IR।";
    trapEn = "Multiply I and R directly; don't divide.";
  } else if (mode === 2) {
    // Kinematics: v = u + at
    const u = 2 + (k % 6);
    const a = 2 + (k % 5);
    const t = 3 + (k % 6);
    const v = u + a * t;
    qBn = `${bn(u)} m/s আদিবেগে যাত্রা করে ${bn(a)} m/s² সুষম ত্বরণে ${bn(t)} সেকেন্ড চললে শেষবেগ কত হবে?`;
    qEn = `Starting at ${u} m/s with uniform acceleration ${a} m/s² for ${t} s, what is the final velocity?`;
    correct = b(v, "m/s", "m/s");
    wrong = [b(a * t, "m/s", "m/s"), b(u + a + t, "m/s", "m/s"), b(v + a, "m/s", "m/s")];
    expBn = `v = u + at = ${bn(u)} + (${bn(a)} × ${bn(t)}) = ${bn(v)} m/s।`;
    expEn = `v = u + at = ${u} + (${a} × ${t}) = ${v} m/s.`;
    trapBn = "আদিবেগ (u) যোগ করতে ভুল করবেন না।";
    trapEn = "Include the initial velocity u.";
  } else if (mode === 3) {
    // Lens power P = 1 / f(m)
    const focalCm = [10, 20, 25, 40, 50][k % 5];
    const power = 100 / focalCm;
    qBn = `একটি উত্তল লেন্সের ফোকাস দূরত্ব ${bn(focalCm)} cm হলে লেন্সটির ক্ষমতা (Power) কত?`;
    qEn = `What is the power of a convex lens with focal length ${focalCm} cm?`;
    correct = b(power, "D", "D");
    wrong = [b(-power, "D", "D"), b(power / 2, "D", "D"), b(focalCm / 100, "D", "D")];
    expBn = `P = ১০০ ÷ f(cm) = ১০০ ÷ ${bn(focalCm)} = +${bn(power)} D।`;
    expEn = `P = 1 / f(m) = 100 / ${focalCm} = +${power} D.`;
    trapBn = "উত্তল লেন্সের ক্ষমতা ধনাত্মক (+) ও অবতলের ঋণাত্মক (−)।";
    trapEn = "Convex lens power is positive (+); concave is negative (−).";
  } else {
    // Work W = F * s
    const fVal = 10 + (k % 15) * 5;
    const sVal = 4 + (k % 8);
    const work = fVal * sVal;
    qBn = `${bn(fVal)} N বল প্রয়োগে একটি বস্তু বলের দিকে ${bn(sVal)} m সরলে কৃতকাজ কত?`;
    qEn = `A force of ${fVal} N moves an object ${sVal} m in the direction of the force. How much work is done?`;
    correct = b(work, "J", "J");
    wrong = [b(work / 2, "J", "J"), b(fVal + sVal, "J", "J"), b(work + 20, "J", "J")];
    expBn = `W = Fs cos0° = ${bn(fVal)} × ${bn(sVal)} = ${bn(work)} J।`;
    expEn = `W = Fs = ${fVal} × ${sVal} = ${work} J.`;
    trapBn = "বল ও সরণ পরস্পর লম্ব হলে কৃতকাজ শূন্য হয়।";
    trapEn = "When force and displacement are perpendicular, work is zero.";
  }

  return {
    id, subjectId, chapterId,
    questionTextBn: qBn, questionTextEn: qEn,
    ...rotateOptions(correct, wrong, year + idx + offset),
    explanationBn: expBn, explanationEn: expEn,
    examTrapBn: trapBn, examTrapEn: trapEn,
    sourceYear: `${uni} A ${year}`, examYear: year, difficulty: Difficulty.MEDIUM,
  };
}

function makeChemistry(uni: string, offset: number, subjectId: string, chapterId: string, year: number, idx: number): QuestionRow {
  const k = (year - 2020) * 7 + idx + offset * 2;
  const mode = (idx + offset) % 5;
  const id = `${uni.toLowerCase()}a-${year}-che-${String(idx + 1).padStart(2, "0")}`;
  let qBn = "", qEn = "", expBn = "", expEn = "", trapBn = "", trapEn = "";
  let correct: Bilingual;
  let wrong: [Bilingual, Bilingual, Bilingual];

  if (mode === 0) {
    // pH of strong acid 10^-n M
    const p = 1 + (k % 5);
    qBn = `২৫°C তাপমাত্রায় 10⁻${bn(p)} M HCl দ্রবণের pH কত?`;
    qEn = `What is the pH of a 10⁻${p} M HCl solution at 25°C?`;
    correct = { bn: bn(p), en: String(p) };
    wrong = [{ bn: bn(14 - p), en: String(14 - p) }, { bn: bn(p + 1), en: String(p + 1) }, { bn: "৭", en: "7" }];
    expBn = `HCl তীব্র এসিড হওয়ায় [H⁺] = 10⁻${bn(p)} M; তাই pH = −log(10⁻${bn(p)}) = ${bn(p)}।`;
    expEn = `HCl dissociates completely, so pH = −log(10⁻${p}) = ${p}.`;
    trapBn = "NaOH (ক্ষার) দিলে আগে pOH বের করে ১৪ থেকে বিয়োগ করতে হয়।";
    trapEn = "For strong bases like NaOH, subtract pOH from 14.";
  } else if (mode === 1) {
    // Moles of CO2 (M=44)
    const moles = 1 + (k % 6);
    const mass = moles * 44;
    qBn = `${bn(mass)} গ্রাম CO₂ গ্যাসে কত মোল অণু আছে? (C=১২, O=১৬)`;
    qEn = `How many moles are present in ${mass} g of CO₂? (C=12, O=16)`;
    correct = b(moles, "মোল", "mol");
    wrong = [b(moles + 1, "মোল", "mol"), b(moles * 2, "মোল", "mol"), b(Math.max(0.5, moles - 0.5), "মোল", "mol")];
    expBn = `CO₂ এর আণবিক ভর = ১২ + ৩২ = ৪৪; মোল = ${bn(mass)} ÷ ৪৪ = ${bn(moles)} মোল।`;
    expEn = `Molar mass of CO₂ = 44 g/mol; moles = ${mass} ÷ 44 = ${moles} mol.`;
    trapBn = "CO (২৮) আর CO₂ (৪৪) গুলিয়ে ফেলবেন না।";
    trapEn = "CO is 28 g/mol while CO₂ is 44 g/mol.";
  } else if (mode === 2) {
    // STP gas volume
    const moles = [0.5, 1, 1.5, 2, 2.5, 3][k % 6];
    const vol = moles * 22.4;
    qBn = `STP-তে ${bn(moles)} মোল অক্সিজেন গ্যাসের আয়তন কত লিটার?`;
    qEn = `What is the volume of ${moles} mol of O₂ gas at STP?`;
    correct = b(vol, "L", "L");
    wrong = [b(vol + 11.2, "L", "L"), b(moles * 24.4, "L", "L"), b(Math.max(5, vol - 11.2), "L", "L")];
    expBn = `STP-তে ১ মোল যেকোনো আদর্শ গ্যাসের আয়তন ২২.৪ L; তাই আয়তন = ${bn(moles)} × ২২.৪ = ${bn(vol)} L।`;
    expEn = `At STP, 1 mol of ideal gas occupies 22.4 L; volume = ${moles} × 22.4 = ${vol} L.`;
    trapBn = "SATP-তে আয়তন ২৪.৭৮ L, কিন্তু STP-তে ২২.৪ L।";
    trapEn = "Use 22.4 L at STP (not 24.78 L at SATP).";
  } else if (mode === 3) {
    // Molarity n = C * V(L)
    const c = [0.5, 1, 2][k % 3];
    const vL = [0.5, 1, 2, 2.5][k % 4];
    const n = c * vL;
    qBn = `${bn(vL)} L আয়তনের ${bn(c)} M দ্রবণে দ্রবের মোল সংখ্যা কত?`;
    qEn = `How many moles of solute are in ${vL} L of a ${c} M solution?`;
    correct = b(n, "মোল", "mol");
    wrong = [b(c / vL, "মোল", "mol"), b(n + 1, "মোল", "mol"), b(n * 2, "মোল", "mol")];
    expBn = `n = S × V(L) = ${bn(c)} × ${bn(vL)} = ${bn(n)} মোল।`;
    expEn = `n = M × V(L) = ${c} × ${vL} = ${n} mol.`;
    trapBn = "আয়তন mL-এ থাকলে ১০০০ দিয়ে ভাগ করে লিটার করতে হয়।";
    trapEn = "Convert mL to liters before multiplying.";
  } else {
    // Classic chemistry concepts
    const concepts: ConceptItem[] = [
      {
        qBn: "পর্যায় সারণির সবচেয়ে তড়িৎ ঋণাত্মক (Electronegative) মৌল কোনটি?",
        qEn: "Which is the most electronegative element in the periodic table?",
        correct: { bn: "ফ্লোরিন (F)", en: "Fluorine (F)" },
        wrong: [{ bn: "অক্সিজেন (O)", en: "Oxygen (O)" }, { bn: "ক্লোরিন (Cl)", en: "Chlorine (Cl)" }, { bn: "নাইট্রোজেন (N)", en: "Nitrogen (N)" }],
        expBn: "পাউলিং স্কেলে ফ্লোরিনের তড়িৎ ঋণাত্মকতা সর্বোচ্চ (৪.০)।",
        expEn: "Fluorine has the highest Pauling electronegativity (4.0).",
        trapBn: "ইলেকট্রন আসক্তি বেশি ক্লোরিনের, কিন্তু তড়িৎ ঋণাত্মকতা বেশি ফ্লোরিনের।",
        trapEn: "Chlorine leads electron affinity; Fluorine leads electronegativity.",
        difficulty: Difficulty.EASY,
      },
      {
        qBn: "বেনজিন (C₆H₆) অণুতে কয়টি সিগমা (σ) এবং কয়টি পাই (π) বন্ধন থাকে?",
        qEn: "How many sigma (σ) and pi (π) bonds are in a benzene (C₆H₆) molecule?",
        correct: { bn: "১২টি σ ও ৩টি π", en: "12 σ and 3 π" },
        wrong: [{ bn: "৬টি σ ও ৩টি π", en: "6 σ and 3 π" }, { bn: "৯টি σ ও ৩টি π", en: "9 σ and 3 π" }, { bn: "১২টি σ ও ৬টি π", en: "12 σ and 6 π" }],
        expBn: "৬টি C−C ও ৬টি C−H সিগমা বন্ধন (মোট ১২টি) এবং ৩টি পাই বন্ধন।",
        expEn: "6 C–C + 6 C–H = 12 σ bonds, plus 3 π bonds.",
        trapBn: "৬টি C−H বন্ধন গুনতে অনেকেই ভুলে যান।",
        trapEn: "Don't forget to count the 6 C–H sigma bonds.",
        difficulty: Difficulty.MEDIUM,
      },
    ];
    return fromPool(id, subjectId, chapterId, `${uni} A ${year}`, year, concepts, k, year + idx + offset);
  }

  return {
    id, subjectId, chapterId,
    questionTextBn: qBn, questionTextEn: qEn,
    ...rotateOptions(correct, wrong, year + idx + offset),
    explanationBn: expBn, explanationEn: expEn,
    examTrapBn: trapBn, examTrapEn: trapEn,
    sourceYear: `${uni} A ${year}`, examYear: year, difficulty: Difficulty.MEDIUM,
  };
}

function makeMath(uni: string, offset: number, subjectId: string, chapterId: string, year: number, idx: number): QuestionRow {
  const k = (year - 2020) * 11 + idx + offset * 4;
  const mode = (idx + offset) % 5;
  const id = `${uni.toLowerCase()}a-${year}-mat-${String(idx + 1).padStart(2, "0")}`;
  let qBn = "", qEn = "", expBn = "", expEn = "", trapBn = "", trapEn = "";
  let correct: Bilingual;
  let wrong: [Bilingual, Bilingual, Bilingual];

  if (mode === 0) {
    // Derivative d/dx (a x^n) at x = x0
    const a = 1 + (k % 4);
    const n = 2 + (k % 3);
    const x0 = 1 + (k % 3);
    const val = a * n * Math.pow(x0, n - 1);
    qBn = `f(x) = ${bn(a)}x^${bn(n)} হলে x = ${bn(x0)} বিন্দুতে f'(x) এর মান কত?`;
    qEn = `If f(x) = ${a}x^${n}, what is f'(${x0})?`;
    correct = { bn: bn(val), en: String(val) };
    wrong = [{ bn: bn(a * Math.pow(x0, n)), en: String(a * Math.pow(x0, n)) }, { bn: bn(val + n), en: String(val + n) }, { bn: bn(Math.max(1, val - a)), en: String(Math.max(1, val - a)) }];
    expBn = `f'(x) = ${bn(a * n)}x^${bn(n - 1)}; x = ${bn(x0)} বসালে মান = ${bn(val)}।`;
    expEn = `f'(x) = ${a * n}x^${n - 1}; at x = ${x0}, f'(${x0}) = ${val}.`;
    trapBn = "পাওয়ার সামনে এনে পাওয়ার থেকে ১ বিয়োগ করতে হয়।";
    trapEn = "Bring down n and reduce the exponent by 1.";
  } else if (mode === 1) {
    // Combinations nC2
    const n = 4 + (k % 8);
    const ans = (n * (n - 1)) / 2;
    qBn = `${bn(n)} জন সদস্য থেকে ২ জনের একটি কমিটি কত উপায়ে গঠন করা যাবে? (ⁿC₂)`;
    qEn = `In how many ways can a committee of 2 be chosen from ${n} people? (${n}C₂)`;
    correct = { bn: bn(ans), en: String(ans) };
    wrong = [{ bn: bn(n * (n - 1)), en: String(n * (n - 1)) }, { bn: bn(ans + n), en: String(ans + n) }, { bn: bn(Math.max(1, ans - 2)), en: String(Math.max(1, ans - 2)) }];
    expBn = `ⁿC₂ = n(n−1)/2 = ${bn(n)}×${bn(n - 1)}/2 = ${bn(ans)}।`;
    expEn = `${n}C₂ = ${n}×${n - 1}/2 = ${ans}.`;
    trapBn = "কমিটিতে ক্রম গুরুত্বপূর্ণ নয়, তাই বিন্যাস (ⁿP₂) নয়, সমাবেশ (ⁿC₂)।";
    trapEn = "Order doesn't matter in a committee — use nC2, not nP2.";
  } else if (mode === 2) {
    // Arithmetic progression nth term
    const a = 2 + (k % 7);
    const d = 3 + (k % 5);
    const n = 6 + (k % 6);
    const tn = a + (n - 1) * d;
    qBn = `${bn(a)}, ${bn(a + d)}, ${bn(a + 2 * d)}... সমান্তর ধারার ${bn(n)}তম পদ কত?`;
    qEn = `What is the ${n}th term of the arithmetic progression ${a}, ${a + d}, ${a + 2 * d}, ...?`;
    correct = { bn: bn(tn), en: String(tn) };
    wrong = [{ bn: bn(tn + d), en: String(tn + d) }, { bn: bn(a + n * d), en: String(a + n * d) }, { bn: bn(tn - d), en: String(tn - d) }];
    expBn = `Tₙ = a + (n−1)d = ${bn(a)} + ${bn(n - 1)}×${bn(d)} = ${bn(tn)}।`;
    expEn = `Tₙ = a + (n−1)d = ${a} + ${n - 1}×${d} = ${tn}.`;
    trapBn = "(n−1) দিয়ে গুণ করতে হয়, n দিয়ে নয়।";
    trapEn = "Multiply d by (n−1), not n.";
  } else if (mode === 3) {
    // Slope between two points
    const x1 = 1 + (k % 4);
    const y1 = 2 + (k % 5);
    const slope = 1 + (k % 5);
    const dx = 2 + (k % 3);
    const x2 = x1 + dx;
    const y2 = y1 + slope * dx;
    qBn = `(${bn(x1)}, ${bn(y1)}) এবং (${bn(x2)}, ${bn(y2)}) বিন্দুদ্বয়ের সংযোগ সরলরেখার ঢাল (slope) কত?`;
    qEn = `What is the slope of the line joining (${x1}, ${y1}) and (${x2}, ${y2})?`;
    correct = { bn: bn(slope), en: String(slope) };
    wrong = [{ bn: bn(-slope), en: String(-slope) }, { bn: bn(slope + 1), en: String(slope + 1) }, { bn: bn(dx), en: String(dx) }];
    expBn = `m = (y₂−y₁)/(x₂−x₁) = (${bn(y2)}−${bn(y1)})/(${bn(x2)}−${bn(x1)}) = ${bn(slope)}।`;
    expEn = `m = (${y2}−${y1})/(${x2}−${x1}) = ${slope}.`;
    trapBn = "লবে y এর পার্থক্য এবং হরে x এর পার্থক্য বসে।";
    trapEn = "Always rise over run: Δy / Δx.";
  } else {
    // Quadratic sum of roots (-b/a)
    const a = 1;
    const r1 = 2 + (k % 5);
    const r2 = 1 + (k % 6);
    const sum = r1 + r2;
    const prod = r1 * r2;
    qBn = `x² − ${bn(sum)}x + ${bn(prod)} = 0 সমীকরণের মূলদ্বয়ের যোগফল কত?`;
    qEn = `What is the sum of the roots of x² − ${sum}x + ${prod} = 0?`;
    correct = { bn: bn(sum), en: String(sum) };
    wrong = [{ bn: bn(-sum), en: String(-sum) }, { bn: bn(prod), en: String(prod) }, { bn: bn(Math.abs(r1 - r2)), en: String(Math.abs(r1 - r2)) }];
    expBn = `মূলদ্বয়ের যোগফল = −b/a = −(−${bn(sum)})/${bn(a)} = ${bn(sum)}।`;
    expEn = `Sum of roots = −b/a = ${sum}.`;
    trapBn = "b ঋণাত্মক হওয়ায় −b/a ধনাত্মক হবে।";
    trapEn = "Mind the double negative in −b/a.";
  }

  return {
    id, subjectId, chapterId,
    questionTextBn: qBn, questionTextEn: qEn,
    ...rotateOptions(correct, wrong, year + idx + offset),
    explanationBn: expBn, explanationEn: expEn,
    examTrapBn: trapBn, examTrapEn: trapEn,
    sourceYear: `${uni} A ${year}`, examYear: year, difficulty: Difficulty.MEDIUM,
  };
}

// ============================================================================
// Verified Concept Pools (Biology, Bangla, English, GK-BD, GK-Intl)
// ============================================================================

const BIO_POOL: ConceptItem[] = [
  {
    qBn: "কোষের ‘পাওয়ার হাউস’ (Powerhouse) বলা হয় কাকে?",
    qEn: "Which organelle is known as the 'Powerhouse' of the cell?",
    correct: { bn: "মাইটোকন্ড্রিয়া", en: "Mitochondria" },
    wrong: [{ bn: "রাইবোজোম", en: "Ribosome" }, { bn: "লাইসোজোম", en: "Lysosome" }, { bn: "গলজি বস্তু", en: "Golgi apparatus" }],
    expBn: "মাইটোকন্ড্রিয়ায় কোষীয় শ্বসনের মাধ্যমে ATP উৎপন্ন হয়।",
    expEn: "Mitochondria synthesize ATP through cellular respiration.",
    trapBn: "রাইবোজোম প্রোটিন তৈরি করে, লাইসোজোম সুইসাইডাল ব্যাগ।",
    trapEn: "Ribosome makes proteins; Lysosome is the suicidal bag.",
    difficulty: Difficulty.EASY,
  },
  {
    qBn: "মানবদেহের সবচেয়ে বড় গ্রন্থি কোনটি?",
    qEn: "Which is the largest gland in the human body?",
    correct: { bn: "যকৃৎ (Liver)", en: "Liver" },
    wrong: [{ bn: "অগ্ন্যাশয়", en: "Pancreas" }, { bn: "থাইরয়েড", en: "Thyroid" }, { bn: "পিটুইটারি", en: "Pituitary" }],
    expBn: "যকৃৎ মানবদেহের বৃহত্তম গ্রন্থি এবং এটি পিত্তরস নিঃসরণ করে।",
    expEn: "The liver is the largest internal gland and produces bile.",
    trapBn: "বৃহত্তম অঙ্গ ত্বক, আর বৃহত্তম গ্রন্থি যকৃৎ।",
    trapEn: "Skin is the largest organ; Liver is the largest gland.",
    difficulty: Difficulty.EASY,
  },
  {
    qBn: "DNA-এর ডাবল হেলিক্স মডেল আবিষ্কার করেন কারা?",
    qEn: "Who discovered the double-helix model of DNA?",
    correct: { bn: "ওয়াটসন ও ক্রিক", en: "Watson and Crick" },
    wrong: [{ bn: "ডারউইন ও মেন্ডেল", en: "Darwin and Mendel" }, { bn: "রবার্ট হুক", en: "Robert Hooke" }, { bn: "পাস্তুর", en: "Louis Pasteur" }],
    expBn: "১৯৫৩ সালে জেমস ওয়াটসন ও ফ্রান্সিস ক্রিক DNA-এর ডাবল হেলিক্স গঠন প্রস্তাব করেন।",
    expEn: "Watson and Crick proposed the DNA double-helix structure in 1953.",
    trapBn: "বংশগতির জনক মেন্ডেল, কোষের আবিষ্কারক রবার্ট হুক।",
    trapEn: "Mendel founded genetics; Hooke named cells.",
    difficulty: Difficulty.EASY,
  },
  {
    qBn: "সর্বজনীন দাতা (Universal Donor) রক্তের গ্রুপ কোনটি?",
    qEn: "Which blood group is the universal red-cell donor?",
    correct: { bn: "O নেগেটিভ (O−)", en: "O negative (O−)" },
    wrong: [{ bn: "AB পজিটিভ (AB+)", en: "AB positive (AB+)" }, { bn: "O পজিটিভ (O+)", en: "O positive (O+)" }, { bn: "A নেগেটিভ (A−)", en: "A negative (A−)" }],
    expBn: "O− রক্তে কোনো A, B বা Rh অ্যান্টিজেন থাকে না।",
    expEn: "O− lacks A, B, and Rh antigens.",
    trapBn: "AB+ হলো সর্বজনীন গ্রহীতা (Universal Recipient)।",
    trapEn: "AB+ is universal recipient, not donor.",
    difficulty: Difficulty.MEDIUM,
  },
  {
    qBn: "সালোকসংশ্লেষণ প্রক্রিয়ায় কোন গ্যাস নির্গত হয়?",
    qEn: "Which gas is released during photosynthesis?",
    correct: { bn: "অক্সিজেন (O₂)", en: "Oxygen (O₂)" },
    wrong: [{ bn: "কার্বন ডাই-অক্সাইড (CO₂)", en: "Carbon dioxide (CO₂)" }, { bn: "নাইট্রোজেন (N₂)", en: "Nitrogen (N₂)" }, { bn: "মিথেন (CH₄)", en: "Methane (CH₄)" }],
    expBn: "আলোক পর্যায়ে পানির বিভাজনের ফলে অক্সিজেন মুক্ত হয়।",
    expEn: "Photolysis of water releases oxygen gas.",
    trapBn: "উদ্ভিদ CO₂ গ্রহণ করে ও O₂ ছাড়ে।",
    trapEn: "CO₂ is consumed; O₂ is released.",
    difficulty: Difficulty.EASY,
  },
];

const BANGLA_ARTS_POOL: ConceptItem[] = [
  {
    qBn: "‘গীতাঞ্জলি’ কাব্যগ্রন্থের ইংরেজি অনুবাদের ভূমিকা কে লিখেছিলেন?",
    qEn: "Who wrote the introduction to the English edition of 'Gitanjali'?",
    correct: { bn: "ডব্লিউ বি ইয়েটস (W. B. Yeats)", en: "W. B. Yeats" },
    wrong: [{ bn: "টি এস এলিয়ট", en: "T. S. Eliot" }, { bn: "ই এম ফর্স্টার", en: "E. M. Forster" }, { bn: "জর্জ বার্নার্ড শ", en: "G. B. Shaw" }],
    expBn: "আইরিশ কবি ডব্লিউ বি ইয়েটস ‘Song Offerings’ (গীতাঞ্জলি)-এর ভূমিকা লেখেন।",
    expEn: "Irish poet W. B. Yeats authored the preface to Song Offerings.",
    trapBn: "রবীন্দ্রনাথ নিজেই অনুবাদ করেন, ভূমিকা লেখেন ইয়েটস।",
    trapEn: "Tagore translated it; Yeats wrote the introduction.",
    difficulty: Difficulty.EASY,
  },
  {
    qBn: "বাংলা ভাষার আদি নিদর্শন কোনটি?",
    qEn: "What is the earliest known literary specimen of Bengali?",
    correct: { bn: "চর্যাপদ", en: "Charyapada" },
    wrong: [{ bn: "শ্রীকৃষ্ণকীর্তন", en: "Srikrishnakirtana" }, { bn: "মঙ্গলকাব্য", en: "Mangalkavya" }, { bn: "বৈষ্ণব পদাবলী", en: "Vaishnava Padavali" }],
    expBn: "হরপ্রসাদ শাস্ত্রী ১৯০৭ সালে নেপালের রাজদরবার থেকে চর্যাপদ আবিষ্কার করেন।",
    expEn: "Haraprasad Shastri discovered Charyapada in Nepal in 1907.",
    trapBn: "মধ্যযুগের আদি নিদর্শন শ্রীকৃষ্ণকীর্তন; প্রাচীন যুগের চর্যাপদ।",
    trapEn: "Charyapada is ancient; Srikrishnakirtana is medieval.",
    difficulty: Difficulty.EASY,
  },
  {
    qBn: "কোন বানানটি শুদ্ধ?",
    qEn: "Which Bengali spelling is correct?",
    correct: { bn: "মুমূর্ষু", en: "মুমূর্ষু" },
    wrong: [{ bn: "মুমুর্ষু", en: "মুমুর্ষু" }, { bn: "মূমূর্ষু", en: "মূমূর্ষু" }, { bn: "মুমূর্ষূ", en: "মুমূর্ষূ" }],
    expBn: "শুদ্ধ ক্রম: হ্রস্ব-উ (ু), দীর্ঘ-ঊ (ূ), হ্রস্ব-উ (ু) — মুমূর্ষু।",
    expEn: "Vowel marks follow u–ū–u in মুমূর্ষু.",
    trapBn: "পরীক্ষায় দীর্ঘ/হ্রস্ব উ-কারের ক্রম উল্টে দেওয়া হয়।",
    trapEn: "Watch the exact short-long-short vowel order.",
    difficulty: Difficulty.MEDIUM,
  },
  {
    qBn: "‘বিদ্রোহী’ কবিতাটি কাজী নজরুল ইসলামের কোন কাব্যগ্রন্থের অন্তর্ভুক্ত?",
    qEn: "In which book of poems was Nazrul's 'Bidrohi' published?",
    correct: { bn: "অগ্নিবীণা", en: "Agnibina" },
    wrong: [{ bn: "বিষের বাঁশি", en: "Bisher Banshi" }, { bn: "ভাঙার গান", en: "Bhangar Gaan" }, { bn: "সঞ্চিতা", en: "Sanchita" }],
    expBn: "১৯২২ সালে প্রকাশিত প্রথম কাব্যগ্রন্থ ‘অগ্নিবীণা’-তে বিদ্রোহী অন্তর্ভুক্ত।",
    expEn: "'Bidrohi' appears in Nazrul's debut collection Agnibina (1922).",
    trapBn: "সঞ্চিতা একটি সংকলন গ্রন্থ।",
    trapEn: "Sanchita is an anthology, not the original collection.",
    difficulty: Difficulty.EASY,
  },
  {
    qBn: "‘অর্থের দিক থেকে’ বাংলা শব্দ কত প্রকার?",
    qEn: "Into how many classes are Bengali words divided by meaning?",
    correct: { bn: "৩ প্রকার", en: "3 types" },
    wrong: [{ bn: "২ প্রকার", en: "2 types" }, { bn: "৪ প্রকার", en: "4 types" }, { bn: "৫ প্রকার", en: "5 types" }],
    expBn: "যৌগিক, রূঢ়ি ও যোগরূঢ় — এই ৩ প্রকার।",
    expEn: "Yaugik, Rudhi, and Yogarudha — 3 semantic types.",
    trapBn: "উৎস অনুসারে ৫ প্রকার, কিন্তু অর্থ অনুসারে ৩ প্রকার।",
    trapEn: "5 by origin; 3 by meaning.",
    difficulty: Difficulty.MEDIUM,
  },
  {
    qBn: "‘লালসালু’ উপন্যাসের রচয়িতা কে?",
    qEn: "Who authored the classic Bengali novel 'Lalsalu'?",
    correct: { bn: "সৈয়দ ওয়ালীউল্লাহ", en: "Syed Waliullah" },
    wrong: [{ bn: "মানিক বন্দ্যোপাধ্যায়", en: "Manik Bandopadhyay" }, { bn: "শওকত ওসমান", en: "Shawkat Osman" }, { bn: "তারাশঙ্কর", en: "Tarashankar" }],
    expBn: "সৈয়দ ওয়ালীউল্লাহ ১৯৪৮ সালে ‘লালসালু’ রচনা করেন।",
    expEn: "Syed Waliullah wrote Lalsalu in 1948.",
    trapBn: "মজিদ ও জমিলা এই উপন্যাসের কেন্দ্রীয় চরিত্র।",
    trapEn: "Published in English as Tree Without Roots.",
    difficulty: Difficulty.EASY,
  },
];

const ENG_POOL: ConceptItem[] = [
  {
    qBn: "সঠিক verb নির্বাচন করুন: One of my friends ___ a doctor.",
    qEn: "Choose the correct verb: One of my friends ___ a doctor.",
    correct: { bn: "is", en: "is" },
    wrong: [{ bn: "are", en: "are" }, { bn: "were", en: "were" }, { bn: "have", en: "have" }],
    expBn: "‘One of + plural noun’ এর পর সর্বদা singular verb (is) বসে।",
    expEn: "'One of + plural noun' takes a singular verb.",
    trapBn: "friends দেখে are বসালে ভুল হবে।",
    trapEn: "The real subject is 'One', not 'friends'.",
    difficulty: Difficulty.EASY,
  },
  {
    qBn: "‘EPHEMERAL’ শব্দের বিপরীত শব্দ (Antonym) কোনটি?",
    qEn: "What is the antonym of 'EPHEMERAL'?",
    correct: { bn: "Permanent", en: "Permanent" },
    wrong: [{ bn: "Brief", en: "Brief" }, { bn: "Fragile", en: "Fragile" }, { bn: "Fleeting", en: "Fleeting" }],
    expBn: "Ephemeral অর্থ ক্ষণস্থায়ী; বিপরীত হলো Permanent।",
    expEn: "Ephemeral means short-lived; Permanent is its antonym.",
    trapBn: "Brief ও Fleeting এর সমার্থক।",
    trapEn: "Brief and Fleeting are synonyms.",
    difficulty: Difficulty.MEDIUM,
  },
  {
    qBn: "সঠিক বানান কোনটি?",
    qEn: "Choose the correctly spelled word:",
    correct: { bn: "Bureaucracy", en: "Bureaucracy" },
    wrong: [{ bn: "Burocracy", en: "Burocracy" }, { bn: "Beaurocracy", en: "Beaurocracy" }, { bn: "Bureacracy", en: "Bureacracy" }],
    expBn: "সঠিক বানান: B-u-r-e-a-u-c-r-a-c-y।",
    expEn: "Spelled B-u-r-e-a-u-c-r-a-c-y.",
    trapBn: "‘eau’ অংশটিতে প্রায়ই ভুল হয়।",
    trapEn: "Remember the French 'eau' spelling.",
    difficulty: Difficulty.MEDIUM,
  },
  {
    qBn: "‘At the eleventh hour’ idiom-এর অর্থ কী?",
    qEn: "What does the idiom 'At the eleventh hour' mean?",
    correct: { bn: "একদম শেষ মুহূর্তে", en: "At the very last moment" },
    wrong: [{ bn: "সকাল এগারোটায়", en: "At 11 AM" }, { bn: "খুব তাড়াতাড়ি", en: "Very early" }, { bn: "মধ্যরাতে", en: "At midnight" }],
    expBn: "কোনো কাজ সম্পন্ন হওয়ার শেষ মুহূর্তে বোঝাতে এ বাগধারা ব্যবহৃত হয়।",
    expEn: "It means just before it is too late.",
    trapBn: "এটি সময়-নির্দেশক আক্ষরিক অর্থ নয়।",
    trapEn: "Don't interpret it literally as 11 o'clock.",
    difficulty: Difficulty.EASY,
  },
  {
    qBn: "সঠিক preposition বসান: She insisted ___ paying the bill.",
    qEn: "Choose the right preposition: She insisted ___ paying the bill.",
    correct: { bn: "on", en: "on" },
    wrong: [{ bn: "to", en: "to" }, { bn: "at", en: "at" }, { bn: "with", en: "with" }],
    expBn: "‘insist on + gerund (-ing)’ সঠিক ইংরেজি প্রয়োগ।",
    expEn: "The verb 'insist' collocates with 'on + -ing'.",
    trapBn: "‘insist to pay’ ব্যাকরণগতভাবে ভুল।",
    trapEn: "Never use 'insist to + verb'.",
    difficulty: Difficulty.EASY,
  },
];

const GK_BD_POOL: ConceptItem[] = [
  {
    qBn: "বাংলাদেশের সংবিধান কবে কার্যকর হয়?",
    qEn: "On what date did the Constitution of Bangladesh take effect?",
    correct: { bn: "১৬ ডিসেম্বর ১৯৭২", en: "December 16, 1972" },
    wrong: [{ bn: "৪ নভেম্বর ১৯৭২", en: "November 4, 1972" }, { bn: "২৬ মার্চ ১৯৭২", en: "March 26, 1972" }, { bn: "১০ জানুয়ারি ১৯৭২", en: "January 10, 1972" }],
    expBn: "৪ নভেম্বর ১৯৭২ গৃহীত হয়ে ১৬ ডিসেম্বর ১৯৭২ থেকে কার্যকর হয়।",
    expEn: "Adopted Nov 4, 1972; effective Dec 16, 1972.",
    trapBn: "‘গৃহীত’ (৪ নভেম্বর) ও ‘কার্যকর’ (১৬ ডিসেম্বর) আলাদা তারিখ।",
    trapEn: "Adopted vs effective dates are frequently swapped.",
    difficulty: Difficulty.EASY,
  },
  {
    qBn: "ঐতিহাসিক ৬-দফা দাবি কবে ও কোথায় উত্থাপন করা হয়?",
    qEn: "Where and when was the historic Six-Point Demand announced?",
    correct: { bn: "১৯৬৬, লাহোর", en: "1966, Lahore" },
    wrong: [{ bn: "১৯৬৯, ঢাকা", en: "1969, Dhaka" }, { bn: "১৯৫৪, কলকাতা", en: "1954, Kolkata" }, { bn: "১৯৭০, করাচি", en: "1970, Karachi" }],
    expBn: "১৯৬৬ সালের ৫-৬ ফেব্রুয়ারি লাহোরে বঙ্গবন্ধু ৬-দফা দাবি পেশ করেন।",
    expEn: "Sheikh Mujibur Rahman presented the Six-Point Demand in Lahore in Feb 1966.",
    trapBn: "আনুষ্ঠানিক দিবস ৭ জুন ১৯৬৬, কিন্তু ঘোষণা লাহোরে ফেব্রুয়ারিতে।",
    trapEn: "Announced in Lahore (Feb 1966).",
    difficulty: Difficulty.EASY,
  },
  {
    qBn: "মুক্তিযুদ্ধের সময় বাংলাদেশকে কয়টি সেক্টরে ভাগ করা হয়েছিল?",
    qEn: "Into how many sectors was Bangladesh divided during the 1971 Liberation War?",
    correct: { bn: "১১টি", en: "11" },
    wrong: [{ bn: "৯টি", en: "9" }, { bn: "১০টি", en: "10" }, { bn: "১২টি", en: "12" }],
    expBn: "নৌ-কমান্ডো (সেক্টর ১০) সহ মোট ১১টি সেক্টরে ভাগ করা হয়েছিল।",
    expEn: "There were 11 sectors including naval Sector 10.",
    trapBn: "সেক্টর ১০ ছিল একমাত্র সেক্টর যার কোনো নির্দিষ্ট ভৌগোলিক সীমানা ছিল না।",
    trapEn: "Sector 10 was the naval commando sector.",
    difficulty: Difficulty.EASY,
  },
  {
    qBn: "বাংলাদেশের একমাত্র প্রবাল দ্বীপ কোনটি?",
    qEn: "Which is the only coral island in Bangladesh?",
    correct: { bn: "সেন্টমার্টিন", en: "Saint Martin's Island" },
    wrong: [{ bn: "সন্দ্বীপ", en: "Sandwip" }, { bn: "হাতিয়া", en: "Hatiya" }, { bn: "মহেশখালী", en: "Maheshkhali" }],
    expBn: "বঙ্গোপসাগরের উত্তর-পূর্বে অবস্থিত সেন্টমার্টিন দেশের একমাত্র প্রবাল দ্বীপ।",
    expEn: "Saint Martin's Island (Narikel Jinjira) is the sole coral island.",
    trapBn: "মহেশখালী একমাত্র পাহাড়ি দ্বীপ।",
    trapEn: "Maheshkhali is the only hilly island.",
    difficulty: Difficulty.EASY,
  },
  {
    qBn: "‘পদ্মা সেতু’র মোট দৈর্ঘ্য কত কিলোমিটার?",
    qEn: "What is the total length of the Padma Bridge?",
    correct: { bn: "৬.১৫ কিলোমিটার", en: "6.15 km" },
    wrong: [{ bn: "৪.৮০ কিলোমিটার", en: "4.80 km" }, { bn: "৫.৫০ কিলোমিটার", en: "5.50 km" }, { bn: "৭.১০ কিলোমিটার", en: "7.10 km" }],
    expBn: "মূল পদ্মা সেতুর দৈর্ঘ্য ৬.১৫ কিমি এবং ৪১টি স্প্যান রয়েছে।",
    expEn: "The main Padma Bridge spans 6.15 km with 41 spans.",
    trapBn: "৪.৮ কিমি হলো যমুনা (বঙ্গবন্ধু) সেতু।",
    trapEn: "4.8 km is the Jamuna Bridge.",
    difficulty: Difficulty.EASY,
  },
];

const GK_INTL_POOL: ConceptItem[] = [
  {
    qBn: "জাতিসংঘ (UN) কত সালে প্রতিষ্ঠিত হয়?",
    qEn: "In which year was the United Nations (UN) founded?",
    correct: { bn: "১৯৪৫", en: "1945" },
    wrong: [{ bn: "১৯১৯", en: "1919" }, { bn: "১৯৪৮", en: "1948" }, { bn: "১৯৫০", en: "1950" }],
    expBn: "দ্বিতীয় বিশ্বযুদ্ধের পর ২৪ অক্টোবর ১৯৪৫ সালে জাতিসংঘ প্রতিষ্ঠিত হয়।",
    expEn: "The UN was established on October 24, 1945.",
    trapBn: "১৯১৯ সালে লিগ অব নেশনস গঠিত হয়েছিল।",
    trapEn: "1919 was the League of Nations.",
    difficulty: Difficulty.EASY,
  },
  {
    qBn: "‘SAARC’-এর সদর দপ্তর কোথায় অবস্থিত?",
    qEn: "Where is the headquarters of SAARC located?",
    correct: { bn: "কাঠমান্ডু, নেপাল", en: "Kathmandu, Nepal" },
    wrong: [{ bn: "ঢাকা, বাংলাদেশ", en: "Dhaka, Bangladesh" }, { bn: "নয়াদিল্লি, ভারত", en: "New Delhi, India" }, { bn: "কলম্বো, শ্রীলঙ্কা", en: "Colombo, Sri Lanka" }],
    expBn: "১৯৮৫ সালে ঢাকায় প্রতিষ্ঠিত হলেও SAARC-এর সচিবালয় নেপালের কাঠমান্ডুতে।",
    expEn: "Founded in Dhaka (1985), its Secretariat is in Kathmandu.",
    trapBn: "প্রতিষ্ঠাস্থান ঢাকা, সদর দপ্তর কাঠমান্ডু।",
    trapEn: "Don't confuse founding city (Dhaka) with HQ (Kathmandu).",
    difficulty: Difficulty.EASY,
  },
  {
    qBn: "আন্তর্জাতিক বিচার আদালতের (ICJ) সদর দপ্তর কোথায়?",
    qEn: "Where is the International Court of Justice (ICJ) located?",
    correct: { bn: "দ্য হেগ, নেদারল্যান্ডস", en: "The Hague, Netherlands" },
    wrong: [{ bn: "জেনেভা", en: "Geneva" }, { bn: "নিউইয়র্ক", en: "New York" }, { bn: "ভিয়েনা", en: "Vienna" }],
    expBn: "নেদারল্যান্ডসের দ্য হেগ শহরের পিস প্যালেসে ICJ অবস্থিত।",
    expEn: "ICJ sits at the Peace Palace in The Hague.",
    trapBn: "জাতিসংঘের প্রায় সব মূল অঙ্গ নিউইয়র্কে, ব্যতিক্রম শুধু ICJ।",
    trapEn: "ICJ is the only principal UN organ outside New York.",
    difficulty: Difficulty.MEDIUM,
  },
  {
    qBn: "পৃথিবীর গভীরতম মহাসাগর কোনটি?",
    qEn: "Which is the deepest ocean on Earth?",
    correct: { bn: "প্রশান্ত মহাসাগর", en: "Pacific Ocean" },
    wrong: [{ bn: "আটলান্টিক মহাসাগর", en: "Atlantic Ocean" }, { bn: "ভারত মহাসাগর", en: "Indian Ocean" }, { bn: "আর্কটিক মহাসাগর", en: "Arctic Ocean" }],
    expBn: "প্রশান্ত মহাসাগরের মারিয়ানা খাত পৃথিবীর গভীরতম স্থান।",
    expEn: "The Mariana Trench in the Pacific is Earth's deepest point.",
    trapBn: "আয়তন ও গভীরতা—দুই দিকেই প্রশান্ত মহাসাগর শীর্ষে।",
    trapEn: "Pacific is both the largest and deepest ocean.",
    difficulty: Difficulty.EASY,
  },
  {
    qBn: "‘UNESCO’-এর প্রধান কাজ কোন ক্ষেত্রে?",
    qEn: "UNESCO focuses primarily on:",
    correct: { bn: "শিক্ষা, বিজ্ঞান ও সংস্কৃতি", en: "Education, science, and culture" },
    wrong: [{ bn: "বিশ্ব স্বাস্থ্য", en: "Global health" }, { bn: "কৃষি ও খাদ্য", en: "Agriculture and food" }, { bn: "সামরিক নিরাপত্তা", en: "Military security" }],
    expBn: "প্যারিসভিত্তিক UNESCO শিক্ষা, বিজ্ঞান ও সাংস্কৃতিক ঐতিহ্য সংরক্ষণে কাজ করে।",
    expEn: "Headquartered in Paris, UNESCO promotes education, science, and culture.",
    trapBn: "স্বাস্থ্য WHO, খাদ্য FAO।",
    trapEn: "WHO = health; FAO = food.",
    difficulty: Difficulty.EASY,
  },
];

async function seedScienceUnit(uni: string, offset: number) {
  const unit = await prisma.unit.findFirst({
    where: { universityGroup: { equals: uni, mode: "insensitive" }, stream: Stream.SCIENCE },
    select: { id: true },
  });
  if (!unit) return 0;

  const specs = [
    { key: "phy", bn: "পদার্থবিজ্ঞান", en: "Physics", chBn: "বল, গতি ও তড়িৎ", chEn: "Mechanics & Electricity", count: 25 },
    { key: "che", bn: "রসায়ন", en: "Chemistry", chBn: "মোল, গ্যাস ও pH", chEn: "Stoichiometry & pH", count: 25 },
    { key: "mat", bn: "উচ্চতর গণিত", en: "Higher Math", chBn: "ক্যালকুলাস, ধারা ও স্থানাঙ্ক", chEn: "Calculus & Geometry", count: 25 },
    { key: "bio", bn: "জীববিজ্ঞান", en: "Biology", chBn: "কোষ ও মানবদেহ", chEn: "Cell & Physiology", count: 15 },
    { key: "eng", bn: "ইংরেজি", en: "English", chBn: "গ্রামার ও ভোকাবুলারি", chEn: "Grammar & Vocabulary", count: 10 },
  ] as const;

  const refs = new Map<string, { subjectId: string; chapterId: string }>();
  for (let i = 0; i < specs.length; i++) {
    const s = specs[i];
    const subjectId = `seed-sub-${uni.toLowerCase()}a-${s.key}`;
    const chapterId = `seed-chap-${uni.toLowerCase()}a-${s.key}`;
    await prisma.subject.upsert({
      where: { id: subjectId },
      update: { nameBn: s.bn, nameEn: s.en, orderIndex: i + 1 },
      create: { id: subjectId, unitId: unit.id, nameBn: s.bn, nameEn: s.en, orderIndex: i + 1 },
    });
    await prisma.chapter.upsert({
      where: { id: chapterId },
      update: { nameBn: s.chBn, nameEn: s.chEn },
      create: { id: chapterId, subjectId, nameBn: s.chBn, nameEn: s.chEn },
    });
    refs.set(s.key, { subjectId, chapterId });
  }

  const questions: QuestionRow[] = [];
  for (const year of YEARS) {
    for (const s of specs) {
      const r = refs.get(s.key)!;
      for (let i = 0; i < s.count; i++) {
        const id = `${uni.toLowerCase()}a-${year}-${s.key}-${String(i + 1).padStart(2, "0")}`;
        if (s.key === "phy") questions.push(makePhysics(uni, offset, r.subjectId, r.chapterId, year, i));
        else if (s.key === "che") questions.push(makeChemistry(uni, offset, r.subjectId, r.chapterId, year, i));
        else if (s.key === "mat") questions.push(makeMath(uni, offset, r.subjectId, r.chapterId, year, i));
        else if (s.key === "bio") questions.push(fromPool(id, r.subjectId, r.chapterId, `${uni} A ${year}`, year, BIO_POOL, i + year, year + i + offset));
        else questions.push(fromPool(id, r.subjectId, r.chapterId, `${uni} A ${year}`, year, ENG_POOL, i + year, year + i + offset));
      }
    }
  }

  const res = await prisma.question.createMany({ data: questions, skipDuplicates: true });

  const examId = `seed-exam-${uni.toLowerCase()}a-2025`;
  const isFree = uni === "GST";
  const ids2025 = questions.filter((q) => q.examYear === 2025).slice(0, 100).map((q) => q.id);
  await prisma.exam.upsert({
    where: { id: examId },
    update: { totalQuestions: ids2025.length, durationMinutes: 60, isFree, status: ExamStatus.PUBLISHED },
    create: {
      id: examId, unitId: unit.id,
      titleBn: `${uni} বিজ্ঞান (A ইউনিট) — পূর্ণাঙ্গ মডেল টেস্ট ২০২৫`,
      titleEn: `${uni} Science (A Unit) — Full Model Test 2025`,
      totalQuestions: ids2025.length, durationMinutes: 60,
      negativeMark: 0.25, passMark: 30, isFree, status: ExamStatus.PUBLISHED,
    },
  });
  const ec = await prisma.examQuestion.count({ where: { examId } });
  if (ec !== ids2025.length) {
    await prisma.examQuestion.deleteMany({ where: { examId } });
    await prisma.examQuestion.createMany({
      data: ids2025.map((questionId, pos) => ({ examId, questionId, position: pos + 1 })),
      skipDuplicates: true,
    });
  }
  console.log(`SCIENCE ${uni}: +${res.count} inserted (${isFree ? "FREE" : "PRO"} mock ready)`);
  return res.count;
}

async function seedArtsUnit(uni: string, offset: number) {
  const unit = await prisma.unit.findFirst({
    where: { universityGroup: { equals: uni, mode: "insensitive" }, stream: Stream.ARTS },
    select: { id: true },
  });
  if (!unit) return 0;

  const specs = [
    { key: "ban", bn: "বাংলা", en: "Bangla", chBn: "সাহিত্য ও ব্যাকরণ", chEn: "Literature & Grammar", count: 30, pool: BANGLA_ARTS_POOL },
    { key: "eng", bn: "ইংরেজি", en: "English", chBn: "গ্রামার ও ভোকাবুলারি", chEn: "Grammar & Vocabulary", count: 30, pool: ENG_POOL },
    { key: "gkb", bn: "সাধারণ জ্ঞান (বাংলাদেশ)", en: "GK: Bangladesh Affairs", chBn: "মুক্তিযুদ্ধ ও সংবিধান", chEn: "History & Constitution", count: 20, pool: GK_BD_POOL },
    { key: "gki", bn: "সাধারণ জ্ঞান (আন্তর্জাতিক)", en: "GK: International Affairs", chBn: "সংস্থা ও বিশ্ব ভূগোল", chEn: "Organizations & Geography", count: 20, pool: GK_INTL_POOL },
  ] as const;

  const refs = new Map<string, { subjectId: string; chapterId: string }>();
  for (let i = 0; i < specs.length; i++) {
    const s = specs[i];
    const subjectId = `seed-sub-${uni.toLowerCase()}b-${s.key}`;
    const chapterId = `seed-chap-${uni.toLowerCase()}b-${s.key}`;
    await prisma.subject.upsert({
      where: { id: subjectId },
      update: { nameBn: s.bn, nameEn: s.en, orderIndex: i + 1 },
      create: { id: subjectId, unitId: unit.id, nameBn: s.bn, nameEn: s.en, orderIndex: i + 1 },
    });
    await prisma.chapter.upsert({
      where: { id: chapterId },
      update: { nameBn: s.chBn, nameEn: s.chEn },
      create: { id: chapterId, subjectId, nameBn: s.chBn, nameEn: s.chEn },
    });
    refs.set(s.key, { subjectId, chapterId });
  }

  const questions: QuestionRow[] = [];
  for (const year of YEARS) {
    for (const s of specs) {
      const r = refs.get(s.key)!;
      for (let i = 0; i < s.count; i++) {
        const id = `${uni.toLowerCase()}b-${year}-${s.key}-${String(i + 1).padStart(2, "0")}`;
        questions.push(fromPool(id, r.subjectId, r.chapterId, `${uni} B ${year}`, year, s.pool, i + year + offset, year + i + offset));
      }
    }
  }

  const res = await prisma.question.createMany({ data: questions, skipDuplicates: true });

  const examId = `seed-exam-${uni.toLowerCase()}b-2025`;
  const isFree = uni === "DU";
  const ids2025 = questions.filter((q) => q.examYear === 2025).slice(0, 100).map((q) => q.id);
  await prisma.exam.upsert({
    where: { id: examId },
    update: { totalQuestions: ids2025.length, durationMinutes: 60, isFree, status: ExamStatus.PUBLISHED },
    create: {
      id: examId, unitId: unit.id,
      titleBn: `${uni} মানবিক (B ইউনিট) — পূর্ণাঙ্গ মডেল টেস্ট ২০২৫`,
      titleEn: `${uni} Arts (B Unit) — Full Model Test 2025`,
      totalQuestions: ids2025.length, durationMinutes: 60,
      negativeMark: 0.25, passMark: 30, isFree, status: ExamStatus.PUBLISHED,
    },
  });
  const ec = await prisma.examQuestion.count({ where: { examId } });
  if (ec !== ids2025.length) {
    await prisma.examQuestion.deleteMany({ where: { examId } });
    await prisma.examQuestion.createMany({
      data: ids2025.map((questionId, pos) => ({ examId, questionId, position: pos + 1 })),
      skipDuplicates: true,
    });
  }
  console.log(`ARTS    ${uni}: +${res.count} inserted (${isFree ? "FREE" : "PRO"} mock ready)`);
  return res.count;
}

async function main() {
  const t0 = performance.now();
  let total = 0;
  for (let i = 0; i < UNIS.length; i++) {
    total += await seedScienceUnit(UNIS[i], i + 1);
    total += await seedArtsUnit(UNIS[i], i + 1);
  }
  console.log(`\nDONE in ${((performance.now() - t0) / 1000).toFixed(2)}s — total newly inserted Science & Arts MCQs: ${total}`);
  await prisma.$disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await prisma.$disconnect();
  process.exit(1);
});
