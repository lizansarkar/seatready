"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BookOpenCheck,
  BookX,
  CheckCircle2,
  Clock,
  Flag,
  Lightbulb,
  RotateCcw,
  Sparkles,
  XCircle,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import {
  formatBengaliNumber,
  pickLocalized,
  type OptionKey,
  type StudentStream,
} from "@/types/seatready";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface SampleQuestion {
  position: number;
  stream: StudentStream;
  unitTag: string;
  subjectBn: string;
  subjectEn: string;
  chapterBn: string;
  chapterEn: string;
  questionBn: string;
  questionEn: string;
  options: Record<OptionKey, { bn: string; en: string }>;
  correctOption: OptionKey;
  explanationBn: string;
  explanationEn: string;
  examTrapBn: string;
  examTrapEn: string;
  aiShortcutBn: string;
  aiShortcutEn: string;
  aiBreakdownBn: string;
  aiBreakdownEn: string;
}

const OPTION_KEYS: OptionKey[] = ["A", "B", "C", "D"];

const OPTION_LABELS_BN: Record<OptionKey, string> = {
  A: "ক",
  B: "খ",
  C: "গ",
  D: "ঘ",
};

const SAMPLE_QUESTIONS: SampleQuestion[] = [
  {
    position: 1,
    stream: "SCIENCE",
    unitTag: "DU A · GST A",
    subjectBn: "পদার্থবিজ্ঞান",
    subjectEn: "Physics",
    chapterBn: "কাজ, শক্তি ও ক্ষমতা",
    chapterEn: "Work, Energy & Power",
    questionBn: "কোনো গতিশীল বস্তুর বেগ দ্বিগুণ করা হলে তার গতিশক্তি কত গুণ হবে?",
    questionEn:
      "If the velocity of a moving object is doubled, how many times larger does its kinetic energy become?",
    options: {
      A: { bn: "২ গুণ", en: "2 times" },
      B: { bn: "৪ গুণ", en: "4 times" },
      C: { bn: "৮ গুণ", en: "8 times" },
      D: { bn: "অর্ধেক", en: "Half" },
    },
    correctOption: "B",
    explanationBn:
      "গতিশক্তির সূত্র Eₖ = ½mv²। ভর m স্থির থাকলে বেগ v দ্বিগুণ (2v) হলে নতুন গতিশক্তি হবে ½m(2v)² = 4 × (½mv²), অর্থাৎ ৪ গুণ।",
    explanationEn:
      "Kinetic energy is Eₖ = ½mv². With constant mass m, doubling velocity (2v) yields ½m(2v)² = 4 × (½mv²), so it becomes 4 times larger.",
    examTrapBn:
      "অনেকেই ভরবেগ (p = mv) এর সাথে গতিশক্তি গুলিয়ে '২ গুণ' দাগিয়ে ফেলেন—এতে −০.২৫ নেগেটিভ মার্ক কাটা যায়।",
    examTrapEn:
      "Students often confuse momentum (p = mv, doubles) with kinetic energy (Eₖ ∝ v², quadruples) and lose −0.25 marks.",
    aiShortcutBn: "Eₖ ∝ v² নিয়ম: বেগ n গুণ হলে গতিশক্তি সরাসরি n² গুণ হয়।",
    aiShortcutEn: "Eₖ ∝ v² rule: scaling velocity by n directly scales kinetic energy by n².",
    aiBreakdownBn:
      "বেগ ২ গুণ → ২² = ৪ গুণ। একইভাবে বেগ ৩ গুণ হলে গতিশক্তি ৯ গুণ হবে। পরীক্ষার হলে পুরো সূত্র লেখার দরকার নেই।",
    aiBreakdownEn:
      "Velocity × 2 → 2² = 4×. By the same shortcut, velocity × 3 gives 9× kinetic energy—no need to expand the formula on paper.",
  },
  {
    position: 2,
    stream: "COMMERCE",
    unitTag: "GST C · DU C",
    subjectBn: "হিসাববিজ্ঞান",
    subjectEn: "Accounting",
    chapterBn: "জাবেদা ও হিসাব সমীকরণ",
    chapterEn: "Journal & Accounting Equation",
    questionBn: "বাকিতে পণ্য ক্রয় করা হলে নিচের কোন হিসাবটি ক্রেডিট (Credit) করতে হয়?",
    questionEn:
      "When goods are purchased on credit, which account should be credited?",
    options: {
      A: { bn: "ক্রয় হিসাব", en: "Purchases Account" },
      B: { bn: "নগদান হিসাব", en: "Cash Account" },
      C: { bn: "প্রদেয় হিসাব / পাওনাদার", en: "Accounts Payable / Creditors" },
      D: { bn: "বিক্রয় হিসাব", en: "Sales Account" },
    },
    correctOption: "C",
    explanationBn:
      "বাকিতে পণ্য ক্রয়ে ব্যয় (ক্রয়) বৃদ্ধি পায় তাই ক্রয় হিসাব ডেবিট, এবং দায় (প্রদেয় হিসাব/পাওনাদার) বৃদ্ধি পায় তাই প্রদেয় হিসাব ক্রেডিট হয়।",
    explanationEn:
      "A credit purchase increases expense (Purchases Dr) and increases a liability (Accounts Payable / Creditors Cr).",
    examTrapBn:
      "দ্রুত পড়তে গিয়ে 'বাকিতে' শব্দটি বাদ পড়লে অনেকেই 'নগদান হিসাব' নির্বাচন করেন—যা কেবল নগদ ক্রয়ের ক্ষেত্রে প্রযোজ্য।",
    examTrapEn:
      "Skimming past the phrase 'on credit' leads many candidates to pick Cash Account, which applies only to cash purchases.",
    aiShortcutBn: "বাকিতে ক্রয় = দায় বৃদ্ধি (↑L) → প্রদেয় হিসাব সবসময় ক্রেডিট।",
    aiShortcutEn: "Credit purchase = Liability up (↑L) → Accounts Payable is always credited.",
    aiBreakdownBn:
      "হিসাব সমীকরণ A = L + E মনে রাখুন: বাকিতে ক্রয় করলে নগদ কমে না, বরং L (দায়) বাড়ে। আধুনিক নিয়মে দায় বৃদ্ধি মানেই ক্রেডিট।",
    aiBreakdownEn:
      "Check A = L + E: no cash leaves the business, while L (liability) rises. Increasing a liability is always a Credit entry.",
  },
  {
    position: 3,
    stream: "ARTS",
    unitTag: "DU B · GST B",
    subjectBn: "সাধারণ জ্ঞান",
    subjectEn: "General Knowledge",
    chapterBn: "বাংলাদেশের সংবিধান",
    chapterEn: "Constitution of Bangladesh",
    questionBn:
      "বাংলাদেশের সংবিধানের কোন অনুচ্ছেদে 'আইনের দৃষ্টিতে সমতা'র নিশ্চয়তা দেওয়া হয়েছে?",
    questionEn:
      "Which article of the Constitution of Bangladesh guarantees 'equality before the law'?",
    options: {
      A: { bn: "অনুচ্ছেদ ২৬", en: "Article 26" },
      B: { bn: "অনুচ্ছেদ ২৭", en: "Article 27" },
      C: { bn: "অনুচ্ছেদ ২৮", en: "Article 28" },
      D: { bn: "অনুচ্ছেদ ৩১", en: "Article 31" },
    },
    correctOption: "B",
    explanationBn:
      "সংবিধানের ২৭ নং অনুচ্ছেদে বলা হয়েছে, সকল নাগরিক আইনের দৃষ্টিতে সমান এবং আইনের সমান আশ্রয় লাভের অধিকারী।",
    explanationEn:
      "Article 27 states that all citizens are equal before law and are entitled to equal protection of law.",
    examTrapBn:
      "অনুচ্ছেদ ২৬ (মৌলিক অধিকারের সাথে অসামঞ্জস্য আইন বাতিল) ও অনুচ্ছেদ ৩১ (আইনের আশ্রয় লাভের অধিকার)-এর সাথে প্রায়ই ২৭ গুলিয়ে যায়।",
    examTrapEn:
      "Article 27 is frequently mixed up with Article 26 (void inconsistent laws) and Article 31 (right to protection of law).",
    aiShortcutBn: "ক্রম সূত্র: ২৬ (বাতিল) · ২৭ (সমতা) · ২৮ (বৈষম্য নিষিদ্ধ) · ৩১ (আশ্রয়)।",
    aiShortcutEn: "Sequence cue: 26 (Void) · 27 (Equality) · 28 (No Discrimination) · 31 (Protection).",
    aiBreakdownBn:
      "মৌলিক অধিকারের শুরু ২৬ থেকে। ২৭-এ 'সমান' অধিকার, আর ঠিক পরের অনুচ্ছেদ ২৮-এ ধর্ম/লিঙ্গ/জন্মস্থান ভেদে বৈষম্য নিষিদ্ধ।",
    aiBreakdownEn:
      "Fundamental rights open at 26. Article 27 secures equality first; Article 28 follows immediately by barring discrimination.",
  },
];

// Decorative mini-OMR slots 4..12 so students see a realistic exam sheet rhythm
const PREVIEW_DECORATIVE_BUBBLES: { num: number; state: "answered" | "flagged" | "idle" }[] = [
  { num: 4, state: "answered" },
  { num: 5, state: "answered" },
  { num: 6, state: "flagged" },
  { num: 7, state: "idle" },
  { num: 8, state: "answered" },
  { num: 9, state: "idle" },
  { num: 10, state: "idle" },
  { num: 11, state: "flagged" },
  { num: 12, state: "idle" },
];

const INITIAL_TIMER_SECONDS = 59 * 60 + 42;
const NEGATIVE_MARK = 0.25;

export function InteractiveExamPreview() {
  const { lang, t } = useLanguage();
  const [activeIndex, setActiveIndex] = useState(0);
  const [answers, setAnswers] = useState<Partial<Record<number, OptionKey>>>({});
  const [flagged, setFlagged] = useState<Partial<Record<number, boolean>>>({});
  const [showAiPanel, setShowAiPanel] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(INITIAL_TIMER_SECONDS);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? INITIAL_TIMER_SECONDS : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const currentQuestion = SAMPLE_QUESTIONS[activeIndex];
  const selectedOption = answers[currentQuestion.position] ?? null;
  const isCurrentFlagged = Boolean(flagged[currentQuestion.position]);
  const isCorrectSelection =
    selectedOption !== null && selectedOption === currentQuestion.correctOption;

  const stats = useMemo(() => {
    let correct = 0;
    let wrong = 0;
    let flaggedCount = 0;
    for (const q of SAMPLE_QUESTIONS) {
      const picked = answers[q.position];
      if (picked === q.correctOption) correct += 1;
      else if (picked) wrong += 1;
      if (flagged[q.position]) flaggedCount += 1;
    }
    const negativeLoss = wrong * NEGATIVE_MARK;
    const score = correct - negativeLoss;
    return { correct, wrong, flaggedCount, negativeLoss, score };
  }, [answers, flagged]);

  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    const raw = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    return formatBengaliNumber(raw, lang);
  };

  const formatSignedScore = (val: number) => {
    const absStr = formatBengaliNumber(Math.abs(val).toFixed(2), lang);
    if (val > 0) return `+${absStr}`;
    if (val < 0) return `−${absStr}`;
    return absStr;
  };

  const handleSelectOption = (option: OptionKey) => {
    setAnswers((prev) => ({ ...prev, [currentQuestion.position]: option }));
  };

  const handleToggleFlag = () => {
    setFlagged((prev) => ({
      ...prev,
      [currentQuestion.position]: !prev[currentQuestion.position],
    }));
  };

  const handleReset = () => {
    setAnswers({});
    setFlagged({});
    setShowAiPanel(false);
    setSecondsLeft(INITIAL_TIMER_SECONDS);
  };

  const handleTabChange = (index: number) => {
    setActiveIndex(index);
    setShowAiPanel(false);
  };

  const streamLabel = (stream: StudentStream) => {
    if (stream === "SCIENCE") return t("streams.science");
    if (stream === "COMMERCE") return t("streams.commerce");
    return t("streams.arts");
  };

  return (
    <div className="exam-card overflow-hidden">
      {/* Top Exam-Paper Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5e7eb] bg-[#f8faf8] px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-full bg-[#16301c] px-2.5 py-0.5 text-[11px] font-semibold text-white">
            {t("preview.liveLabel")}
          </span>
          <span className="font-latin text-xs font-semibold text-[#16301c]">
            {currentQuestion.unitTag}
          </span>
          <span className="hidden text-xs text-[#4b5563] sm:inline">
            · {pickLocalized(lang, currentQuestion.subjectBn, currentQuestion.subjectEn)}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 rounded-md border border-[#e5e7eb] bg-white px-2.5 py-1">
            <Clock className="h-3.5 w-3.5 text-[#16301c]" />
            <span className="sr-only">{t("preview.timerLabel")}</span>
            <span className="tabular-timer text-xs font-semibold text-[#0f1410]">
              {formatTimer(secondsLeft)}
            </span>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleReset}
            className="h-8 gap-1.5 px-2.5 text-xs text-[#4b5563] hover:text-[#16301c]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t("preview.reset")}</span>
          </Button>
        </div>
      </div>

      {/* Stream Question Switcher Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5e7eb] bg-white px-4 py-2.5 sm:px-6">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Sample stream questions">
          {SAMPLE_QUESTIONS.map((q, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={q.position}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleTabChange(idx)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-semibold transition-colors duration-150 focus-ring",
                  active
                    ? "bg-[#16301c] text-white"
                    : "bg-[#eef5f0] text-[#16301c] hover:bg-[#dfece3]"
                )}
              >
                {streamLabel(q.stream)}
              </button>
            );
          })}
        </div>

        {/* Live Negative Marking Score Strip */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="text-[#4b5563]">
            {t("preview.negativeTracker")}:{" "}
            <strong className="tabular-timer font-semibold text-[#dc2626]">
              −{formatBengaliNumber(NEGATIVE_MARK.toFixed(2), lang)}
            </strong>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e5e7eb] bg-[#f8faf8] px-2.5 py-0.5 font-semibold text-[#0f1410]">
            <span>{t("preview.currentScore")}:</span>
            <span
              className={cn(
                "tabular-timer",
                stats.score > 0
                  ? "text-[#15803d]"
                  : stats.score < 0
                    ? "text-[#dc2626]"
                    : "text-[#0f1410]"
              )}
            >
              {formatSignedScore(stats.score)}
            </span>
          </span>
        </div>
      </div>

      {/* Main Split Body */}
      <div className="grid divide-y divide-[#e5e7eb] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
        {/* Left: Question Sheet */}
        <div className="space-y-5 p-4 sm:p-6 lg:col-span-7">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#4b5563]">
                <span className="font-semibold text-[#16301c]">
                  {t("examRoom.questionLabel")}{" "}
                  {formatBengaliNumber(currentQuestion.position, lang)}
                </span>
                <span>·</span>
                <span>
                  {pickLocalized(lang, currentQuestion.chapterBn, currentQuestion.chapterEn)}
                </span>
              </div>
              <h3 className="text-base font-semibold text-[#0f1410] sm:text-[17px]">
                {pickLocalized(lang, currentQuestion.questionBn, currentQuestion.questionEn)}
              </h3>
            </div>

            <button
              type="button"
              onClick={handleToggleFlag}
              aria-pressed={isCurrentFlagged}
              title={isCurrentFlagged ? t("preview.unflagQuestion") : t("preview.flagQuestion")}
              className={cn(
                "inline-flex shrink-0 items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors focus-ring",
                isCurrentFlagged
                  ? "border-[#d97706] bg-[#fffbeb] text-[#b45309]"
                  : "border-[#e5e7eb] bg-white text-[#4b5563] hover:border-[#d97706] hover:text-[#b45309]"
              )}
            >
              <Flag className={cn("h-3.5 w-3.5", isCurrentFlagged && "fill-current")} />
              <span className="hidden sm:inline">{t("preview.flagged")}</span>
            </button>
          </div>

          {/* Clickable Options */}
          <div className="space-y-2.5" role="radiogroup" aria-label="Sample MCQ options">
            {OPTION_KEYS.map((key) => {
              const isSelected = selectedOption === key;
              const isCorrect = key === currentQuestion.correctOption;
              const showFeedback = selectedOption !== null;
              const label = lang === "BN" ? OPTION_LABELS_BN[key] : key;

              let rowClasses =
                "border-[#e5e7eb] bg-white text-[#0f1410] hover:border-[#16301c] hover:bg-[#f8faf8]";
              let bubbleClasses = "omr-bubble";

              if (showFeedback) {
                if (isCorrect) {
                  rowClasses = "border-[#15803d] bg-[#f0fdf4] text-[#0f1410]";
                  bubbleClasses = "omr-bubble omr-bubble-correct";
                } else if (isSelected && !isCorrect) {
                  rowClasses = "border-[#dc2626] bg-[#fef2f2] text-[#0f1410]";
                  bubbleClasses = "omr-bubble omr-bubble-wrong";
                } else {
                  rowClasses = "border-[#e5e7eb] bg-white text-[#4b5563]";
                }
              } else if (isSelected) {
                rowClasses = "border-[#16301c] bg-[#eef5f0] text-[#0f1410]";
                bubbleClasses = "omr-bubble omr-bubble-filled";
              }

              return (
                <button
                  key={key}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => handleSelectOption(key)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-lg border px-3.5 py-3 text-left text-sm transition-colors duration-150 focus-ring",
                    rowClasses
                  )}
                >
                  <span className={cn(bubbleClasses, "h-7 w-7 shrink-0 text-xs font-bold")}>
                    {label}
                  </span>
                  <span className="flex-1 font-medium">
                    {pickLocalized(
                      lang,
                      currentQuestion.options[key].bn,
                      currentQuestion.options[key].en
                    )}
                  </span>
                  {showFeedback && isCorrect && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803d]" />
                  )}
                  {showFeedback && isSelected && !isCorrect && (
                    <XCircle className="h-4 w-4 shrink-0 text-[#dc2626]" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Feedback / Explanation / Exam Trap */}
          {selectedOption === null ? (
            <p className="rounded-lg border border-dashed border-[#d1d5db] bg-[#f8faf8] px-3.5 py-2.5 text-xs text-[#4b5563]">
              {t("preview.selectPrompt")}
            </p>
          ) : (
            <div className="space-y-3">
              {/* Instant Score Verdict */}
              <div
                className={cn(
                  "flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-semibold sm:text-sm",
                  isCorrectSelection
                    ? "border-[#bbf7d0] bg-[#f0fdf4] text-[#15803d]"
                    : "border-[#fecaca] bg-[#fef2f2] text-[#dc2626]"
                )}
              >
                {isCorrectSelection ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <XCircle className="h-4 w-4 shrink-0" />
                )}
                <span>
                  {isCorrectSelection
                    ? t("preview.correctFeedback")
                    : t("preview.wrongFeedback")}
                </span>
              </div>

              {/* Explanation */}
              <div className="rounded-lg border border-[#e5e7eb] bg-[#f8faf8] p-3.5 text-xs leading-relaxed text-[#0f1410] sm:text-sm">
                <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-[#16301c]">
                  <BookOpenCheck className="h-3.5 w-3.5" />
                  {t("preview.explanationTitle")}
                </p>
                <p className="text-[#0f1410]">
                  {pickLocalized(lang, currentQuestion.explanationBn, currentQuestion.explanationEn)}
                </p>
              </div>

              {/* Exam Trap */}
              <div className="rounded-lg border border-[#fde68a] bg-[#fffbeb] p-3.5 text-xs leading-relaxed text-[#78350f] sm:text-sm">
                <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-[#b45309]">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {t("preview.examTrapTitle")}
                </p>
                <p>
                  {pickLocalized(lang, currentQuestion.examTrapBn, currentQuestion.examTrapEn)}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Right: Mini OMR Strip, Mistake Logbook & AI Coach Preview */}
        <div className="flex flex-col gap-4 bg-[#f8faf8] p-4 sm:p-6 lg:col-span-5">
          {/* Mini OMR Card */}
          <div className="rounded-lg border border-[#e5e7eb] bg-white p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#0f1410]">
                {t("preview.miniOmrTitle")}
              </p>
              <div className="flex items-center gap-2 text-[11px] font-medium">
                <span className="text-[#15803d]">
                  {t("preview.correct")}:{" "}
                  <strong className="tabular-timer">{formatBengaliNumber(stats.correct, lang)}</strong>
                </span>
                <span className="text-[#dc2626]">
                  {t("preview.wrong")}:{" "}
                  <strong className="tabular-timer">{formatBengaliNumber(stats.wrong, lang)}</strong>
                </span>
              </div>
            </div>

            <div className="grid grid-cols-6 gap-2">
              {SAMPLE_QUESTIONS.map((q, idx) => {
                const picked = answers[q.position];
                const isFlag = Boolean(flagged[q.position]);
                const isActive = idx === activeIndex;

                let stateClass = "omr-bubble";
                if (isFlag) stateClass = "omr-bubble omr-bubble-flagged";
                else if (picked === q.correctOption) stateClass = "omr-bubble omr-bubble-correct";
                else if (picked) stateClass = "omr-bubble omr-bubble-wrong";
                else if (isActive) stateClass = "omr-bubble omr-bubble-active";

                return (
                  <button
                    key={q.position}
                    type="button"
                    onClick={() => handleTabChange(idx)}
                    aria-label={`${t("examRoom.questionLabel")} ${q.position}`}
                    className={cn(
                      stateClass,
                      "h-8 w-8 justify-self-center text-xs font-semibold",
                      isActive && "ring-2 ring-[#16301c] ring-offset-2"
                    )}
                  >
                    {formatBengaliNumber(q.position, lang)}
                  </button>
                );
              })}

              {PREVIEW_DECORATIVE_BUBBLES.map((slot) => (
                <span
                  key={slot.num}
                  aria-hidden="true"
                  className={cn(
                    "omr-bubble h-8 w-8 cursor-default justify-self-center text-xs font-medium opacity-70",
                    slot.state === "answered" && "omr-bubble-filled",
                    slot.state === "flagged" && "omr-bubble-flagged"
                  )}
                >
                  {formatBengaliNumber(slot.num, lang)}
                </span>
              ))}
            </div>

            {/* Compact OMR Legend */}
            <div className="mt-3.5 flex flex-wrap gap-x-3 gap-y-1.5 border-t border-[#e5e7eb] pt-3 text-[11px] text-[#4b5563]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#15803d]" />
                {t("omr.correct")}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#dc2626]" />
                {t("omr.wrong")}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#d97706]" />
                {t("omr.flagged")}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#16301c]" />
                {t("omr.answered")}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full border border-[#d1d5db] bg-white" />
                {t("omr.unanswered")}
              </span>
            </div>
          </div>

          {/* Mistake Logbook Highlight */}
          <div
            className={cn(
              "rounded-lg border p-4 transition-colors duration-150",
              stats.wrong > 0
                ? "border-[#fecaca] bg-[#fef2f2]"
                : "border-[#e5e7eb] bg-white"
            )}
          >
            <div className="flex items-start gap-2.5">
              <span
                className={cn(
                  "mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md",
                  stats.wrong > 0
                    ? "bg-[#dc2626] text-white"
                    : "bg-[#eef5f0] text-[#16301c]"
                )}
              >
                <BookX className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#0f1410]">
                    {t("preview.mistakeCardTitle")}
                  </p>
                  {stats.wrong > 0 && (
                    <span className="tabular-timer rounded-full bg-[#dc2626] px-2 py-0.5 text-[10px] font-semibold text-white">
                      −{formatBengaliNumber(stats.negativeLoss.toFixed(2), lang)}
                    </span>
                  )}
                </div>
                <p className="text-xs leading-relaxed text-[#4b5563]">
                  {stats.wrong > 0
                    ? t("preview.mistakeCardLogged")
                    : t("preview.mistakeCardClean")}
                </p>
              </div>
            </div>
          </div>

          {/* AI Study Coach Sample Preview */}
          <div className="rounded-lg border border-[#e5e7eb] bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#16301c] text-white">
                  <Sparkles className="h-3.5 w-3.5" />
                </span>
                <div>
                  <p className="text-xs font-semibold leading-tight text-[#0f1410]">
                    {t("preview.aiCoachTitle")}
                  </p>
                  <span className="text-[10px] font-medium text-[#16301c]">
                    {t("preview.aiCoachBadge")}
                  </span>
                </div>
              </div>

              <Button
                type="button"
                size="sm"
                variant={showAiPanel ? "secondary" : "outline"}
                onClick={() => setShowAiPanel((prev) => !prev)}
                className="h-8 border-[#e5e7eb] px-2.5 text-xs"
              >
                {showAiPanel ? t("preview.aiCoachHide") : t("preview.aiCoachPrompt")}
              </Button>
            </div>

            {showAiPanel && (
              <div className="mt-3 space-y-2.5 border-t border-[#e5e7eb] pt-3 text-xs leading-relaxed">
                <div className="rounded-md bg-[#eef5f0] p-2.5 text-[#16301c]">
                  <p className="mb-0.5 flex items-center gap-1 font-semibold">
                    <Lightbulb className="h-3.5 w-3.5" />
                    {t("preview.aiCoachShortcut")}
                  </p>
                  <p>
                    {pickLocalized(lang, currentQuestion.aiShortcutBn, currentQuestion.aiShortcutEn)}
                  </p>
                </div>
                <p className="text-[#0f1410]">
                  {pickLocalized(lang, currentQuestion.aiBreakdownBn, currentQuestion.aiBreakdownEn)}
                </p>
                <p className="text-[11px] text-[#4b5563]">{t("preview.aiCoachNote")}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
