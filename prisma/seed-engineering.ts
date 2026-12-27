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

type Bilingual = { bn: string; en: string };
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

const ENG_UNIS = [
  {
    code: "BUET",
    slug: "buet-engineering",
    nameBn: "বুয়েট (BUET) — ইঞ্জিনিয়ারিং",
    nameEn: "BUET — Engineering",
    offset: 1,
    isFree: true,
    englishCount: 0,
    mathCount: 35,
  },
  {
    code: "CUET",
    slug: "cuet-engineering",
    nameBn: "চুয়েট (CUET) — ইঞ্জিনিয়ারিং",
    nameEn: "CUET — Engineering",
    offset: 2,
    isFree: false,
    englishCount: 5,
    mathCount: 30,
  },
  {
    code: "KUET",
    slug: "kuet-engineering",
    nameBn: "কুয়েট (KUET) — ইঞ্জিনিয়ারিং",
    nameEn: "KUET — Engineering",
    offset: 3,
    isFree: false,
    englishCount: 5,
    mathCount: 30,
  },
  {
    code: "RUET",
    slug: "ruet-engineering",
    nameBn: "রুয়েট (RUET) — ইঞ্জিনিয়ারিং",
    nameEn: "RUET — Engineering",
    offset: 4,
    isFree: false,
    englishCount: 5,
    mathCount: 30,
  },
] as const;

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

function makeEngPhysics(uni: string, offset: number, subjectId: string, chapterId: string, year: number, idx: number): QuestionRow {
  const k = (year - 2020) * 13 + idx + offset * 5;
  const mode = (idx + offset) % 5;
  const id = `${uni.toLowerCase()}-${year}-phy-${String(idx + 1).padStart(2, "0")}`;
  let qBn = "", qEn = "", expBn = "", expEn = "", trapBn = "", trapEn = "";
  let correct: Bilingual;
  let wrong: [Bilingual, Bilingual, Bilingual];

  if (mode === 0) {
    // Projectile range R = v^2 sin(2θ) / g (θ=45°, g=10)
    const v = 10 + (k % 8) * 10;
    const range = (v * v) / 10;
    qBn = `একটি প্রাসকে ${bn(v)} m/s বেগে ৪৫° কোণে নিক্ষেপ করা হলে সর্বোচ্চ আনুভূমিক পাল্লা কত? (g = ১০ m/s²)`;
    qEn = `A projectile is launched at ${v} m/s at 45°. What is its horizontal range? (g = 10 m/s²)`;
    correct = b(range, "m", "m");
    wrong = [b(range / 2, "m", "m"), b(range * 2, "m", "m"), b(v * 10, "m", "m")];
    expBn = `R = v²sin90°/g = ${bn(v)}²/10 = ${bn(range)} m।`;
    expEn = `R = v²sin(90°)/g = ${v}²/10 = ${range} m.`;
    trapBn = "৪৫° কোণে পাল্লা সর্বোচ্চ হয় (sin90° = ১)।";
    trapEn = "Horizontal range peaks at 45° (sin 2θ = 1).";
  } else if (mode === 1) {
    // Parallel equivalent resistance
    const r = 6 + (k % 6) * 4;
    const eq = r / 2;
    qBn = `${bn(r)} Ω মানের দুটি সমান রোধ সমান্তরালে যুক্ত করলে তুল্য রোধ কত হবে?`;
    qEn = `Two identical ${r} Ω resistors are connected in parallel. What is the equivalent resistance?`;
    correct = b(eq, "Ω", "Ω");
    wrong = [b(r * 2, "Ω", "Ω"), b(r, "Ω", "Ω"), b(eq + 2, "Ω", "Ω")];
    expBn = `সমান্তরালে সমান দুটি রোধের তুল্য রোধ = R/2 = ${bn(r)}/2 = ${bn(eq)} Ω।`;
    expEn = `For two equal resistors in parallel, R_eq = R/2 = ${eq} Ω.`;
    trapBn = "শ্রেণিতে ২R হয়, কিন্তু সমান্তরালে R/2 হয়।";
    trapEn = "Series doubles resistance; parallel halves it.";
  } else if (mode === 2) {
    // Capacitor energy U = 1/2 C V^2
    const c = 2 * (1 + (k % 5));
    const v = 4 + (k % 6) * 2;
    const energy = 0.5 * c * v * v;
    qBn = `${bn(c)} F ধারকত্বের একটি ধারককে ${bn(v)} V বিভবে চার্জিত করলে সঞ্চিত শক্তি কত?`;
    qEn = `A ${c} F capacitor is charged to ${v} V. What is the stored electrical energy?`;
    correct = b(energy, "J", "J");
    wrong = [b(c * v * v, "J", "J"), b(c * v, "J", "J"), b(energy + 10, "J", "J")];
    expBn = `U = ½CV² = ½ × ${bn(c)} × ${bn(v)}² = ${bn(energy)} J।`;
    expEn = `U = ½CV² = ½ × ${c} × ${v}² = ${energy} J.`;
    trapBn = "½ গুণ করতে ভুলবেন না; CV হলো চার্জ Q।";
    trapEn = "Don't confuse energy (½CV²) with charge (CV).";
  } else if (mode === 3) {
    // Carnot efficiency η = (1 - T2/T1) * 100%
    const t2 = 200 + (k % 4) * 50;
    const t1 = t2 * 2;
    const eff = 50;
    const mult = [0.25, 0.4, 0.5, 0.6][k % 4];
    const tCold = Math.round(t1 * (1 - mult));
    const exactEff = Math.round((1 - tCold / t1) * 100);
    qBn = `একটি কার্নো ইঞ্জিনের উৎস তাপমাত্রা ${bn(t1)} K এবং গ্রাহকের তাপমাত্রা ${bn(tCold)} K হলে কর্মদক্ষতা কত?`;
    qEn = `A Carnot engine operates between ${t1} K (source) and ${tCold} K (sink). What is its efficiency?`;
    correct = b(exactEff, "%", "%");
    wrong = [b(100 - exactEff, "%", "%"), b(Math.min(95, exactEff + 15), "%", "%"), b(Math.max(5, eff - 10), "%", "%")];
    expBn = `η = (1 − T₂/T₁) × ১০০% = (1 − ${bn(tCold)}/${bn(t1)}) × ১০০% = ${bn(exactEff)}%।`;
    expEn = `η = (1 − ${tCold}/${t1}) × 100% = ${exactEff}%.`;
    trapBn = "তাপমাত্রা অবশ্যই কেলভিন (K) স্কেলে বসাতে হয়।";
    trapEn = "Always convert temperatures to Kelvin.";
  } else {
    // Wave velocity v = f * λ
    const f = 50 + (k % 10) * 50;
    const lam = 2 + (k % 5);
    const v = f * lam;
    qBn = `একটি তরঙ্গের কম্পাঙ্ক ${bn(f)} Hz এবং তরঙ্গদৈর্ঘ্য ${bn(lam)} m হলে তরঙ্গবেগ কত?`;
    qEn = `A wave has frequency ${f} Hz and wavelength ${lam} m. What is its speed?`;
    correct = b(v, "m/s", "m/s");
    wrong = [b(f / lam, "m/s", "m/s"), b(v + f, "m/s", "m/s"), b(v / 2, "m/s", "m/s")];
    expBn = `v = fλ = ${bn(f)} × ${bn(lam)} = ${bn(v)} m/s।`;
    expEn = `v = fλ = ${f} × ${lam} = ${v} m/s.`;
    trapBn = "একক SI-তে (Hz ও m) থাকতে হবে।";
    trapEn = "Multiply frequency by wavelength directly in SI units.";
  }

  return {
    id, subjectId, chapterId,
    questionTextBn: qBn, questionTextEn: qEn,
    ...rotateOptions(correct, wrong, year + idx + offset),
    explanationBn: expBn, explanationEn: expEn,
    examTrapBn: trapBn, examTrapEn: trapEn,
    sourceYear: `${uni} ${year}`, examYear: year, difficulty: Difficulty.HARD,
  };
}

function makeEngChemistry(uni: string, offset: number, subjectId: string, chapterId: string, year: number, idx: number): QuestionRow {
  const k = (year - 2020) * 11 + idx + offset * 3;
  const mode = (idx + offset) % 5;
  const id = `${uni.toLowerCase()}-${year}-che-${String(idx + 1).padStart(2, "0")}`;
  let qBn = "", qEn = "", expBn = "", expEn = "", trapBn = "", trapEn = "";
  let correct: Bilingual;
  let wrong: [Bilingual, Bilingual, Bilingual];

  if (mode === 0) {
    // pH of strong base NaOH 10^-n M
    const pOH = 1 + (k % 4);
    const pH = 14 - pOH;
    qBn = `২৫°C তাপমাত্রায় 10⁻${bn(pOH)} M NaOH দ্রবণের pH কত?`;
    qEn = `What is the pH of a 10⁻${pOH} M NaOH solution at 25°C?`;
    correct = { bn: bn(pH), en: String(pH) };
    wrong = [{ bn: bn(pOH), en: String(pOH) }, { bn: bn(pH - 1), en: String(pH - 1) }, { bn: "৭", en: "7" }];
    expBn = `pOH = ${bn(pOH)}; তাই pH = ১৪ − pOH = ১৪ − ${bn(pOH)} = ${bn(pH)}।`;
    expEn = `pOH = ${pOH}; therefore pH = 14 − ${pOH} = ${pH}.`;
    trapBn = "ক্ষারের সরাসরি −log মানটি pOH, pH নয়।";
    trapEn = "−log[OH⁻] gives pOH; subtract from 14 for pH.";
  } else if (mode === 1) {
    // Dilution C1V1 = C2V2
    const c1 = 2 + (k % 4);
    const v1 = 50 + (k % 4) * 50;
    const c2 = 1;
    const v2 = (c1 * v1) / c2;
    qBn = `${bn(c1)} M ঘনমাত্রার ${bn(v1)} mL দ্রবণকে লঘু করে ${bn(c2)} M করতে মোট আয়তন কত mL হতে হবে?`;
    qEn = `A ${v1} mL solution of ${c1} M is diluted to ${c2} M. What is the final total volume?`;
    correct = b(v2, "mL", "mL");
    wrong = [b(v2 - v1, "mL", "mL"), b(v2 + v1, "mL", "mL"), b(v1 * 2, "mL", "mL")];
    expBn = `V₁S₁ = V₂S₂ ⇒ V₂ = (${bn(v1)} × ${bn(c1)}) ÷ ${bn(c2)} = ${bn(v2)} mL।`;
    expEn = `M₁V₁ = M₂V₂ ⇒ V₂ = (${c1} × ${v1}) ÷ ${c2} = ${v2} mL.`;
    trapBn = "‘মোট আয়তন’ চাইলে V₂ এবং ‘যোগকৃত পানি’ চাইলে V₂ − V₁।";
    trapEn = "Total volume is V₂; water added is V₂ − V₁.";
  } else if (mode === 2) {
    // Hybridization sp/sp2/sp3
    const items = [
      { mol: "CH₄", hyb: "sp³", w1: "sp²", w2: "sp", w3: "sp³d" },
      { mol: "C₂H₄", hyb: "sp²", w1: "sp³", w2: "sp", w3: "dsp²" },
      { mol: "C₂H₂", hyb: "sp", w1: "sp²", w2: "sp³", w3: "sp³d" },
      { mol: "BF₃", hyb: "sp²", w1: "sp³", w2: "sp", w3: "sp³d²" },
    ];
    const pick = items[k % items.length];
    qBn = `${pick.mol} অণুতে কেন্দ্রীয় কার্বন/পরমাণুর সংকরায়ন (Hybridization) কোনটি?`;
    qEn = `What is the hybridization of the central atom in ${pick.mol}?`;
    correct = { bn: pick.hyb, en: pick.hyb };
    wrong = [{ bn: pick.w1, en: pick.w1 }, { bn: pick.w2, en: pick.w2 }, { bn: pick.w3, en: pick.w3 }];
    expBn = `সিগমা বন্ধন ও নিঃসঙ্গ ইলেকট্রন জোড়ার সমষ্টি অনুযায়ী ${pick.mol}-এর সংকরায়ন ${pick.hyb}।`;
    expEn = `By steric number, ${pick.mol} adopts ${pick.hyb} hybridization.`;
    trapBn = "পাই (π) বন্ধন সংকরায়নে অংশ নেয় না।";
    trapEn = "Only sigma bonds and lone pairs count toward steric number.";
  } else if (mode === 3) {
    // Mass of H2SO4 (M=98)
    const moles = [0.5, 1, 1.5, 2, 2.5][k % 5];
    const mass = moles * 98;
    qBn = `${bn(moles)} মোল সালফিউরিক এসিডের (H₂SO₄) ভর কত গ্রাম? (H=১, S=৩২, O=১৬)`;
    qEn = `What is the mass of ${moles} mol of H₂SO₄? (H=1, S=32, O=16)`;
    correct = b(mass, "g", "g");
    wrong = [b(moles * 64, "g", "g"), b(moles * 82, "g", "g"), b(mass + 16, "g", "g")];
    expBn = `H₂SO₄ এর আণবিক ভর = ২ + ৩২ + ৬৪ = ৯৮ g/mol; ভর = ${bn(moles)} × ৯৮ = ${bn(mass)} g।`;
    expEn = `Molar mass of H₂SO₄ = 98 g/mol; mass = ${moles} × 98 = ${mass} g.`;
    trapBn = "অক্সিজেন ৪টি (৪×১৬ = ৬৪) হিসাব করতে ভুলবেন না।";
    trapEn = "Remember there are 4 oxygen atoms (64 g/mol).";
  } else {
    // Ideal gas law ratio / Boyle's law P1V1 = P2V2
    const p1 = 1 + (k % 4);
    const v1 = 4 + (k % 6) * 2;
    const p2 = p1 * 2;
    const v2 = v1 / 2;
    qBn = `স্থির তাপমাত্রায় ${bn(p1)} atm চাপে গ্যাসের আয়তন ${bn(v1)} L হলে চাপ দ্বিগুণ (${bn(p2)} atm) করলে আয়তন কত হবে?`;
    qEn = `At constant temperature, a gas occupies ${v1} L at ${p1} atm. What is its volume at ${p2} atm?`;
    correct = b(v2, "L", "L");
    wrong = [b(v1 * 2, "L", "L"), b(v1, "L", "L"), b(v2 + 2, "L", "L")];
    expBn = `বয়েলের সূত্র: P₁V₁ = P₂V₂ ⇒ চাপ দ্বিগুণ হলে আয়তন অর্ধেক = ${bn(v2)} L।`;
    expEn = `Boyle's law: doubling pressure halves volume to ${v2} L.`;
    trapBn = "তাপমাত্রা স্থির থাকলে চাপ ও আয়তন ব্যস্তানুপাতিক।";
    trapEn = "Pressure and volume are inversely proportional at constant T.";
  }

  return {
    id, subjectId, chapterId,
    questionTextBn: qBn, questionTextEn: qEn,
    ...rotateOptions(correct, wrong, year + idx + offset),
    explanationBn: expBn, explanationEn: expEn,
    examTrapBn: trapBn, examTrapEn: trapEn,
    sourceYear: `${uni} ${year}`, examYear: year, difficulty: Difficulty.HARD,
  };
}

function makeEngMath(uni: string, offset: number, subjectId: string, chapterId: string, year: number, idx: number): QuestionRow {
  const k = (year - 2020) * 17 + idx + offset * 4;
  const mode = (idx + offset) % 5;
  const id = `${uni.toLowerCase()}-${year}-mat-${String(idx + 1).padStart(2, "0")}`;
  let qBn = "", qEn = "", expBn = "", expEn = "", trapBn = "", trapEn = "";
  let correct: Bilingual;
  let wrong: [Bilingual, Bilingual, Bilingual];

  if (mode === 0) {
    // Definite integral ∫_0^b (a x) dx = a b^2 / 2
    const a = 2 * (1 + (k % 4));
    const upper = 2 + (k % 5);
    const val = (a * upper * upper) / 2;
    qBn = `∫₀^${bn(upper)} ${bn(a)}x dx এর মান কত?`;
    qEn = `Evaluate the definite integral ∫₀^${upper} ${a}x dx:`;
    correct = { bn: bn(val), en: String(val) };
    wrong = [{ bn: bn(a * upper * upper), en: String(a * upper * upper) }, { bn: bn(a * upper), en: String(a * upper) }, { bn: bn(val + upper), en: String(val + upper) }];
    expBn = `[${bn(a / 2)}x²]₀^${bn(upper)} = ${bn(a / 2)} × ${bn(upper * upper)} = ${bn(val)}।`;
    expEn = `[${a / 2}x²] from 0 to ${upper} = ${val}.`;
    trapBn = "x এর সমাকলন x²/2 — ২ দিয়ে ভাগ করতে ভুলবেন না।";
    trapEn = "Remember the factor of 1/2 from ∫x dx = x²/2.";
  } else if (mode === 1) {
    // 2x2 Determinant |a b; c d| = ad - bc
    const a = 2 + (k % 6);
    const bVal = 1 + (k % 5);
    const c = 1 + (k % 4);
    const d = 3 + (k % 6);
    const det = a * d - bVal * c;
    qBn = `নির্ণায়ক | ${bn(a)}  ${bn(bVal)} ; ${bn(c)}  ${bn(d)} | এর মান কত?`;
    qEn = `What is the determinant of the 2×2 matrix [[${a}, ${bVal}], [${c}, ${d}]]?`;
    correct = { bn: bn(det), en: String(det) };
    wrong = [{ bn: bn(a * d + bVal * c), en: String(a * d + bVal * c) }, { bn: bn(-det), en: String(-det) }, { bn: bn(det + 2), en: String(det + 2) }];
    expBn = `det = ad − bc = (${bn(a)}×${bn(d)}) − (${bn(bVal)}×${bn(c)}) = ${bn(det)}।`;
    expEn = `det = ad − bc = ${a * d} − ${bVal * c} = ${det}.`;
    trapBn = "মুখ্য কর্ণ থেকে গৌণ কর্ণ বিয়োগ করতে হয়, যোগ নয়।";
    trapEn = "Subtract bc from ad; never add.";
  } else if (mode === 2) {
    // Vector dot product
    const x1 = 1 + (k % 4), y1 = 2 + (k % 3);
    const x2 = 2 + (k % 5), y2 = 1 + (k % 4);
    const dot = x1 * x2 + y1 * y2;
    qBn = `A = (${bn(x1)}î + ${bn(y1)}ĵ) এবং B = (${bn(x2)}î + ${bn(y2)}ĵ) হলে A · B এর মান কত?`;
    qEn = `Given A = ${x1}î + ${y1}ĵ and B = ${x2}î + ${y2}ĵ, find A · B:`;
    correct = { bn: bn(dot), en: String(dot) };
    wrong = [{ bn: bn(x1 * x2 - y1 * y2), en: String(x1 * x2 - y1 * y2) }, { bn: bn(x1 * y2 + y1 * x2), en: String(x1 * y2 + y1 * x2) }, { bn: bn(dot + 3), en: String(dot + 3) }];
    expBn = `ডট গুণফল একটি স্কেলার: (${bn(x1)}×${bn(x2)}) + (${bn(y1)}×${bn(y2)}) = ${bn(dot)}।`;
    expEn = `A·B = (${x1}×${x2}) + (${y1}×${y2}) = ${dot}.`;
    trapBn = "î·î = ১ এবং î·ĵ = ০।";
    trapEn = "Match same unit vectors only.";
  } else if (mode === 3) {
    // Circle radius from x^2 + y^2 = r^2
    const r = 3 + (k % 8);
    const r2 = r * r;
    qBn = `x² + y² = ${bn(r2)} বৃত্তটির ব্যাসার্ধ কত?`;
    qEn = `What is the radius of the circle x² + y² = ${r2}?`;
    correct = { bn: bn(r), en: String(r) };
    wrong = [{ bn: bn(r2), en: String(r2) }, { bn: bn(r * 2), en: String(r * 2) }, { bn: bn(r + 1), en: String(r + 1) }];
    expBn = `x² + y² = r² সমীকরণে r = √${bn(r2)} = ${bn(r)}।`;
    expEn = `r = √${r2} = ${r}.`;
    trapBn = "ব্যাস চাইলে ২r, কিন্তু ব্যাসার্ধ চাইলে শুধু r।";
    trapEn = "Don't forget to take the square root of r².";
  } else {
    // Permutation nP2
    const n = 4 + (k % 6);
    const ans = n * (n - 1);
    qBn = `${bn(n)}টি ভিন্ন বর্ণ থেকে ২টি নিয়ে কত উপায়ে সাজানো (Permutation) যাবে? (ⁿP₂)`;
    qEn = `How many 2-letter permutations can be formed from ${n} distinct letters? (${n}P₂)`;
    correct = { bn: bn(ans), en: String(ans) };
    wrong = [{ bn: bn(ans / 2), en: String(ans / 2) }, { bn: bn(n * n), en: String(n * n) }, { bn: bn(ans + n), en: String(ans + n) }];
    expBn = `ⁿP₂ = n(n−1) = ${bn(n)}×${bn(n - 1)} = ${bn(ans)}।`;
    expEn = `${n}P₂ = ${n} × ${n - 1} = ${ans}.`;
    trapBn = "সাজানোর প্রশ্নে ক্রম গুরুত্বপূর্ণ, তাই ⁿP₂।";
    trapEn = "Order matters in permutations; use nP2, not nC2.";
  }

  return {
    id, subjectId, chapterId,
    questionTextBn: qBn, questionTextEn: qEn,
    ...rotateOptions(correct, wrong, year + idx + offset),
    explanationBn: expBn, explanationEn: expEn,
    examTrapBn: trapBn, examTrapEn: trapEn,
    sourceYear: `${uni} ${year}`, examYear: year, difficulty: Difficulty.HARD,
  };
}

const ENG_ENGLISH_POOL: {
  qBn: string;
  qEn: string;
  correct: Bilingual;
  wrong: [Bilingual, Bilingual, Bilingual];
  expBn: string;
  expEn: string;
  trapBn: string;
  trapEn: string;
}[] = [
  {
    qBn: "সঠিক verb বসান: The committee ___ divided in their opinions.",
    qEn: "Choose the correct verb: The committee ___ divided in their opinions.",
    correct: { bn: "were", en: "were" },
    wrong: [{ bn: "was", en: "was" }, { bn: "is", en: "is" }, { bn: "has", en: "has" }],
    expBn: "সমষ্টিবাচক noun ভিন্ন মত বোঝালে plural verb (were) গ্রহণ করে।",
    expEn: "When members act individually, collective nouns take plural verbs.",
    trapBn: "একই সিদ্ধান্ত হলে was, ভিন্ন মত হলে were।",
    trapEn: "Watch 'divided in their opinions' as the plural cue.",
  },
  {
    qBn: "সঠিক preposition বসান: The bridge is ___ construction.",
    qEn: "Fill in the blank: The bridge is ___ construction.",
    correct: { bn: "under", en: "under" },
    wrong: [{ bn: "in", en: "in" }, { bn: "on", en: "on" }, { bn: "at", en: "at" }],
    expBn: "চলমান প্রক্রিয়া বোঝাতে ‘under construction’ ব্যবহৃত হয়।",
    expEn: "'Under construction' is the fixed idiomatic phrase.",
    trapBn: "‘in construction’ প্রমিত ইংরেজিতে ভুল।",
    trapEn: "Always use 'under' before construction/repair/review.",
  },
];

async function main() {
  const t0 = performance.now();
  let totalInserted = 0;

  for (const uni of ENG_UNIS) {
    const unit = await prisma.unit.upsert({
      where: { slug: uni.slug },
      update: {
        universityGroup: uni.code,
        stream: Stream.SCIENCE,
        nameBn: uni.nameBn,
        nameEn: uni.nameEn,
      },
      create: {
        slug: uni.slug,
        universityGroup: uni.code,
        stream: Stream.SCIENCE,
        nameBn: uni.nameBn,
        nameEn: uni.nameEn,
      },
      select: { id: true },
    });

    const subjectDefs = [
      { key: "phy", bn: "পদার্থবিজ্ঞান", en: "Physics", chBn: "প্রকৌশল বলবিদ্যা ও তড়িৎ", chEn: "Mechanics & Electromagnetism", count: 35 },
      { key: "che", bn: "রসায়ন", en: "Chemistry", chBn: "ভৌত ও জৈব রসায়ন", chEn: "Physical & Bonding Chemistry", count: 30 },
      { key: "mat", bn: "উচ্চতর গণিত", en: "Higher Math", chBn: "ক্যালকুলাস, ম্যাট্রিক্স ও ভেক্টর", chEn: "Calculus, Matrices & Vectors", count: uni.mathCount },
      ...(uni.englishCount > 0
        ? [{ key: "eng", bn: "ইংরেজি", en: "English", chBn: "গ্রামার ও প্রয়োগ", chEn: "Engineering English", count: uni.englishCount }]
        : []),
    ];

    const refs = new Map<string, { subjectId: string; chapterId: string }>();
    for (let i = 0; i < subjectDefs.length; i++) {
      const s = subjectDefs[i];
      const subjectId = `seed-sub-${uni.code.toLowerCase()}-${s.key}`;
      const chapterId = `seed-chap-${uni.code.toLowerCase()}-${s.key}`;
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
      for (const s of subjectDefs) {
        const r = refs.get(s.key)!;
        for (let i = 0; i < s.count; i++) {
          if (s.key === "phy") questions.push(makeEngPhysics(uni.code, uni.offset, r.subjectId, r.chapterId, year, i));
          else if (s.key === "che") questions.push(makeEngChemistry(uni.code, uni.offset, r.subjectId, r.chapterId, year, i));
          else if (s.key === "mat") questions.push(makeEngMath(uni.code, uni.offset, r.subjectId, r.chapterId, year, i));
          else {
            const tpl = ENG_ENGLISH_POOL[(i + year) % ENG_ENGLISH_POOL.length];
            questions.push({
              id: `${uni.code.toLowerCase()}-${year}-eng-${String(i + 1).padStart(2, "0")}`,
              subjectId: r.subjectId,
              chapterId: r.chapterId,
              questionTextBn: tpl.qBn,
              questionTextEn: tpl.qEn,
              ...rotateOptions(tpl.correct, tpl.wrong, year + i + uni.offset),
              explanationBn: tpl.expBn,
              explanationEn: tpl.expEn,
              examTrapBn: tpl.trapBn,
              examTrapEn: tpl.trapEn,
              sourceYear: `${uni.code} ${year}`,
              examYear: year,
              difficulty: Difficulty.MEDIUM,
            });
          }
        }
      }
    }

    const res = await prisma.question.createMany({ data: questions, skipDuplicates: true });
    totalInserted += res.count;

    // 2025 full model test
    const examId = `seed-exam-${uni.code.toLowerCase()}-2025`;
    const ids2025 = questions.filter((q) => q.examYear === 2025).slice(0, 100).map((q) => q.id);
    await prisma.exam.upsert({
      where: { id: examId },
      update: { totalQuestions: ids2025.length, durationMinutes: 60, isFree: uni.isFree, status: ExamStatus.PUBLISHED },
      create: {
        id: examId,
        unitId: unit.id,
        titleBn: `${uni.code} ইঞ্জিনিয়ারিং — পূর্ণাঙ্গ মডেল টেস্ট ২০২৫ (১০০ MCQ)`,
        titleEn: `${uni.code} Engineering — Full Model Test 2025 (100 MCQs)`,
        totalQuestions: ids2025.length,
        durationMinutes: 60,
        negativeMark: 0.25,
        passMark: 40,
        isFree: uni.isFree,
        status: ExamStatus.PUBLISHED,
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

    console.log(`ENGINEERING ${uni.code}: +${res.count} inserted (${uni.isFree ? "FREE" : "PRO"} mock ready)`);
  }

  console.log(`\nDONE in ${((performance.now() - t0) / 1000).toFixed(2)}s — total newly inserted Engineering MCQs: ${totalInserted}`);
  await prisma.$disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await prisma.$disconnect();
  process.exit(1);
});
