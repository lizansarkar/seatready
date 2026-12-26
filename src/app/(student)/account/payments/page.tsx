"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  CheckCircle2,
  Clock,
  CreditCard,
  Crown,
  Loader2,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useLanguage } from "@/lib/i18n";
import {
  formatBengaliNumber,
  pickLocalized,
  type PaymentStatus,
  type SubscriptionDto,
} from "@/types/seatready";

interface MyPaymentRow {
  id: string;
  tranId: string;
  trxId: string | null;
  gateway: string;
  senderNumber: string | null;
  planNameBn: string;
  planNameEn: string;
  durationDays: number;
  amountBdt: number;
  currency: string;
  status: PaymentStatus;
  rejectReason: string | null;
  paidAt: string | null;
  createdAt: string;
}

function StatusBadge({ status, lang }: { status: PaymentStatus; lang: "BN" | "EN" }) {
  if (status === "PAID") {
    return (
      <Badge className="gap-1 bg-[#eef5f0] text-[#16301c] hover:bg-[#eef5f0]">
        <CheckCircle2 className="h-3 w-3" />
        {lang === "BN" ? "অনুমোদিত" : "PAID"}
      </Badge>
    );
  }
  if (status === "PENDING") {
    return (
      <Badge className="gap-1 bg-amber-50 text-amber-800 border border-amber-300/70 hover:bg-amber-50">
        <Clock className="h-3 w-3" />
        {lang === "BN" ? "পর্যালোচনায়" : "PENDING"}
      </Badge>
    );
  }
  return (
    <Badge className="gap-1 bg-red-50 text-[#dc2626] border border-red-200 hover:bg-red-50">
      <XCircle className="h-3 w-3" />
      {status}
    </Badge>
  );
}

export default function StudentPaymentsPage() {
  const { data: session } = useSession();
  const { lang } = useLanguage();

  const [subscription, setSubscription] = useState<SubscriptionDto | null>(null);
  const [payments, setPayments] = useState<MyPaymentRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/payments/me", { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as {
        subscription: SubscriptionDto | null;
        payments: MyPaymentRow[];
      };
      setSubscription(json.subscription);
      setPayments(json.payments ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const user = session?.user as
    | { name?: string | null; email?: string | null; role?: "STUDENT" | "ADMIN"; stream?: string | null }
    | undefined;

  return (
    <DashboardShell role="STUDENT" user={user ?? null}>
      <div className="mx-auto w-full max-w-5xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-[#0f1410]">
              {lang === "BN" ? "আমার পেমেন্ট ও সাবস্ক্রিপশন" : "My Payments & Subscription"}
            </h1>
            <p className="text-sm text-[#4b5563]">
              {lang === "BN"
                ? "আপনার সক্রিয় প্ল্যান ও সকল পেমেন্টের অবস্থান এখানে দেখুন।"
                : "Track your active pass and manual/online payment status."}
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => void load()}>
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
              {lang === "BN" ? "রিফ্রেশ" : "Refresh"}
            </Button>
            <Button asChild size="sm" className="bg-[#16301c] text-white hover:bg-[#1f4227]">
              <Link href="/pricing">
                <CreditCard className="mr-1.5 h-3.5 w-3.5" />
                {lang === "BN" ? "নতুন প্ল্যান" : "Buy Plan"}
              </Link>
            </Button>
          </div>
        </div>

        {/* Active Subscription Card */}
        <Card className="border-[#16301c]/20 bg-white">
          <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#eef5f0] text-[#16301c]">
                <Crown className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-[#4b5563]">
                  {lang === "BN" ? "বর্তমান সাবস্ক্রিপশন" : "Current Plan"}
                </p>
                {subscription ? (
                  <>
                    <p className="text-base font-bold text-[#0f1410]">
                      {pickLocalized(lang, subscription.planNameBn, subscription.planNameEn)}
                    </p>
                    <p className="text-xs text-[#16301c]">
                      {lang === "BN" ? "মেয়াদ শেষ:" : "Expires:"}{" "}
                      {new Date(subscription.expiresAt).toLocaleDateString(
                        lang === "BN" ? "bn-BD" : "en-GB",
                        { year: "numeric", month: "short", day: "numeric" }
                      )}
                    </p>
                  </>
                ) : (
                  <p className="text-base font-bold text-[#0f1410]">
                    {lang === "BN" ? "ফ্রি প্ল্যান (সক্রিয় পাস নেই)" : "Free Plan (No active pass)"}
                  </p>
                )}
              </div>
            </div>
            {!subscription && (
              <Button asChild size="sm" className="bg-[#16301c] text-white hover:bg-[#1f4227]">
                <Link href="/pricing">
                  {lang === "BN" ? "৳৯৯-এ আপগ্রেড করুন" : "Upgrade from ৳99"}
                </Link>
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Payment History Table */}
        <Card className="border-[#e5e7eb] bg-white">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-bold text-[#0f1410]">
              {lang === "BN" ? "পেমেন্ট ইতিহাস" : "Payment History"}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-5 w-5 animate-spin text-[#16301c]" />
              </div>
            ) : payments.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#4b5563]">
                {lang === "BN"
                  ? "এখনো কোনো পেমেন্ট করা হয়নি।"
                  : "No payments submitted yet."}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{lang === "BN" ? "প্ল্যান" : "Plan"}</TableHead>
                      <TableHead>{lang === "BN" ? "পদ্ধতি" : "Method"}</TableHead>
                      <TableHead>{lang === "BN" ? "পরিমাণ" : "Amount"}</TableHead>
                      <TableHead>TrxID / Ref</TableHead>
                      <TableHead>{lang === "BN" ? "স্ট্যাটাস" : "Status"}</TableHead>
                      <TableHead>{lang === "BN" ? "তারিখ" : "Date"}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payments.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell className="font-medium text-[#0f1410]">
                          {pickLocalized(lang, p.planNameBn, p.planNameEn)}
                        </TableCell>
                        <TableCell className="uppercase text-xs font-semibold text-[#4b5563]">
                          {p.gateway}
                        </TableCell>
                        <TableCell className="font-bold tabular-nums text-[#0f1410]">
                          ৳{formatBengaliNumber(p.amountBdt, lang)}
                        </TableCell>
                        <TableCell className="font-latin text-xs text-[#4b5563]">
                          {p.trxId ?? p.tranId}
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <StatusBadge status={p.status} lang={lang} />
                            {p.rejectReason && (
                              <p className="text-[11px] text-[#dc2626] max-w-[180px]">
                                {p.rejectReason}
                              </p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-[#4b5563] whitespace-nowrap">
                          {new Date(p.createdAt).toLocaleDateString(
                            lang === "BN" ? "bn-BD" : "en-GB",
                            { day: "numeric", month: "short", year: "numeric" }
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
