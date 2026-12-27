"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  formatBengaliNumber,
  pickLocalized,
  type PaymentInitResponse,
  type PlanDto,
  type SubscriptionDto,
} from "@/types/seatready";

interface PlansPayload {
  plans: PlanDto[];
  activeSubscription: SubscriptionDto | null;
  gatewayConfigured: boolean;
  sandbox: boolean;
}

type PaymentMethod = "manual" | "sslcommerz";

const FREE_FEATURES_BN = [
  "পাবলিক ও প্রকৌশল ফ্রি মক টেস্ট",
  "সার্ভার-সিঙ্কড টাইমার, বিরতি ও OMR শিট",
  "বাংলা ও ইংরেজি প্রশ্ন মোড",
  "লাইভ মেধা তালিকা ও র‍্যাংকিং",
  "দৈনিক সীমিত AI হেল্পার (৮টি মেসেজ)",
];

const FREE_FEATURES_EN = [
  "Free public & engineering mock exams",
  "Server-synced timer, Pause/Resume & OMR",
  "Bangla & English question toggle",
  "Live merit leaderboard access",
  "Limited daily AI Helper (8 messages/day)",
];

const PRO_FEATURES_BN = [
  "সকল প্রিমিয়াম ১০০-MCQ টাইমড মক টেস্ট",
  "পাবলিক ও প্রকৌশল ১১টি বিশ্ববিদ্যালয়ের প্রশ্নব্যাংক",
  "অধ্যায়ভিত্তিক দুর্বলতা ও নেগেটিভ মার্ক বিশ্লেষণ",
  "ভুলের খাতা (Mistake Logbook) ও Exam Trap গাইড",
  "AI স্টাডি কোচ (দৈনিক ৩০টি ব্যাখ্যা + ৫০টি চ্যাট)",
  "Nagad / SSLCommerz নিরাপদ পেমেন্ট",
];

const PRO_FEATURES_EN = [
  "All premium 100-MCQ timed mock exams",
  "All 11 public & engineering question banks",
  "Chapter-wise weakness & negative-mark analytics",
  "Mistake Logbook with Exam Trap alerts",
  "AI Study Coach (30 explanations + 50 chats/day)",
  "Secure Nagad & SSLCommerz checkout",
];

function PricingContent() {
  const { lang } = useLanguage();
  const isBn = lang === "BN";
  const { status: sessionStatus } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();

  const paymentOutcome = searchParams.get("payment");
  const tranId = searchParams.get("tranId");
  const fromSource = searchParams.get("from");

  const [data, setData] = useState<PlansPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [method, setMethod] = useState<PaymentMethod>("manual");
  const [busyPlanId, setBusyPlanId] = useState<string | null>(null);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [gatewayNotice, setGatewayNotice] = useState<string | null>(null);

  const loadPlans = useCallback(async () => {
    try {
      const res = await fetch("/api/plans", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load plans");
      const json = (await res.json()) as PlansPayload;
      setData(json);
    } catch {
      toast.error(
        isBn ? "প্ল্যান তথ্য লোড করা যায়নি।" : "Could not load pricing plans."
      );
    } finally {
      setLoading(false);
    }
  }, [isBn]);

  useEffect(() => {
    void loadPlans();
  }, [loadPlans]);

  const handleRefreshStatus = async () => {
    setCheckingStatus(true);
    try {
      await loadPlans();
      toast.success(
        isBn ? "স্ট্যাটাস আপডেট করা হয়েছে।" : "Payment status refreshed."
      );
    } finally {
      setCheckingStatus(false);
    }
  };

  // Single active ৳99 Monthly Pro Pass
  const proPlan: PlanDto | null =
    data?.plans.find((p) => p.priceBdt === 99) ?? data?.plans[0] ?? null;

  const handleCheckout = async (plan: PlanDto) => {
    setGatewayNotice(null);

    if (sessionStatus !== "authenticated") {
      router.push("/login?callbackUrl=/pricing");
      return;
    }

    if (method === "manual") {
      router.push(`/pricing/manual?planId=${encodeURIComponent(plan.id)}`);
      return;
    }

    setBusyPlanId(plan.id);
    try {
      const res = await fetch("/api/payments/sslcommerz/init", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId: plan.id }),
      });

      const body = (await res.json()) as PaymentInitResponse & {
        error?: string;
        code?: string;
      };

      if (!res.ok) {
        if (body.code === "PAYMENT_NOT_CONFIGURED") {
          const msg = isBn
            ? "অনলাইন SSLCommerz গেটওয়ে এখনো কনফিগার করা হয়নি। আপাতত Nagad (ম্যানুয়াল) অপশনটি ব্যবহার করুন।"
            : "SSLCommerz sandbox credentials are not configured yet. Please use Nagad (manual) checkout.";
          setGatewayNotice(msg);
          toast.info(msg);
          return;
        }
        toast.error(
          body.error ||
            (isBn
              ? "পেমেন্ট শুরু করা যায়নি।"
              : "Failed to start payment session.")
        );
        return;
      }

      window.location.href = body.gatewayUrl;
    } catch {
      toast.error(
        isBn
          ? "সার্ভারের সাথে সংযোগ ব্যর্থ হয়েছে।"
          : "Network error while initiating payment."
      );
    } finally {
      setBusyPlanId(null);
    }
  };

  const formatExpiry = (iso: string) =>
    new Date(iso).toLocaleDateString(isBn ? "bn-BD" : "en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });

  const freeFeatures = isBn ? FREE_FEATURES_BN : FREE_FEATURES_EN;
  const proFeatures = isBn ? PRO_FEATURES_BN : PRO_FEATURES_EN;

  return (
    <div className="flex min-h-screen flex-col bg-[#fafbfa]">
      <Navbar />
      <main className="flex-1">
        <section className="mx-auto max-w-[960px] px-4 pb-16 pt-12 sm:px-6 sm:pt-16">
          {/* Header */}
          <div className="text-center">
            <Badge
              variant="secondary"
              className="border border-[#16301c]/15 bg-[#eef5f0] px-3.5 py-1 text-xs font-semibold text-[#16301c]"
            >
              <Sparkles className="mr-1.5 h-3.5 w-3.5" />
              {isBn ? "সহজ ও স্বচ্ছ প্যাকেজ" : "Simple, transparent pricing"}
            </Badge>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#0f1410] sm:text-4xl">
              {isBn
                ? "আপনার প্রস্তুতি প্ল্যান বেছে নিন"
                : "Choose your preparation plan"}
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-sm text-[#4b5563] sm:text-base">
              {isBn
                ? "বিনামূল্যে শুরু করুন অথবা মাত্র ৳৯৯ দিয়ে সকল প্রিমিয়াম মক ও AI ব্যাখ্যা আনলক করুন।"
                : "Practice free forever, or unlock full mocks and AI tutoring for just ৳99."}
            </p>
          </div>

          {/* Alerts / Status banners */}
          <div className="mt-8 space-y-4">
            {fromSource === "ai-explain" && !data?.activeSubscription && (
              <div className="flex items-start gap-3 rounded-2xl border border-[#16301c]/20 bg-[#eef5f0] p-4 text-[#0f1410]">
                <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-[#16301c]" />
                <div>
                  <p className="text-sm font-semibold">
                    {isBn
                      ? "AI ব্যাখ্যা আনলক করতে মাত্র ৳৯৯/মাসের প্রো পাস নিন"
                      : "Upgrade to the ৳99/month Pro Pass to unlock AI explanations"}
                  </p>
                  <p className="mt-0.5 text-xs text-[#4b5563]">
                    {isBn
                      ? "পাস চালু হলেই সকল প্রিমিয়াম মক ও প্রতিটি প্রশ্নের AI ব্যাখ্যা পাবেন।"
                      : "Active passes unlock all premium exams, shortcuts, and exam-trap alerts."}
                  </p>
                </div>
              </div>
            )}

            {paymentOutcome === "pending" && (
              <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#16301c]/20 bg-[#eef5f0] p-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#16301c]" />
                  <div>
                    <p className="text-sm font-semibold text-[#0f1410]">
                      {isBn
                        ? "পেমেন্ট গ্রহণ করা হয়েছে — সার্ভার যাচাইয়ের অপেক্ষায়"
                        : "Payment received — confirming via server IPN"}
                    </p>
                    <p className="text-xs text-[#4b5563]">
                      {isBn
                        ? "নিরাপত্তার জন্য IPN যাচাই হলেই সাবস্ক্রিপশন চালু হবে।"
                        : "Access unlocks strictly after server-to-server IPN validation."}
                      {tranId ? ` (${tranId})` : ""}
                    </p>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={checkingStatus}
                  onClick={() => void handleRefreshStatus()}
                >
                  <RefreshCw className={cn("mr-1.5 h-3.5 w-3.5", checkingStatus && "animate-spin")} />
                  {isBn ? "স্ট্যাটাস দেখুন" : "Check Status"}
                </Button>
              </div>
            )}

            {paymentOutcome === "success" && (
              <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#16301c]/20 bg-[#eef5f0] p-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#16301c]" />
                  <div>
                    <p className="text-sm font-semibold text-[#0f1410]">
                      {isBn ? "পেমেন্ট সফলভাবে যাচাই হয়েছে!" : "Payment verified!"}
                    </p>
                    <p className="text-xs text-[#4b5563]">
                      {isBn ? "আপনার প্রো পাস এখন সক্রিয়।" : "Your Pro Pass is now active."}
                      {tranId ? ` (${tranId})` : ""}
                    </p>
                  </div>
                </div>
                <Button asChild size="sm" className="bg-[#16301c] text-white hover:bg-[#1f4227]">
                  <Link href="/exams">{isBn ? "পরীক্ষায় যান" : "Go to Exams"}</Link>
                </Button>
              </div>
            )}

            {paymentOutcome === "failed" && (
              <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-900">
                <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#dc2626]" />
                <p className="text-sm">
                  {isBn
                    ? "পেমেন্ট সম্পন্ন হয়নি। অনুগ্রহ করে আবার চেষ্টা করুন।"
                    : "Payment could not be completed. Please try again."}
                </p>
              </div>
            )}

            {paymentOutcome === "cancelled" && (
              <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                <p className="text-sm">
                  {isBn
                    ? "পেমেন্ট বাতিল করা হয়েছে — কোনো টাকা কাটা হয়নি।"
                    : "Payment was cancelled. No charge was made."}
                </p>
              </div>
            )}

            {gatewayNotice && (
              <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                <p className="text-sm">{gatewayNotice}</p>
              </div>
            )}

            {data?.activeSubscription && (
              <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#16301c]/20 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className="bg-[#16301c] text-white">
                      {isBn ? "সক্রিয় পাস" : "Active Pass"}
                    </Badge>
                    <span className="font-bold text-[#0f1410]">
                      {pickLocalized(
                        lang,
                        data.activeSubscription.planNameBn,
                        data.activeSubscription.planNameEn
                      )}
                    </span>
                  </div>
                  <p className="text-xs text-[#4b5563]">
                    {isBn
                      ? `মেয়াদ শেষ: ${formatExpiry(data.activeSubscription.expiresAt)}`
                      : `Valid until: ${formatExpiry(data.activeSubscription.expiresAt)}`}
                  </p>
                </div>
                <Button asChild variant="outline" size="sm">
                  <Link href="/exams">{isBn ? "পরীক্ষায় যান" : "Browse Exams"}</Link>
                </Button>
              </div>
            )}
          </div>

          {/* EXACTLY TWO CARDS: ৳0 Free & ৳99 Popular */}
          {loading ? (
            <div className="mt-8 grid gap-6 md:grid-cols-2">
              <Skeleton className="h-[410px] rounded-2xl bg-white" />
              <Skeleton className="h-[410px] rounded-2xl bg-white" />
            </div>
          ) : (
            <div className="mt-8 grid gap-6 md:grid-cols-2">
              {/* ৳0 Free Practice Plan */}
              <div className="flex flex-col justify-between rounded-2xl border border-[#e5e7eb] bg-white p-7 shadow-[0_12px_34px_-12px_rgba(15,20,16,0.06)] sm:p-8">
                <div>
                  <h2 className="text-lg font-bold text-[#0f1410]">
                    {isBn ? "ফ্রি প্র্যাকটিস প্ল্যান" : "Free Practice Plan"}
                  </h2>
                  <p className="mt-1 text-xs text-[#6b7280]">
                    {isBn
                      ? "নতুন শিক্ষার্থীদের জন্য সম্পূর্ণ বিনামূল্যে।"
                      : "Everything you need to start practicing."}
                  </p>
                  <p className="mt-4 flex items-baseline gap-1.5">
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

                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="mt-8 min-h-[48px] w-full rounded-xl border-[#d1d5db] font-semibold text-[#0f1410] hover:border-[#16301c]/40 hover:bg-[#eef5f0]/70"
                >
                  <Link href="/exams">
                    {isBn ? "ফ্রি প্র্যাকটিস শুরু করুন" : "Start Free Practice"}
                  </Link>
                </Button>
              </div>

              {/* ৳99 Popular Monthly Pro Pass */}
              <div className="relative flex flex-col justify-between rounded-2xl border-2 border-[#16301c] bg-white p-7 shadow-[0_20px_50px_-14px_rgba(22,48,28,0.18)] sm:p-8">
                <span className="absolute -top-3.5 right-6 rounded-full bg-[#16301c] px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white shadow-sm">
                  {isBn ? "জনপ্রিয়" : "RECOMMENDED"}
                </span>

                <div>
                  <h2 className="text-lg font-bold text-[#0f1410]">
                    {proPlan
                      ? pickLocalized(lang, proPlan.nameBn, proPlan.nameEn)
                      : isBn
                        ? "মাসিক প্রো পাস"
                        : "Monthly Pro Pass"}
                  </h2>
                  <p className="mt-1 text-xs text-[#6b7280]">
                    {isBn
                      ? "সম্পূর্ণ ভর্তি প্রস্তুতির জন্য সব প্রিমিয়াম সুবিধা।"
                      : "Full access to mocks, analytics, and AI tutor."}
                  </p>
                  <p className="mt-4 flex items-baseline gap-1.5">
                    <span className="font-latin text-4xl font-extrabold tracking-tight text-[#16301c]">
                      ৳{formatBengaliNumber(proPlan?.priceBdt ?? 99, lang)}
                    </span>
                    <span className="text-sm font-medium text-[#6b7280]">
                      / {formatBengaliNumber(proPlan?.durationDays ?? 30, lang)}{" "}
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

                {/* Compact Payment Method Selector */}
                <div className="mt-7 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setMethod("manual")}
                    aria-pressed={method === "manual"}
                    className={cn(
                      "flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border px-2 text-xs font-semibold transition-colors",
                      method === "manual"
                        ? "border-[#16301c] bg-[#eef5f0] text-[#16301c]"
                        : "border-gray-200 bg-white text-[#4b5563] hover:border-[#16301c]/35"
                    )}
                  >
                    <Smartphone className="h-3.5 w-3.5 shrink-0" />
                    <span>{isBn ? "Nagad ম্যানুয়াল" : "Nagad Manual"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMethod("sslcommerz")}
                    aria-pressed={method === "sslcommerz"}
                    className={cn(
                      "flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border px-2 text-xs font-semibold transition-colors",
                      method === "sslcommerz"
                        ? "border-[#16301c] bg-[#eef5f0] text-[#16301c]"
                        : "border-gray-200 bg-white text-[#4b5563] hover:border-[#16301c]/35"
                    )}
                  >
                    <CreditCard className="h-3.5 w-3.5 shrink-0" />
                    <span>SSLCommerz</span>
                  </button>
                </div>

                <Button
                  size="lg"
                  disabled={!proPlan || Boolean(busyPlanId)}
                  onClick={() => proPlan && void handleCheckout(proPlan)}
                  className="mt-3 min-h-[48px] w-full rounded-xl bg-[#16301c] font-bold text-white shadow-[0_8px_20px_rgba(22,48,28,0.2)] hover:bg-[#1f4227]"
                >
                  {busyPlanId ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {isBn ? "চালু হচ্ছে..." : "Connecting..."}
                    </>
                  ) : sessionStatus !== "authenticated" ? (
                    isBn ? "৳৯৯ নিতে লগইন করুন" : "Log in for ৳99 Pro"
                  ) : method === "manual" ? (
                    <>
                      <Smartphone className="mr-2 h-4 w-4" />
                      {isBn ? "Nagad দিয়ে ৳৯৯ পেমেন্ট করুন" : "Pay ৳99 via Nagad"}
                    </>
                  ) : (
                    <>
                      <CreditCard className="mr-2 h-4 w-4" />
                      {isBn ? "SSLCommerz দিয়ে ৳৯৯ পেমেন্ট" : "Pay ৳99 Online"}
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}

          {/* Minimal trust row */}
          <div className="mt-10 grid gap-4 rounded-2xl border border-[#e5e7eb]/90 bg-white p-6 text-sm shadow-xs md:grid-cols-3">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#16301c]" />
              <div>
                <p className="font-semibold text-[#0f1410]">
                  {isBn ? "সার্ভার-ভেরিফাইড নিরাপত্তা" : "Server-verified only"}
                </p>
                <p className="mt-0.5 text-xs text-[#6b7280]">
                  {isBn
                    ? "Nagad অ্যাডমিন অ্যাপ্রুভাল ও SSLCommerz IPN যাচাই ছাড়া কখনোই আনলক হয় না।"
                    : "Verified via admin approval or server-to-server IPN only."}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <CreditCard className="mt-0.5 h-5 w-5 shrink-0 text-[#16301c]" />
              <div>
                <p className="font-semibold text-[#0f1410]">
                  {isBn ? "ডাটাবেস-লকড মূল্য" : "Database-locked price"}
                </p>
                <p className="mt-0.5 text-xs text-[#6b7280]">
                  {isBn
                    ? "৳৯৯ মূল্য সরাসরি সার্ভার থেকে নির্ধারিত — কোনো লুকানো চার্জ নেই।"
                    : "Amount comes strictly from the database Plan table."}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#16301c]" />
              <div>
                <p className="font-semibold text-[#0f1410]">
                  {isBn ? "নিরাপদ রিনিউয়াল" : "Fair renewal stacking"}
                </p>
                <p className="mt-0.5 text-xs text-[#6b7280]">
                  {isBn
                    ? "মেয়াদ থাকা অবস্থায় রিনিউ করলে নতুন ৩০ দিন আগের তারিখের পর যোগ হবে।"
                    : "Early renewals extend cleanly from your existing expiry date."}
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

export default function PricingPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#fafbfa] p-6">
          <Loader2 className="h-6 w-6 animate-spin text-[#16301c]" />
        </div>
      }
    >
      <PricingContent />
    </Suspense>
  );
}
