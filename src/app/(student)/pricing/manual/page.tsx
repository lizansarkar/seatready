"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  ImagePlus,
  Loader2,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { toast } from "sonner";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  formatBengaliNumber,
  pickLocalized,
  type PlanDto,
} from "@/types/seatready";

interface ManualConfigPayload {
  nagadNumber: string | null;
  bkashNumber: string | null;
  qrImagePath: string;
  accountTypeBn: string;
  accountTypeEn: string;
  isPlaceholderQr: boolean;
  plans: PlanDto[];
}

const MAX_FILE_BYTES = 2 * 1024 * 1024; // 2 MB

function ManualPaymentContent() {
  const { lang } = useLanguage();
  const { status: sessionStatus } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedPlanId = searchParams.get("planId") ?? "";

  const [config, setConfig] = useState<ManualConfigPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const [planId, setPlanId] = useState(requestedPlanId);
  const [gateway, setGateway] = useState<"NAGAD" | "BKASH">("NAGAD");
  const [trxId, setTrxId] = useState("");
  const [senderNumber, setSenderNumber] = useState("");
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedTranId, setSubmittedTranId] = useState<string | null>(null);

  useEffect(() => {
    if (sessionStatus === "unauthenticated") {
      router.replace(
        `/login?callbackUrl=${encodeURIComponent(
          requestedPlanId ? `/pricing/manual?planId=${requestedPlanId}` : "/pricing/manual"
        )}`
      );
    }
  }, [sessionStatus, router, requestedPlanId]);

  useEffect(() => {
    let active = true;
    fetch("/api/payments/manual/config", { cache: "no-store" })
      .then((r) => {
        if (!r.ok) throw new Error("Failed");
        return r.json() as Promise<ManualConfigPayload>;
      })
      .then((data) => {
        if (!active) return;
        setConfig(data);
        const match =
          data.plans.find((p) => p.id === requestedPlanId) ?? data.plans[0];
        if (match) setPlanId(match.id);
        if (data.nagadNumber) setGateway("NAGAD");
        else if (data.bkashNumber) setGateway("BKASH");
      })
      .catch(() => {
        if (active) setError("Could not load payment instructions.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [requestedPlanId]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const selectedPlan = config?.plans.find((p) => p.id === planId) ?? null;
  const activeNumber =
    gateway === "NAGAD" ? config?.nagadNumber : config?.bkashNumber;

  const copyNumber = async (num: string, key: string) => {
    try {
      await navigator.clipboard.writeText(num);
      setCopiedKey(key);
      toast.success(
        lang === "BN" ? "নম্বর কপি হয়েছে!" : "Number copied!"
      );
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      toast.error(num);
    }
  };

  const handleFileChange = (file: File | null) => {
    setError(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    if (!file) {
      setScreenshot(null);
      return;
    }
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setError(
        lang === "BN"
          ? "শুধু PNG, JPG বা WebP ছবি আপলোড করা যাবে।"
          : "Only PNG, JPG, or WebP images are allowed."
      );
      setScreenshot(null);
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError(
        lang === "BN"
          ? "ছবির সাইজ সর্বোচ্চ ২ MB হতে পারবে।"
          : "Screenshot must be 2 MB or smaller."
      );
      setScreenshot(null);
      return;
    }
    setScreenshot(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!planId) return;

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("planId", planId);
      formData.append("gateway", gateway);
      formData.append("trxId", trxId.trim().toUpperCase());
      formData.append("senderNumber", senderNumber.trim());
      if (screenshot) {
        formData.append("screenshot", screenshot);
      }

      const res = await fetch("/api/payments/manual/submit", {
        method: "POST",
        body: formData,
      });
      const body = (await res.json()) as {
        tranId?: string;
        error?: string;
      };

      if (!res.ok) {
        setError(body.error ?? "Submission failed. Please check your details.");
        toast.error(body.error ?? "Submission failed.");
        return;
      }

      setSubmittedTranId(body.tranId ?? "PENDING");
      toast.success(
        lang === "BN"
          ? "পেমেন্ট তথ্য জমা হয়েছে!"
          : "Payment submitted for review!"
      );
    } catch {
      setError("Network error while submitting payment details.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#fafbfa]">
      <Navbar />
      <main className="flex-1 container max-w-4xl py-8 sm:py-10 space-y-6">
        <Button asChild variant="ghost" size="sm" className="gap-1.5 text-[#4b5563]">
          <Link href="/pricing">
            <ArrowLeft className="h-4 w-4" />
            {lang === "BN" ? "প্রাইসিং পেজে ফিরুন" : "Back to Pricing"}
          </Link>
        </Button>

        {submittedTranId ? (
          <Card className="border-[#16301c]/20 bg-white text-center shadow-sm">
            <CardContent className="p-8 sm:p-10 space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#eef5f0] text-[#16301c]">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <h1 className="text-2xl font-bold text-[#0f1410]">
                {lang === "BN"
                  ? "আপনার পেমেন্ট যাচাইয়ের অধীনে আছে"
                  : "Your payment is under review"}
              </h1>
              <p className="mx-auto max-w-md text-sm text-[#4b5563]">
                {lang === "BN"
                  ? "সাধারণত কয়েক ঘণ্টার মধ্যেই অ্যাডমিন যাচাই করে আপনার সাবস্ক্রিপশন চালু করে দেবেন।"
                  : "Our team verifies manual payments and usually approves them within a few hours."}
              </p>
              <p className="inline-block rounded-full border border-[#16301c]/20 bg-[#eef5f0] px-4 py-1 font-latin text-xs font-semibold text-[#16301c]">
                Ref: {submittedTranId}
              </p>
              <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
                <Button asChild className="bg-[#16301c] text-white hover:bg-[#1f4227]">
                  <Link href="/account/payments">
                    {lang === "BN" ? "পেমেন্ট স্ট্যাটাস দেখুন" : "View Payment Status"}
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href="/dashboard">
                    {lang === "BN" ? "ড্যাশবোর্ডে ফিরুন" : "Go to Dashboard"}
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-6 w-6 animate-spin text-[#16301c]" />
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left: Payment Instructions & QR */}
            <Card className="lg:col-span-5 border-[#e5e7eb] bg-white shadow-sm">
              <CardHeader className="border-b border-gray-100 pb-4">
                <Badge className="w-fit bg-[#eef5f0] text-[#16301c] hover:bg-[#eef5f0]">
                  <Smartphone className="mr-1.5 h-3.5 w-3.5" />
                  {pickLocalized(
                    lang,
                    config?.accountTypeBn ?? "পার্সোনাল (Send Money)",
                    config?.accountTypeEn ?? "Personal (Send Money)"
                  )}
                </Badge>
                <CardTitle className="mt-2 text-lg font-bold text-[#0f1410]">
                  {lang === "BN"
                    ? "টাকা পাঠানোর নির্দেশনা"
                    : "How to send payment"}
                </CardTitle>
                <p className="text-xs text-[#4b5563]">
                  {lang === "BN"
                    ? "প্রথমে নিচের নম্বরে নির্ধারিত পরিমাণ টাকা Send Money করুন, তারপর ডানপাশের ফর্মে TrxID জমা দিন।"
                    : "Send the exact amount below, then submit your Transaction ID (TrxID) in the form."}
                </p>
              </CardHeader>

              <CardContent className="space-y-5 p-5">
                {/* Exact Amount Banner */}
                {selectedPlan && (
                  <div className="rounded-xl bg-[#16301c] p-4 text-white text-center">
                    <p className="text-xs text-white/75">
                      {pickLocalized(lang, selectedPlan.nameBn, selectedPlan.nameEn)}
                    </p>
                    <p className="mt-1 text-3xl font-extrabold tabular-nums">
                      ৳{formatBengaliNumber(selectedPlan.priceBdt, lang)}
                    </p>
                    <p className="text-[11px] text-white/75">
                      {formatBengaliNumber(selectedPlan.durationDays, lang)}{" "}
                      {lang === "BN" ? "দিনের অ্যাক্সেস" : "days access"}
                    </p>
                  </div>
                )}

                {/* Receiving Number with One-Tap Copy */}
                {activeNumber && (
                  <div className="rounded-xl border border-[#16301c]/20 bg-[#eef5f0] p-3.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#16301c]">
                      {gateway === "NAGAD" ? "Nagad Personal" : "bKash Personal"}
                    </p>
                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      <span className="font-latin text-xl font-extrabold tracking-wide tabular-nums text-[#0f1410]">
                        {activeNumber}
                      </span>
                      <button
                        type="button"
                        onClick={() => void copyNumber(activeNumber, gateway)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#16301c] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1f4227]"
                      >
                        {copiedKey === gateway ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            {lang === "BN" ? "কপি হয়েছে" : "Copied"}
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            {lang === "BN" ? "কপি" : "Copy"}
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {/* Show QR image ONLY when a real (non-placeholder) QR file is configured */}
                {config?.qrImagePath && !config.isPlaceholderQr && (
                  <div className="flex flex-col items-center rounded-xl border border-gray-200 bg-white p-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={config.qrImagePath}
                      alt="SeatReady manual payment QR code"
                      className="h-56 w-56 object-contain"
                    />
                  </div>
                )}

                {config?.isPlaceholderQr && (
                  <div className="rounded-xl border border-[#16301c]/15 bg-[#fafbfa] p-3.5 text-xs leading-relaxed text-[#4b5563]">
                    <p className="font-semibold text-[#0f1410]">
                      {lang === "BN"
                        ? "কিভাবে টাকা পাঠাবেন:"
                        : "Quick Send Money steps:"}
                    </p>
                    <ol className="mt-1.5 list-decimal space-y-1 pl-4">
                      <li>
                        {lang === "BN"
                          ? "নগদ অ্যাপ খুলে Send Money অপশনে যান।"
                          : "Open the Nagad app and tap Send Money."}
                      </li>
                      <li>
                        {lang === "BN"
                          ? "ওপরের নম্বরে নির্ধারিত টাকা পাঠান।"
                          : "Send the exact amount shown above."}
                      </li>
                      <li>
                        {lang === "BN"
                          ? "SMS বা রিসিট থেকে TrxID কপি করে ডানপাশের ফর্মে জমা দিন।"
                          : "Copy the TrxID from your receipt and submit the form."}
                      </li>
                    </ol>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Right: Submission Form */}
            <Card className="lg:col-span-7 border-[#e5e7eb] bg-white shadow-sm">
              <CardHeader className="border-b border-gray-100 pb-4">
                <CardTitle className="text-lg font-bold text-[#0f1410]">
                  {lang === "BN"
                    ? "পেমেন্ট তথ্য জমা দিন"
                    : "Submit payment details"}
                </CardTitle>
              </CardHeader>

              <CardContent className="p-5 sm:p-6">
                <form onSubmit={handleSubmit} className="space-y-5">
                  {/* Plan selector */}
                  <div className="space-y-2">
                    <Label>{lang === "BN" ? "প্ল্যান নির্বাচন করুন" : "Select Plan"}</Label>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {(config?.plans ?? []).map((p) => {
                        const active = p.id === planId;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setPlanId(p.id)}
                            className={cn(
                              "rounded-xl border p-3 text-left transition-colors",
                              active
                                ? "border-[#16301c] bg-[#eef5f0] ring-2 ring-[#16301c]/15"
                                : "border-gray-200 hover:border-[#16301c]/40"
                            )}
                          >
                            <p className="text-sm font-bold text-[#0f1410]">
                              {pickLocalized(lang, p.nameBn, p.nameEn)}
                            </p>
                            <p className="text-xs font-semibold text-[#16301c] tabular-nums">
                              ৳{formatBengaliNumber(p.priceBdt, lang)} /{" "}
                              {formatBengaliNumber(p.durationDays, lang)}{" "}
                              {lang === "BN" ? "দিন" : "days"}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Gateway selector */}
                  <div className="space-y-2">
                    <Label>
                      {lang === "BN" ? "কোন মাধ্যমে পাঠিয়েছেন?" : "Payment Method"}
                    </Label>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        disabled={!config?.nagadNumber}
                        onClick={() => setGateway("NAGAD")}
                        className={cn(
                          "rounded-xl border px-4 py-2.5 text-sm font-bold transition-colors disabled:opacity-45",
                          gateway === "NAGAD"
                            ? "border-[#16301c] bg-[#16301c] text-white"
                            : "border-gray-200 bg-white text-[#0f1410] hover:border-[#16301c]/40"
                        )}
                      >
                        Nagad
                      </button>
                      <button
                        type="button"
                        disabled={!config?.bkashNumber}
                        onClick={() => setGateway("BKASH")}
                        className={cn(
                          "rounded-xl border px-4 py-2.5 text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-45",
                          gateway === "BKASH"
                            ? "border-[#16301c] bg-[#16301c] text-white"
                            : "border-gray-200 bg-white text-[#0f1410] hover:border-[#16301c]/40"
                        )}
                      >
                        bKash {!config?.bkashNumber ? (lang === "BN" ? "(শীঘ্রই)" : "(Soon)") : ""}
                      </button>
                    </div>
                  </div>

                  {/* TrxID */}
                  <div className="space-y-1.5">
                    <Label htmlFor="trxId">
                      {lang === "BN" ? "ট্রানজেকশন আইডি (TrxID) *" : "Transaction ID (TrxID) *"}
                    </Label>
                    <Input
                      id="trxId"
                      required
                      value={trxId}
                      onChange={(e) => setTrxId(e.target.value.toUpperCase())}
                      placeholder={lang === "BN" ? "যেমন: 73AB9K2LMN" : "e.g. 73AB9K2LMN"}
                      className="h-11 font-latin uppercase"
                    />
                  </div>

                  {/* Sender Number */}
                  <div className="space-y-1.5">
                    <Label htmlFor="senderNumber">
                      {lang === "BN"
                        ? "যে নম্বর থেকে টাকা পাঠিয়েছেন *"
                        : "Number you sent from *"}
                    </Label>
                    <Input
                      id="senderNumber"
                      required
                      inputMode="tel"
                      value={senderNumber}
                      onChange={(e) => setSenderNumber(e.target.value)}
                      placeholder="01XXXXXXXXX"
                      className="h-11 font-latin"
                    />
                  </div>

                  {/* Optional Screenshot Upload (<= 2 MB, images only) */}
                  <div className="space-y-1.5">
                    <Label htmlFor="screenshot">
                      {lang === "BN"
                        ? "পেমেন্ট স্ক্রিনশট (ঐচ্ছিক, সর্বোচ্চ ২ MB)"
                        : "Payment Screenshot (optional, max 2 MB)"}
                    </Label>
                    <label
                      htmlFor="screenshot"
                      className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-gray-300 bg-[#f8faf8] px-4 py-4 text-xs font-medium text-[#4b5563] hover:border-[#16301c]/50 hover:bg-[#eef5f0]"
                    >
                      <ImagePlus className="h-4 w-4 text-[#16301c]" />
                      {screenshot
                        ? screenshot.name
                        : lang === "BN"
                          ? "PNG, JPG বা WebP ছবি নির্বাচন করুন"
                          : "Choose PNG, JPG, or WebP image"}
                    </label>
                    <input
                      id="screenshot"
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      onChange={(e) =>
                        handleFileChange(e.target.files?.[0] ?? null)
                      }
                    />
                    {previewUrl && (
                      <div className="mt-2 flex items-center gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={previewUrl}
                          alt="Screenshot preview"
                          className="h-20 w-20 rounded-lg border border-gray-200 object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => handleFileChange(null)}
                          className="text-xs font-semibold text-[#dc2626] hover:underline"
                        >
                          {lang === "BN" ? "মুছে ফেলুন" : "Remove"}
                        </button>
                      </div>
                    )}
                  </div>

                  {error && (
                    <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#dc2626]">
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </div>
                  )}

                  <Button
                    type="submit"
                    disabled={submitting || !activeNumber}
                    className="h-12 w-full rounded-xl bg-[#16301c] text-sm font-bold text-white hover:bg-[#1f4227]"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        {lang === "BN" ? "জমা হচ্ছে..." : "Submitting..."}
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="mr-2 h-4 w-4" />
                        {lang === "BN"
                          ? "পেমেন্ট তথ্য জমা দিন"
                          : "Submit Payment for Review"}
                      </>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}

export default function ManualPaymentPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f8faf8] flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#16301c]" />
        </div>
      }
    >
      <ManualPaymentContent />
    </Suspense>
  );
}
