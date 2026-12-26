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
import { markPaymentFailedIfPending } from "@/lib/payments";
import type { PaymentInitResponse } from "@/types/seatready";

const initSchema = z.object({
  planId: z.string().trim().min(1, "Plan ID is required"),
});

/**
 * Starts an SSLCommerz sandbox/live payment session.
 * - Amount is ALWAYS taken from the database Plan (never from the browser).
 * - Never logs SSLCOMMERZ_STORE_PASSWD.
 */
export async function POST(req: Request) {
  let createdTranId: string | null = null;
  try {
    const session = await requireSession();
    const { planId } = await parseJsonBody(req, initSchema);

    const config = getSslCommerzConfig();
    if (!config) {
      throw new ApiHttpError(
        503,
        "SSLCommerz credentials are not configured yet (set SSLCOMMERZ_STORE_ID and SSLCOMMERZ_STORE_PASSWD in .env).",
        "PAYMENT_NOT_CONFIGURED"
      );
    }

    const plan = await prisma.plan.findFirst({
      where: { id: planId, isActive: true },
    });
    if (!plan) {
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
        amountBdt: plan.priceBdt, // Strictly from DB plan
        currency: "BDT",
        gateway: "SSLCOMMERZ",
        tranId,
        status: PaymentStatus.PENDING,
      },
    });
    createdTranId = tranId;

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
      callbackPrefix: "/api/payments/sslcommerz",
    });

    if (sessionKey) {
      await prisma.payment.update({
        where: { id: payment.id },
        data: { gatewayTxnId: sessionKey },
      });
    }

    console.info(
      `[PAYMENT] SSLCommerz init OK tranId=${tranId} amount=${plan.priceBdt} BDT sandbox=${!config.isLive}`
    );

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
    if (createdTranId) {
      await markPaymentFailedIfPending(createdTranId, "gateway_init_error").catch(
        () => {}
      );
    }
    return handleApiError(err);
  }
}
