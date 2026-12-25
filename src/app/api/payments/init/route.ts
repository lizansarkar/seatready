import { NextResponse } from "next/server";
import { z } from "zod";
import { PaymentStatus } from "@prisma/client";
import prisma from "@/lib/prisma";
import {
  ApiHttpError,
  handleApiError,
  parseJsonBody,
  requireSession,
} from "@/lib/api-utils";
import {
  generateTranId,
  getAppBaseUrl,
  getSslCommerzConfig,
  initSslCommerzSession,
} from "@/lib/sslcommerz";
import type { PaymentInitResponse } from "@/types/seatready";

const paymentInitSchema = z.object({
  planId: z.string().trim().min(1, "Plan ID is required"),
});

export async function POST(req: Request) {
  let pendingPaymentId: string | null = null;
  try {
    const session = await requireSession();
    const { planId } = await parseJsonBody(req, paymentInitSchema);

    const config = getSslCommerzConfig();
    if (!config) {
      throw new ApiHttpError(
        503,
        "SSLCommerz sandbox credentials are not configured yet (set SSLCOMMERZ_STORE_ID and SSLCOMMERZ_STORE_PASSWD).",
        "PAYMENT_NOT_CONFIGURED"
      );
    }

    const plan = await prisma.plan.findUnique({
      where: { id: planId },
    });

    if (!plan || !plan.isActive) {
      throw new ApiHttpError(
        404,
        "Selected plan was not found or is inactive",
        "PLAN_NOT_FOUND"
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { id: true, name: true, email: true, phone: true },
    });

    if (!user) {
      throw new ApiHttpError(404, "User account not found", "NOT_FOUND");
    }

    const tranId = generateTranId();
    const payment = await prisma.payment.create({
      data: {
        userId: user.id,
        planId: plan.id,
        amountBdt: plan.priceBdt,
        currency: "BDT",
        gateway: "sslcommerz",
        tranId,
        status: PaymentStatus.PENDING,
      },
    });
    pendingPaymentId = payment.id;

    const baseUrl = getAppBaseUrl(req);
    const { gatewayUrl, sessionKey } = await initSslCommerzSession({
      config,
      tranId,
      amountBdt: plan.priceBdt,
      currency: "BDT",
      planName: `SeatReady — ${plan.nameEn}`,
      customerName: user.name,
      customerEmail: user.email,
      customerPhone: user.phone,
      baseUrl,
    });

    if (sessionKey) {
      await prisma.payment.update({
        where: { id: payment.id },
        data: { gatewayTxnId: sessionKey },
      });
    }

    const payload: PaymentInitResponse = {
      paymentId: payment.id,
      tranId,
      gatewayUrl,
      amountBdt: plan.priceBdt,
      currency: "BDT",
      sandbox: !config.isLive,
    };

    return NextResponse.json(payload, { status: 201 });
  } catch (err) {
    if (pendingPaymentId) {
      await prisma.payment
        .updateMany({
          where: { id: pendingPaymentId, status: PaymentStatus.PENDING },
          data: { status: PaymentStatus.FAILED },
        })
        .catch(() => {});
    }
    return handleApiError(err);
  }
}
