"use client";

import { useCallback, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import {
  CheckCircle2,
  Clock,
  Eye,
  Loader2,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { PaymentStatus } from "@/types/seatready";

interface AdminPaymentRow {
  id: string;
  tranId: string;
  trxId: string | null;
  gateway: string;
  senderNumber: string | null;
  amountBdt: number;
  status: PaymentStatus;
  rejectReason: string | null;
  hasScreenshot: boolean;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    stream: string;
  };
  plan: {
    id: string;
    nameBn: string;
    nameEn: string;
    durationDays: number;
  };
}

export default function AdminPaymentsPage() {
  const { data: session } = useSession();

  const [tab, setTab] = useState<"PENDING" | "ALL" | "PAID" | "FAILED">("PENDING");
  const [payments, setPayments] = useState<AdminPaymentRow[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [previewId, setPreviewId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<AdminPaymentRow | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = tab === "ALL" ? "" : `?status=${tab}`;
      const res = await fetch(`/api/admin/payments${qs}`, { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load payments");
      const json = (await res.json()) as {
        pendingCount: number;
        payments: AdminPaymentRow[];
      };
      setPendingCount(json.pendingCount ?? 0);
      setPayments(json.payments ?? []);
    } catch {
      toast.error("Could not load payment records.");
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleReview = async (
    paymentId: string,
    action: "approve" | "reject",
    reason?: string
  ) => {
    setBusyId(paymentId);
    try {
      const res = await fetch(`/api/admin/payments/${paymentId}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, reason }),
      });
      const body = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(body.error ?? "Action failed");
        return;
      }
      toast.success(
        action === "approve"
          ? "Payment approved & subscription activated!"
          : "Payment rejected."
      );
      setRejectTarget(null);
      setRejectReason("");
      await load();
    } catch {
      toast.error("Network error while updating payment.");
    } finally {
      setBusyId(null);
    }
  };

  const user = session?.user as
    | { name?: string | null; email?: string | null; role?: "STUDENT" | "ADMIN"; stream?: string | null }
    | undefined;

  return (
    <DashboardShell role="ADMIN" user={user ?? null}>
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-[#0f1410]">
              Payment Approvals
            </h1>
            <p className="text-sm text-[#4b5563]">
              Review manual bKash/Nagad submissions and online SSLCommerz payments.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => void load()}>
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Refresh
          </Button>
        </div>

        <Tabs
          value={tab}
          onValueChange={(v) => setTab(v as "PENDING" | "ALL" | "PAID" | "FAILED")}
        >
          <TabsList className="bg-white border border-[#e5e7eb] p-1">
            <TabsTrigger value="PENDING" className="data-[state=active]:bg-[#16301c] data-[state=active]:text-white">
              Pending ({pendingCount})
            </TabsTrigger>
            <TabsTrigger value="PAID" className="data-[state=active]:bg-[#16301c] data-[state=active]:text-white">
              Approved
            </TabsTrigger>
            <TabsTrigger value="FAILED" className="data-[state=active]:bg-[#16301c] data-[state=active]:text-white">
              Rejected / Failed
            </TabsTrigger>
            <TabsTrigger value="ALL" className="data-[state=active]:bg-[#16301c] data-[state=active]:text-white">
              All
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <Card className="border-[#e5e7eb] bg-white">
          <CardContent className="p-0">
            {loading ? (
              <div className="flex justify-center py-14">
                <Loader2 className="h-6 w-6 animate-spin text-[#16301c]" />
              </div>
            ) : payments.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#4b5563]">
                No payments found in this filter.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead>Plan</TableHead>
                      <TableHead>Method</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>TrxID</TableHead>
                      <TableHead>Sender</TableHead>
                      <TableHead>Proof</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payments.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell>
                          <p className="text-sm font-semibold text-[#0f1410]">
                            {p.user.name}
                          </p>
                          <p className="text-[11px] text-[#4b5563]">{p.user.email}</p>
                        </TableCell>
                        <TableCell className="text-xs font-medium text-[#0f1410]">
                          {p.plan.nameEn}
                        </TableCell>
                        <TableCell className="uppercase text-xs font-bold text-[#16301c]">
                          {p.gateway}
                        </TableCell>
                        <TableCell className="font-bold tabular-nums">
                          ৳{p.amountBdt}
                        </TableCell>
                        <TableCell className="font-latin text-xs">
                          {p.trxId ?? p.tranId}
                        </TableCell>
                        <TableCell className="font-latin text-xs text-[#4b5563]">
                          {p.senderNumber ?? "—"}
                        </TableCell>
                        <TableCell>
                          {p.hasScreenshot ? (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 gap-1 text-xs"
                              onClick={() => setPreviewId(p.id)}
                            >
                              <Eye className="h-3.5 w-3.5" />
                              View
                            </Button>
                          ) : (
                            <span className="text-xs text-gray-400">None</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {p.status === "PAID" ? (
                            <Badge className="gap-1 bg-[#eef5f0] text-[#16301c] hover:bg-[#eef5f0]">
                              <CheckCircle2 className="h-3 w-3" />
                              PAID
                            </Badge>
                          ) : p.status === "PENDING" ? (
                            <Badge className="gap-1 bg-amber-50 text-amber-800 border border-amber-300/70 hover:bg-amber-50">
                              <Clock className="h-3 w-3" />
                              PENDING
                            </Badge>
                          ) : (
                            <Badge className="gap-1 bg-red-50 text-[#dc2626] border border-red-200 hover:bg-red-50">
                              <XCircle className="h-3 w-3" />
                              {p.status}
                            </Badge>
                          )}
                          {p.rejectReason && (
                            <p className="mt-1 max-w-[150px] text-[10px] text-[#dc2626]">
                              {p.rejectReason}
                            </p>
                          )}
                        </TableCell>
                        <TableCell className="text-right whitespace-nowrap">
                          {p.status === "PENDING" ? (
                            <div className="inline-flex gap-1.5">
                              <Button
                                size="sm"
                                disabled={busyId === p.id}
                                className="h-8 bg-[#16301c] px-3 text-xs text-white hover:bg-[#1f4227]"
                                onClick={() => void handleReview(p.id, "approve")}
                              >
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={busyId === p.id}
                                className="h-8 border-red-200 px-3 text-xs text-[#dc2626] hover:bg-red-50"
                                onClick={() => {
                                  setRejectTarget(p);
                                  setRejectReason("");
                                }}
                              >
                                Reject
                              </Button>
                            </div>
                          ) : (
                            <span className="text-xs text-gray-400">Reviewed</span>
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

      {/* Screenshot Preview Modal */}
      <Dialog open={Boolean(previewId)} onOpenChange={(o) => !o && setPreviewId(null)}>
        <DialogContent className="max-w-lg bg-white">
          <DialogHeader>
            <DialogTitle>Payment Screenshot Proof</DialogTitle>
          </DialogHeader>
          {previewId && (
            <div className="flex justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/admin/payments/${previewId}/screenshot`}
                alt="Student payment screenshot"
                className="max-h-[70vh] rounded-lg border border-gray-200 object-contain"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Reject Confirmation Dialog */}
      <Dialog
        open={Boolean(rejectTarget)}
        onOpenChange={(o) => !o && setRejectTarget(null)}
      >
        <DialogContent className="max-w-md bg-white">
          <DialogHeader>
            <DialogTitle>Reject Payment</DialogTitle>
            <DialogDescription>
              TrxID: {rejectTarget?.trxId ?? rejectTarget?.tranId} (৳
              {rejectTarget?.amountBdt})
            </DialogDescription>
          </DialogHeader>
          <Input
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Optional reason (e.g. TrxID not found in Nagad statement)"
          />
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button
              disabled={Boolean(busyId)}
              className="bg-[#dc2626] text-white hover:bg-red-700"
              onClick={() =>
                rejectTarget &&
                void handleReview(rejectTarget.id, "reject", rejectReason)
              }
            >
              Confirm Reject
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardShell>
  );
}
