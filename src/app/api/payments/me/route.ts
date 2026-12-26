import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { handleApiError, requireSession, toIsoString } from "@/lib/api-utils";
import { getActiveSubscriptionForUser } from "@/lib/payments";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await requireSession();

    const [subscription, payments] = await Promise.all([
      getActiveSubscriptionForUser(session.user.id),
      prisma.payment.findMany({
        where: { userId: session.user.id },
        orderBy: { createdAt: "desc" },
        take: 25,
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
          paidAt: true,
          createdAt: true,
          plan: { select: { nameBn: true, nameEn: true, durationDays: true } },
        },
      }),
    ]);

    return NextResponse.json({
      subscription,
      payments: payments.map((p) => ({
        id: p.id,
        tranId: p.tranId,
        trxId: p.trxId,
        gateway: p.gateway,
        senderNumber: p.senderNumber,
        planNameBn: p.plan.nameBn,
        planNameEn: p.plan.nameEn,
        durationDays: p.plan.durationDays,
        amountBdt: p.amountBdt,
        currency: p.currency,
        status: p.status,
        rejectReason: p.rejectReason,
        paidAt: toIsoString(p.paidAt),
        createdAt: p.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
