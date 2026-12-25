import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { handleApiError, requireSession, toIsoString } from "@/lib/api-utils";
import type { PaymentStatusDto, SubscriptionDto } from "@/types/seatready";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await requireSession();
    const now = new Date();

    const [activeSub, payments] = await Promise.all([
      prisma.subscription.findFirst({
        where: {
          userId: session.user.id,
          status: "ACTIVE",
          expiresAt: { gt: now },
        },
        orderBy: { expiresAt: "desc" },
        include: { plan: { select: { nameBn: true, nameEn: true } } },
      }),
      prisma.payment.findMany({
        where: { userId: session.user.id },
        orderBy: { createdAt: "desc" },
        take: 15,
        include: { plan: { select: { nameBn: true, nameEn: true } } },
      }),
    ]);

    const subscription: SubscriptionDto | null = activeSub
      ? {
          id: activeSub.id,
          planId: activeSub.planId,
          planNameBn: activeSub.plan.nameBn,
          planNameEn: activeSub.plan.nameEn,
          startsAt: activeSub.startsAt.toISOString(),
          expiresAt: activeSub.expiresAt.toISOString(),
          status: activeSub.status,
          isValid: activeSub.status === "ACTIVE" && activeSub.expiresAt > now,
        }
      : null;

    const paymentDtos: PaymentStatusDto[] = payments.map((p) => ({
      id: p.id,
      tranId: p.tranId,
      planNameBn: p.plan.nameBn,
      planNameEn: p.plan.nameEn,
      amountBdt: p.amountBdt,
      currency: p.currency,
      gateway: p.gateway,
      status: p.status,
      paidAt: toIsoString(p.paidAt),
      createdAt: p.createdAt.toISOString(),
    }));

    return NextResponse.json({
      subscription,
      payments: paymentDtos,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
