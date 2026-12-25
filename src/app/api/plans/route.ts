import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-utils";
import type { PlanDto, SubscriptionDto } from "@/types/seatready";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [plans, session] = await Promise.all([
      prisma.plan.findMany({
        where: { isActive: true },
        orderBy: { priceBdt: "asc" },
      }),
      auth(),
    ]);

    const planDtos: PlanDto[] = plans.map((p) => ({
      id: p.id,
      slug: p.slug,
      nameBn: p.nameBn,
      nameEn: p.nameEn,
      descriptionBn: p.descriptionBn,
      descriptionEn: p.descriptionEn,
      priceBdt: p.priceBdt,
      durationDays: p.durationDays,
      isActive: p.isActive,
    }));

    let activeSubscription: SubscriptionDto | null = null;
    if (session?.user?.id) {
      const sub = await prisma.subscription.findFirst({
        where: {
          userId: session.user.id,
          status: "ACTIVE",
          expiresAt: { gt: new Date() },
        },
        orderBy: { expiresAt: "desc" },
        include: {
          plan: { select: { nameBn: true, nameEn: true } },
        },
      });
      if (sub) {
        activeSubscription = {
          id: sub.id,
          planId: sub.planId,
          planNameBn: sub.plan.nameBn,
          planNameEn: sub.plan.nameEn,
          startsAt: sub.startsAt.toISOString(),
          expiresAt: sub.expiresAt.toISOString(),
          status: sub.status,
          isValid: sub.status === "ACTIVE" && sub.expiresAt > new Date(),
        };
      }
    }

    const gatewayConfigured = Boolean(
      process.env.SSLCOMMERZ_STORE_ID?.trim() &&
        process.env.SSLCOMMERZ_STORE_PASSWD?.trim()
    );

    return NextResponse.json({
      plans: planDtos,
      activeSubscription,
      gatewayConfigured,
      sandbox: process.env.SSLCOMMERZ_IS_LIVE !== "true",
    });
  } catch (err) {
    return handleApiError(err);
  }
}
