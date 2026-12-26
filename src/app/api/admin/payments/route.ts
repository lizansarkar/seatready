import { NextResponse } from "next/server";
import { PaymentStatus } from "@prisma/client";
import prisma from "@/lib/prisma";
import { handleApiError, requireAdmin, toIsoString } from "@/lib/api-utils";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const statusParam = searchParams.get("status")?.toUpperCase();

    const where: Record<string, unknown> = {};
    if (
      statusParam === "PENDING" ||
      statusParam === "PAID" ||
      statusParam === "FAILED" ||
      statusParam === "CANCELLED"
    ) {
      where.status = statusParam as PaymentStatus;
    }

    const payments = await prisma.payment.findMany({
      where,
      orderBy: [{ createdAt: "desc" }],
      take: 100,
      select: {
        id: true,
        tranId: true,
        trxId: true,
        gateway: true,
        senderNumber: true,
        amountBdt: true,
        currency: true,
        status: true,
        rejectReason: true,
        reviewedAt: true,
        paidAt: true,
        createdAt: true,
        screenshotData: true,
        user: {
          select: { id: true, name: true, email: true, phone: true, stream: true },
        },
        plan: {
          select: { id: true, nameBn: true, nameEn: true, durationDays: true },
        },
      },
    });

    const pendingCount = await prisma.payment.count({
      where: { status: PaymentStatus.PENDING },
    });

    return NextResponse.json({
      pendingCount,
      payments: payments.map((p) => ({
        id: p.id,
        tranId: p.tranId,
        trxId: p.trxId,
        gateway: p.gateway,
        senderNumber: p.senderNumber,
        amountBdt: p.amountBdt,
        currency: p.currency,
        status: p.status,
        rejectReason: p.rejectReason,
        hasScreenshot: Boolean(p.screenshotData),
        reviewedAt: toIsoString(p.reviewedAt),
        paidAt: toIsoString(p.paidAt),
        createdAt: p.createdAt.toISOString(),
        user: p.user,
        plan: p.plan,
      })),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
