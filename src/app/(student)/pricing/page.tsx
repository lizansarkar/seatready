"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Loader2,
  ShieldCheck,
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

const FEATURES_BN = [
  "সকল প্রিমিয়াম ১০০-MCQ টাইমড মক টেস্ট",
  "সার্ভার-সিঙ্কড টাইমার ও অটো-সেভ (অফলাইন সাপোর্ট)",
  "অধ্যায়ভিত্তিক দুর্বলতা ও নেগেটিভ মার্ক বিশ্লেষণ",
  "ভুলের খাতা (Mistake Logbook) ও Exam Trap গাইড",
  "AI স্টাডি কোচ — বাংলা ও ইংরেজিতে ব্যাখ্যা",
  "রিয়েল-টাইম জাতীয় মেধা তালিকা ও র‍্যাংকিং",
];

const FEATURES_EN = [
  "All premium 100-MCQ timed admission mock exams",
  "Server-synced countdown timer & offline auto-save",
  "Chapter-wise weakness & negative-mark diagnostics",
  "Mistake Logbook with Exam Trap callouts",
  "AI Study Coach explanations in Bangla & English",
  "Real-time national leaderboard & rank tracking",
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
  const [busyPlanId, setBusyPlanId] = useState<string | null>(null);
  const [gatewayNotice, setGatewayNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch("/api/plans", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to load plans");
        return (await res.json()) as PlansPayload;
      })
      .then((json) => {
        if (active) setData(json);
      })
      .catch(() => {
        if (active) {
          toast.error(
            lang === "BN"
              ? "প্ল্যান তথ্য লোড করা যায়নি।"
              : "Could not load pricing plans."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [lang]);

  const handleCheckout = async (plan: PlanDto) => {
    setGatewayNotice(null);
    if (sessionStatus !== "authenticated") {
      router.push("/login?callbackUrl=/pricing");
      return;
    }

    setBusyPlanId(plan.id);
    try {
      const res = await fetch("/api/payments/init", {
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
              ? "SSLCommerz স্যান্ডবক্স কী এখনো কনফিগার করা হয়নি (.env ফাইলে SSLCOMMERZ_STORE_ID ও SSLCOMMERZ_STORE_PASSWD যোগ করুন)।"
              : "SSLCommerz sandbox keys are not configured yet. Add SSLCOMMERZ_STORE_ID and SSLCOMMERZ_STORE_PASSWD in .env.";
          setGatewayNotice(msg);
          toast.info(msg);
          return;
        }
        toast.error(
          body.error ||
            (lang === "BN"
              ? "পেমেন্ট শুরু করা যায়নি।"
              : "Failed to initiate payment.")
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

  const formatExpiry = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString(lang === "BN" ? "bn-BD" : "en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const features = lang === "BN" ? FEATURES_BN : FEATURES_EN;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <main className="flex-1">
        <section className="exam-paper-grid border-b border-border py-12 md:py-16">
          <div className="container max-w-5xl text-center space-y-4">
            <Badge
              variant="secondary"
              className="border border-primary/15 text-primary font-semibold px-3 py-1"
            >
              <Sparkles className="mr-1.5 h-3.5 w-3.5" />
              {lang === "BN"
                ? "ভর্তি প্রস্তুতির জন্য সাশ্রয়ী সাবস্ক্রিপশন"
                : "Simple, student-friendly admission passes"}
            </Badge>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground">
              {lang === "BN"
                ? "আপনার লক্ষ্য অনুযায়ী প্ল্যান বেছে নিন"
                : "Choose the pass built for your admission season"}
            </h1>
            <p className="mx-auto max-w-2xl text-sm md:text-base text-muted-foreground">
              {lang === "BN"
                ? "বিনামূল্যে ডায়াগনস্টিক মক দিয়ে শুরু করুন। সম্পূর্ণ প্রিমিয়াম মডেল টেস্ট, অধ্যায়ভিত্তিক দুর্বলতা বিশ্লেষণ ও AI কোচ আনলক করতে একটি পাস নিন।"
                : "Start free with diagnostic mocks. Upgrade anytime to unlock full premium exams, mistake diagnostics, and AI explanations."}
            </p>
            {data?.sandbox && (
              <p className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/60 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800">
                <ShieldCheck className="h-3.5 w-3.5" />
                {lang === "BN"
                  ? "SSLCommerz স্যান্ডবক্স মোড সক্রিয় — সার্ভার-ভেরিফাইড IPN"
                  : "SSLCommerz Sandbox mode — server-verified IPN"}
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
                    ? "পাস নিলেই সকল প্রিমিয়াম মক টেস্ট এবং প্রতিটি প্রশ্নের AI ব্যাখ্যা, শর্টকাট ও পরীক্ষার ফাঁদ সতর্কতা চালু হয়ে যাবে।"
                    : "Any active pass immediately unlocks premium mocks plus AI explanations, shortcuts, and exam-trap alerts."}
                </p>
              </div>
            </div>
          )}

          {/* Payment callback outcome banner */}
          {paymentOutcome === "success" && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <p className="font-semibold text-sm">
                    {lang === "BN"
                      ? "পেমেন্ট সফলভাবে যাচাই হয়েছে!"
                      : "Payment verified successfully!"}
                  </p>
                  <p className="text-xs text-emerald-800">
                    {lang === "BN"
                      ? "আপনার প্রিমিয়াম সাবস্ক্রিপশন এখন সক্রিয়।"
                      : "Your premium subscription is now active."}
                    {tranId ? ` (${tranId})` : ""}
                  </p>
                </div>
              </div>
              <Button asChild size="sm">
                <Link href="/exams">
                  {lang === "BN" ? "পরীক্ষায় যান" : "Go to Exams"}
                </Link>
              </Button>
            </div>
          )}

          {paymentOutcome === "failed" && (
            <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-900">
              <XCircle className="h-5 w-5 text-red-700 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-semibold text-sm">
                  {lang === "BN"
                    ? "পেমেন্ট যাচাই করা যায়নি"
                    : "Payment could not be completed"}
                </p>
                <p className="text-xs text-red-800">
                  {lang === "BN"
                    ? "অনুগ্রহ করে আবার চেষ্টা করুন অথবা আপনার লেনদেন আইডি যাচাই করুন।"
                    : "Please try again. If money was deducted, our server webhook will verify it automatically."}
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
                    ? "যেকোনো সময় নিচের প্ল্যান থেকে পুনরায় সাবস্ক্রাইব করতে পারেন।"
                    : "No charge was made. You can select a pass below whenever you are ready."}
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

          {/* Current active subscription card */}
          {data?.activeSubscription && (
            <Card className="border-primary/25 bg-secondary/40">
              <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge className="bg-primary text-primary-foreground">
                      {lang === "BN" ? "সক্রিয় পাস" : "Active Pass"}
                    </Badge>
                    <span className="font-semibold text-foreground">
                      {pickLocalized(
                        lang,
                        data.activeSubscription.planNameBn,
                        data.activeSubscription.planNameEn
                      )}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {lang === "BN"
                      ? `মেয়াদ শেষ: ${formatExpiry(data.activeSubscription.expiresAt)}`
                      : `Valid until: ${formatExpiry(data.activeSubscription.expiresAt)}`}
                  </p>
                </div>
                <Button asChild variant="outline" size="sm">
                  <Link href="/exams">
                    {lang === "BN"
                      ? "প্রিমিয়াম মক দিন"
                      : "Browse Premium Exams"}
                  </Link>
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Plan cards */}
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
                        ? "relative flex flex-col border-2 border-primary shadow-sm"
                        : "relative flex flex-col border border-border"
                    }
                  >
                    {isSeason && (
                      <div className="absolute -top-3 left-6">
                        <Badge className="bg-primary text-primary-foreground px-3 py-0.5 text-xs font-semibold">
                          {lang === "BN" ? "সেরা সাশ্রয়" : "Best Value"}
                        </Badge>
                      </div>
                    )}
                    <CardHeader className="pb-4">
                      <CardTitle className="text-xl font-bold text-foreground">
                        {pickLocalized(lang, plan.nameBn, plan.nameEn)}
                      </CardTitle>
                      <CardDescription className="text-sm">
                        {pickLocalized(
                          lang,
                          plan.descriptionBn,
                          plan.descriptionEn
                        )}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex-1 space-y-6">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-4xl font-bold tabular-nums text-foreground">
                          ৳{formatBengaliNumber(plan.priceBdt, lang)}
                        </span>
                        <span className="text-sm text-muted-foreground">
                          / {formatBengaliNumber(plan.durationDays, lang)}{" "}
                          {lang === "BN" ? "দিন" : "days"}
                        </span>
                      </div>

                      <ul className="space-y-2.5 text-sm text-foreground">
                        {features.map((feat) => (
                          <li key={feat} className="flex items-start gap-2.5">
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-exam-correct mt-0.5" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                    <CardFooter className="pt-2">
                      <Button
                        className="w-full"
                        size="lg"
                        variant={isSeason ? "default" : "outline"}
                        disabled={Boolean(busyPlanId)}
                        onClick={() => handleCheckout(plan)}
                      >
                        {isBusy ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            {lang === "BN"
                              ? "গেটওয়ে চালু হচ্ছে..."
                              : "Connecting gateway..."}
                          </>
                        ) : (
                          <>
                            <CreditCard className="mr-2 h-4 w-4" />
                            {sessionStatus === "authenticated"
                              ? lang === "BN"
                                ? "SSLCommerz দিয়ে পেমেন্ট করুন"
                                : "Subscribe with SSLCommerz"
                              : lang === "BN"
                                ? "সাবস্ক্রাইব করতে লগইন করুন"
                                : "Log in to Subscribe"}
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
          <div className="rounded-xl border border-border bg-card p-6 grid gap-4 md:grid-cols-3 text-sm">
            <div className="flex items-start gap-3">
              <ShieldCheck className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-foreground">
                  {lang === "BN"
                    ? "সার্ভার-ভেরিফাইড নিরাপত্তা"
                    : "Server-verified security"}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {lang === "BN"
                    ? "প্রতিটি পেমেন্ট `val_id` ও টাকার পরিমাণ সার্ভার-টু-সার্ভার যাচাই হয়।"
                    : "Every payment is validated server-to-server against SSLCommerz."}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <CreditCard className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-foreground">
                  {lang === "BN"
                    ? "বিকাশ, নগদ, রকেট ও কার্ড"
                    : "bKash, Nagad, Rocket & Cards"}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {lang === "BN"
                    ? "SSLCommerz স্যান্ডবক্সের মাধ্যমে নিরাপদ ও দ্রুত চেকআউট।"
                    : "Seamless checkout via SSLCommerz hosted payment gateway."}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-foreground">
                  {lang === "BN" ? "তাৎক্ষণিক অ্যাক্টিভেশন" : "Instant activation"}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {lang === "BN"
                    ? "পেমেন্ট নিশ্চিত হওয়ার সাথে সাথে প্রিমিয়াম মক টেস্ট খুলে যাবে।"
                    : "All premium exams unlock immediately upon verified payment."}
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
        <div className="min-h-screen bg-background flex items-center justify-center p-6">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      }
    >
      <PricingContent />
    </Suspense>
  );
}
