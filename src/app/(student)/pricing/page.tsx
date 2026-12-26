"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  AlertCircle,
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
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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

type PaymentMethod = "sslcommerz" | "manual";

const FEATURES_BN = [
  "সকল প্রিমিয়াম ১০০-MCQ টাইমড মক টেস্ট",
  "সার্ভার-সিঙ্কড টাইমার, বিরতি ও অটো-সেভ",
  "অধ্যায়ভিত্তিক দুর্বলতা ও নেগেটিভ মার্ক বিশ্লেষণ",
  "ভুলের খাতা (Mistake Logbook) ও Exam Trap গাইড",
  "AI ব্যাখ্যা — বাংলা ও ইংরেজিতে শর্টকাটসহ",
  "রিয়েল-টাইম মেধা তালিকা ও র‍্যাংকিং",
];

const FEATURES_EN = [
  "All premium 100-MCQ timed admission mock exams",
  "Server-synced timer, real Pause/Resume & auto-save",
  "Chapter-wise weakness & negative-mark diagnostics",
  "Mistake Logbook with Exam Trap callouts",
  "AI explanations in Bangla & English with shortcuts",
  "Real-time leaderboard & merit rank tracking",
];

function PricingContent() {
  const { lang } = useLanguage();
  const { status: sessionStatus } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();

  const paymentOutcome = searchParams.get("payment");
  const tranId = searchParams.get("tranId");
  const fromSource = searchParams.get("from");

  const [data, setData] = useState<PlansPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [method, setMethod] = useState<PaymentMethod>("sslcommerz");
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
        lang === "BN"
          ? "প্ল্যান তথ্য লোড করা যায়নি।"
          : "Could not load pricing plans."
      );
    } finally {
      setLoading(false);
    }
  }, [lang]);

  useEffect(() => {
    void loadPlans();
  }, [loadPlans]);

  const handleRefreshStatus = async () => {
    setCheckingStatus(true);
    try {
      await loadPlans();
      toast.success(
        lang === "BN" ? "স্ট্যাটাস আপডেট করা হয়েছে।" : "Payment status refreshed."
      );
    } finally {
      setCheckingStatus(false);
    }
  };

  const handleCheckout = async (plan: PlanDto) => {
    setGatewayNotice(null);

    if (sessionStatus !== "authenticated") {
      router.push("/login?callbackUrl=/pricing");
      return;
    }

    if (method === "manual") {
      toast.info(
        lang === "BN"
          ? "bKash/Nagad ম্যানুয়াল QR পেমেন্ট পরবর্তী ধাপে (Part 3) যুক্ত হবে।"
          : "bKash / Nagad manual QR checkout will be added in Part 3."
      );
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
          const msg =
            lang === "BN"
              ? "SSLCommerz স্যান্ডবক্স কী এখনো কনফিগার করা হয়নি। .env ফাইলে SSLCOMMERZ_STORE_ID ও SSLCOMMERZ_STORE_PASSWD যোগ করুন।"
              : "SSLCommerz sandbox credentials are not set yet. Add SSLCOMMERZ_STORE_ID and SSLCOMMERZ_STORE_PASSWD in .env.";
          setGatewayNotice(msg);
          toast.info(msg);
          return;
        }
        toast.error(
          body.error ||
            (lang === "BN"
              ? "পেমেন্ট শুরু করা যায়নি।"
              : "Failed to start payment session.")
        );
        return;
      }

      window.location.href = body.gatewayUrl;
    } catch {
      toast.error(
        lang === "BN"
          ? "সার্ভারের সাথে সংযোগ ব্যর্থ হয়েছে।"
          : "Network error while initiating payment."
      );
    } finally {
      setBusyPlanId(null);
    }
  };

  const formatExpiry = (iso: string) =>
    new Date(iso).toLocaleDateString(lang === "BN" ? "bn-BD" : "en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });

  const features = lang === "BN" ? FEATURES_BN : FEATURES_EN;

  return (
    <div className="min-h-screen flex flex-col bg-[#f8faf8]">
      <Navbar />
      <main className="flex-1">
        <section className="exam-paper-grid border-b border-border py-12 md:py-16">
          <div className="container max-w-5xl text-center space-y-4">
            <Badge
              variant="secondary"
              className="border border-[#16301c]/20 bg-[#eef5f0] text-[#16301c] font-semibold px-3 py-1"
            >
              <Sparkles className="mr-1.5 h-3.5 w-3.5" />
              {lang === "BN"
                ? "ভর্তি প্রস্তুতির জন্য সাশ্রয়ী সাবস্ক্রিপশন"
                : "Simple, student-friendly admission passes"}
            </Badge>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-[#0f1410]">
              {lang === "BN"
                ? "আপনার লক্ষ্য অনুযায়ী প্ল্যান বেছে নিন"
                : "Choose the pass built for your admission season"}
            </h1>
            <p className="mx-auto max-w-2xl text-sm md:text-base text-[#4b5563]">
              {lang === "BN"
                ? "মাত্র ৳৯৯ থেকে সকল প্রিমিয়াম মক টেস্ট এবং প্রতিটি প্রশ্নের AI ব্যাখ্যা আনলক করুন।"
                : "Unlock all premium mock tests and AI explanations starting at just ৳99."}
            </p>
            {data?.sandbox && (
              <p className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/60 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800">
                <ShieldCheck className="h-3.5 w-3.5" />
                {lang === "BN"
                  ? "SSLCommerz স্যান্ডবক্স মোড — সার্ভার IPN দ্বারা যাচাইকৃত"
                  : "SSLCommerz Sandbox mode — verified strictly via server IPN"}
              </p>
            )}
          </div>
        </section>

        <section className="container max-w-5xl py-10 space-y-6">
          {/* Prompt banner when redirected from paid AI Explain gate */}
          {fromSource === "ai-explain" && !data?.activeSubscription && (
            <div className="flex items-start gap-3 rounded-xl border border-[#16301c]/20 bg-[#eef5f0] p-4 text-[#0f1410]">
              <Sparkles className="h-5 w-5 text-[#16301c] shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-semibold text-sm">
                  {lang === "BN"
                    ? "AI ব্যাখ্যা আনলক করতে মাত্র ৳৯৯/মাসের প্রো পাস নিন"
                    : "Upgrade to unlock AI explanations starting at ৳99/month"}
                </p>
                <p className="text-xs text-[#4b5563]">
                  {lang === "BN"
                    ? "পাস নিলেই সকল প্রিমিয়াম মক টেস্ট এবং প্রতিটি প্রশ্নের AI ব্যাখ্যা চালু হয়ে যাবে।"
                    : "An active pass unlocks premium mocks plus AI explanations, shortcuts, and exam-trap alerts."}
                </p>
              </div>
            </div>
          )}

          {/* Pending confirmation banner (from browser success redirect — IPN verifies & unlocks!) */}
          {paymentOutcome === "pending" && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-[#16301c]/25 bg-[#eef5f0] p-4 text-[#0f1410]">
              <div className="flex items-start gap-3">
                <Clock className="h-5 w-5 text-[#16301c] shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <p className="font-semibold text-sm">
                    {lang === "BN"
                      ? "পেমেন্ট গ্রহণ করা হয়েছে — সার্ভার যাচাইয়ের অপেক্ষায়"
                      : "Payment received — confirming with server (IPN)"}
                  </p>
                  <p className="text-xs text-[#4b5563]">
                    {lang === "BN"
                      ? "নিরাপত্তার জন্য সার্ভার-টু-সার্ভার IPN যাচাই সম্পন্ন হলেই আপনার সাবস্ক্রিপশন চালু হবে।"
                      : "For security, your subscription unlocks only after server-to-server IPN verification."}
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
                <RefreshCw
                  className={cn("mr-1.5 h-3.5 w-3.5", checkingStatus && "animate-spin")}
                />
                {lang === "BN" ? "স্ট্যাটাস দেখুন" : "Check Status"}
              </Button>
            </div>
          )}

          {paymentOutcome === "success" && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-[#16301c]/25 bg-[#eef5f0] p-4 text-[#0f1410]">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-[#16301c] shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <p className="font-semibold text-sm">
                    {lang === "BN"
                      ? "পেমেন্ট সফলভাবে যাচাই হয়েছে!"
                      : "Payment verified successfully!"}
                  </p>
                  <p className="text-xs text-[#4b5563]">
                    {lang === "BN"
                      ? "আপনার প্রিমিয়াম সাবস্ক্রিপশন এখন সক্রিয়।"
                      : "Your premium subscription is now active."}
                    {tranId ? ` (${tranId})` : ""}
                  </p>
                </div>
              </div>
              <Button asChild size="sm" className="bg-[#16301c] text-white hover:bg-[#1f4227]">
                <Link href="/exams">
                  {lang === "BN" ? "পরীক্ষায় যান" : "Go to Exams"}
                </Link>
              </Button>
            </div>
          )}

          {paymentOutcome === "failed" && (
            <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-900">
              <XCircle className="h-5 w-5 text-[#dc2626] shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-semibold text-sm">
                  {lang === "BN"
                    ? "পেমেন্ট সম্পন্ন হয়নি"
                    : "Payment could not be completed"}
                </p>
                <p className="text-xs text-red-800">
                  {lang === "BN"
                    ? "অনুগ্রহ করে আবার চেষ্টা করুন। টাকা কেটে নিলে IPN স্বয়ংক্রিয়ভাবে যাচাই করবে।"
                    : "Please try again. If you were charged, our IPN webhook will verify it."}
                  {tranId ? ` (${tranId})` : ""}
                </p>
              </div>
            </div>
          )}

          {paymentOutcome === "cancelled" && (
            <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
              <AlertCircle className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-semibold text-sm">
                  {lang === "BN"
                    ? "পেমেন্ট বাতিল করা হয়েছে"
                    : "Payment was cancelled"}
                </p>
                <p className="text-xs text-amber-800">
                  {lang === "BN"
                    ? "কোনো টাকা কাটা হয়নি। যেকোনো সময় আবার চেষ্টা করতে পারেন।"
                    : "No charge was made. You can choose a plan anytime."}
                </p>
              </div>
            </div>
          )}

          {gatewayNotice && (
            <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
              <AlertCircle className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
              <p className="text-sm">{gatewayNotice}</p>
            </div>
          )}

          {/* Active subscription banner */}
          {data?.activeSubscription && (
            <Card className="border-[#16301c]/25 bg-[#eef5f0]/70">
              <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge className="bg-[#16301c] text-white">
                      {lang === "BN" ? "সক্রিয় পাস" : "Active Pass"}
                    </Badge>
                    <span className="font-semibold text-[#0f1410]">
                      {pickLocalized(
                        lang,
                        data.activeSubscription.planNameBn,
                        data.activeSubscription.planNameEn
                      )}
                    </span>
                  </div>
                  <p className="text-xs text-[#4b5563]">
                    {lang === "BN"
                      ? `মেয়াদ শেষ: ${formatExpiry(data.activeSubscription.expiresAt)}`
                      : `Valid until: ${formatExpiry(data.activeSubscription.expiresAt)}`}
                  </p>
                </div>
                <Button asChild variant="outline" size="sm">
                  <Link href="/exams">
                    {lang === "BN" ? "পরীক্ষায় যান" : "Browse Exams"}
                  </Link>
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Payment Method Selector */}
          <div className="rounded-2xl border border-[#e5e7eb] bg-white p-5 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-wide text-[#4b5563] mb-3">
              {lang === "BN"
                ? "পেমেন্ট পদ্ধতি নির্বাচন করুন"
                : "Choose payment method"}
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setMethod("sslcommerz")}
                aria-pressed={method === "sslcommerz"}
                className={cn(
                  "flex items-start gap-3 rounded-xl border p-4 text-left transition-colors",
                  method === "sslcommerz"
                    ? "border-[#16301c] bg-[#eef5f0] ring-2 ring-[#16301c]/15"
                    : "border-gray-200 bg-white hover:border-[#16301c]/40"
                )}
              >
                <CreditCard className="h-5 w-5 text-[#16301c] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-[#0f1410]">
                    {lang === "BN"
                      ? "অনলাইন পেমেন্ট (SSLCommerz)"
                      : "Pay online (SSLCommerz)"}
                  </p>
                  <p className="text-xs text-[#4b5563] mt-0.5">
                    {lang === "BN"
                      ? "কার্ড, মোবাইল ব্যাংকিং — IPN যাচাই হলে সাথে সাথে চালু"
                      : "Cards & mobile banking — unlocks automatically on IPN"}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setMethod("manual")}
                aria-pressed={method === "manual"}
                className={cn(
                  "flex items-start gap-3 rounded-xl border p-4 text-left transition-colors",
                  method === "manual"
                    ? "border-[#16301c] bg-[#eef5f0] ring-2 ring-[#16301c]/15"
                    : "border-gray-200 bg-white hover:border-[#16301c]/40"
                )}
              >
                <Smartphone className="h-5 w-5 text-[#16301c] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-[#0f1410] flex items-center gap-2">
                    {lang === "BN"
                      ? "bKash বা Nagad (ম্যানুয়াল QR)"
                      : "Pay by bKash or Nagad (manual)"}
                    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-[#4b5563]">
                      {lang === "BN" ? "Part 3" : "Part 3"}
                    </span>
                  </p>
                  <p className="text-xs text-[#4b5563] mt-0.5">
                    {lang === "BN"
                      ? "পরবর্তী ধাপে QR কোড ও TrxID জমা দেওয়ার সুবিধা যুক্ত হবে"
                      : "QR code & TrxID submission unlocks in the next step"}
                  </p>
                </div>
              </button>
            </div>
          </div>

          {/* Plan Cards */}
          {loading ? (
            <div className="grid gap-6 md:grid-cols-2">
              <Skeleton className="h-[420px] rounded-xl" />
              <Skeleton className="h-[420px] rounded-xl" />
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
              {(data?.plans ?? []).map((plan) => {
                const isSeason =
                  plan.slug === "admission-season-pass" ||
                  plan.durationDays >= 90;
                const isBusy = busyPlanId === plan.id;

                return (
                  <Card
                    key={plan.id}
                    className={
                      isSeason
                        ? "relative flex flex-col border-2 border-[#16301c] shadow-sm bg-white"
                        : "relative flex flex-col border border-[#e5e7eb] bg-white"
                    }
                  >
                    {isSeason && (
                      <div className="absolute -top-3 left-6">
                        <Badge className="bg-[#16301c] text-white px-3 py-0.5 text-xs font-semibold">
                          {lang === "BN" ? "সেরা সাশ্রয়" : "Best Value"}
                        </Badge>
                      </div>
                    )}
                    <CardHeader className="pb-4">
                      <CardTitle className="text-xl font-bold text-[#0f1410]">
                        {pickLocalized(lang, plan.nameBn, plan.nameEn)}
                      </CardTitle>
                      <CardDescription className="text-sm text-[#4b5563]">
                        {pickLocalized(
                          lang,
                          plan.descriptionBn,
                          plan.descriptionEn
                        )}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex-1 space-y-6">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-4xl font-bold tabular-nums text-[#0f1410]">
                          ৳{formatBengaliNumber(plan.priceBdt, lang)}
                        </span>
                        <span className="text-sm text-[#4b5563]">
                          / {formatBengaliNumber(plan.durationDays, lang)}{" "}
                          {lang === "BN" ? "দিন" : "days"}
                        </span>
                      </div>

                      <ul className="space-y-2.5 text-sm text-[#0f1410]">
                        {features.map((feat) => (
                          <li key={feat} className="flex items-start gap-2.5">
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16301c] mt-0.5" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                    <CardFooter className="pt-2">
                      <Button
                        className={cn(
                          "w-full",
                          isSeason
                            ? "bg-[#16301c] text-white hover:bg-[#1f4227]"
                            : "border-[#16301c]/30 text-[#16301c] hover:bg-[#eef5f0]"
                        )}
                        size="lg"
                        variant={isSeason ? "default" : "outline"}
                        disabled={Boolean(busyPlanId)}
                        onClick={() => void handleCheckout(plan)}
                      >
                        {isBusy ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            {lang === "BN"
                              ? "গেটওয়ে চালু হচ্ছে..."
                              : "Connecting gateway..."}
                          </>
                        ) : sessionStatus !== "authenticated" ? (
                          lang === "BN" ? (
                            "সাবস্ক্রাইব করতে লগইন করুন"
                          ) : (
                            "Log in to Subscribe"
                          )
                        ) : method === "manual" ? (
                          <>
                            <Smartphone className="mr-2 h-4 w-4" />
                            {lang === "BN"
                              ? "bKash / Nagad (Part 3)"
                              : "bKash / Nagad (Coming Next)"}
                          </>
                        ) : (
                          <>
                            <CreditCard className="mr-2 h-4 w-4" />
                            {lang === "BN"
                              ? "SSLCommerz দিয়ে পেমেন্ট করুন"
                              : "Pay with SSLCommerz"}
                          </>
                        )}
                      </Button>
                    </CardFooter>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Trust strip */}
          <div className="rounded-xl border border-[#e5e7eb] bg-white p-6 grid gap-4 md:grid-cols-3 text-sm">
            <div className="flex items-start gap-3">
              <ShieldCheck className="h-5 w-5 text-[#16301c] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#0f1410]">
                  {lang === "BN"
                    ? "সার্ভার-ভেরিফাইড নিরাপত্তা"
                    : "Server-verified IPN only"}
                </p>
                <p className="text-xs text-[#4b5563] mt-0.5">
                  {lang === "BN"
                    ? "ব্রাউজার রিডাইরেক্টে কখনোই আনলক হয় না — শুধু IPN val_id যাচাই হলেই চালু হয়।"
                    : "Browser redirects never unlock access; only server-validated IPN does."}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <CreditCard className="h-5 w-5 text-[#16301c] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#0f1410]">
                  {lang === "BN"
                    ? "ডাটাবেস থেকে নির্ধারিত মূল্য"
                    : "Database-locked pricing"}
                </p>
                <p className="text-xs text-[#4b5563] mt-0.5">
                  {lang === "BN"
                    ? "প্রতিটি পেমেন্টের টাকার পরিমাণ সরাসরি সার্ভার ডাটাবেস থেকে নেওয়া হয়।"
                    : "Amounts always come strictly from the Plan table on the server."}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-[#16301c] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#0f1410]">
                  {lang === "BN" ? "নিরাপদ রিনিউয়াল" : "Fair renewal stacking"}
                </p>
                <p className="text-xs text-[#4b5563] mt-0.5">
                  {lang === "BN"
                    ? "আগের পাস চালু থাকতেই রিনিউ করলে মেয়াদ আগের তারিখের পর থেকে যুক্ত হবে।"
                    : "Renewing early extends from your current expiry date."}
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
        <div className="min-h-screen bg-[#f8faf8] flex items-center justify-center p-6">
          <Loader2 className="h-6 w-6 animate-spin text-[#16301c]" />
        </div>
      }
    >
      <PricingContent />
    </Suspense>
  );
}
