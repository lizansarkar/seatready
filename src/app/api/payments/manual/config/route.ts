import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { handleApiError } from "@/lib/api-utils";
import { getManualPaymentConfig } from "@/lib/payment-config";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const config = getManualPaymentConfig();
    const plans = await prisma.plan.findMany({
      where: { isActive: true },
      orderBy: { priceBdt: "asc" },
      select: {
        id: true,
        slug: true,
        nameBn: true,
        nameEn: true,
        descriptionBn: true,
        descriptionEn: true,
        priceBdt: true,
        durationDays: true,
      },
    });

    return NextResponse.json({
      ...config,
      plans,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
