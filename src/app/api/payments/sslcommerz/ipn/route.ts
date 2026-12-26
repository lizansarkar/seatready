import { NextResponse } from "next/server";
import { PaymentStatus } from "@prisma/client";
import prisma from "@/lib/prisma";
import { ApiHttpError, handleApiError } from "@/lib/api-utils";
import {
  getSslCommerzConfig,
  readCallbackPayload,
  validateSslCommerzTransaction,
} from "@/lib/sslcommerz";
import {
  grantSubscriptionForVerifiedPayment,
  markPaymentCancelledIfPending,
  markPaymentFailedIfPending,
} from "@/lib/payments";

export const dynamic = "force-dynamic";

/**
 * Authoritative SSLCommerz IPN webhook handler.
 * - Verifies `val_id` strictly server-to-server against SSLCommerz Validation API.
 * - Checks status is VALID/VALIDATED, tran_id exists, amount and currency match DB.
 * - Marks Payment PAID, stores gatewayTxnId, and calls shared idempotent subscription helper.
 * - Never logs SSLCOMMERZ_STORE_PASSWD.
 */
export async function POST(req: Request) {
  let tranId = "";
  try {
    const payload = await readCallbackPayload(req);
    tranId = (payload.tran_id ?? "").trim();
    const valId = (payload.val_id ?? "").trim();
    const rawStatus = (payload.status ?? "").trim().toUpperCase();

    if (!tranId) {
      throw new ApiHttpError(400, "Missing tran_id", "MISSING_TRAN_ID");
    }

    if (rawStatus === "FAILED") {
      await markPaymentFailedIfPending(tranId, "ipn_status_failed");
      return NextResponse.json({ ok: true, status: "FAILED", tranId });
    }

    if (rawStatus === "CANCELLED") {
      await markPaymentCancelledIfPending(tranId, "ipn_status_cancelled");
      return NextResponse.json({ ok: true, status: "CANCELLED", tranId });
    }

    const config = getSslCommerzConfig();
    if (!config) {
      throw new ApiHttpError(
        503,
        "SSLCommerz credentials are not configured",
        "PAYMENT_NOT_CONFIGURED"
      );
    }

    if (!valId) {
      await markPaymentFailedIfPending(tranId, "missing_val_id");
      throw new ApiHttpError(400, "Missing val_id", "MISSING_VAL_ID");
    }

    // 1. Server-to-server validation against SSLCommerz
    let validated;
    try {
      validated = await validateSslCommerzTransaction(valId, config);
    } catch (verifyErr) {
      await markPaymentFailedIfPending(tranId, "validation_api_rejected");
      throw verifyErr;
    }

    // 2. Match tran_id and currency
    if (validated.tranId !== tranId) {
      await markPaymentFailedIfPending(tranId, "tran_id_mismatch");
      throw new ApiHttpError(400, "Transaction ID mismatch", "TRAN_ID_MISMATCH");
    }

    if (validated.currency !== "BDT") {
      await markPaymentFailedIfPending(tranId, `currency_mismatch_${validated.currency}`);
      throw new ApiHttpError(400, "Currency mismatch", "CURRENCY_MISMATCH");
    }

    // 3. Look up stored payment and verify amount matches DB strictly
    const stored = await prisma.payment.findUnique({
      where: { tranId },
      select: {
        id: true,
        amountBdt: true,
        currency: true,
        status: true,
      },
    });

    if (!stored) {
      console.warn(`[PAYMENT] IPN received for unknown tranId=${tranId}`);
      throw new ApiHttpError(404, "Payment record not found", "NOT_FOUND");
    }

    if (Math.abs(validated.amount - stored.amountBdt) > 0.01) {
      await markPaymentFailedIfPending(
        tranId,
        `amount_mismatch_expected_${stored.amountBdt}_got_${validated.amount}`
      );
      throw new ApiHttpError(400, "Amount mismatch", "AMOUNT_MISMATCH");
    }

    if (stored.currency.toUpperCase() !== validated.currency) {
      await markPaymentFailedIfPending(tranId, "stored_currency_mismatch");
      throw new ApiHttpError(400, "Currency mismatch", "CURRENCY_MISMATCH");
    }

    if (stored.status === PaymentStatus.REFUNDED) {
      return NextResponse.json({
        ok: true,
        status: "REFUNDED",
        tranId,
        ignored: true,
      });
    }

    // 4. Mark PAID (preserving original paidAt if duplicate IPN arrives)
    if (stored.status !== PaymentStatus.PAID) {
      await prisma.payment.update({
        where: { id: stored.id },
        data: {
          status: PaymentStatus.PAID,
          valId: validated.valId,
          gatewayTxnId: validated.bankTranId ?? payload.bank_tran_id ?? undefined,
          paidAt: new Date(),
        },
      });
    }

    // 5. Idempotently create or return Subscription using shared helper
    const subResult = await grantSubscriptionForVerifiedPayment(stored.id);

    console.info(
      `[PAYMENT] IPN verified & processed tranId=${tranId} alreadyExists=${subResult.alreadyExists}`
    );

    return NextResponse.json({
      ok: true,
      status: "PAID",
      tranId,
      ...subResult,
    });
  } catch (err) {
    console.warn(`[PAYMENT] IPN error tranId=${tranId || "unknown"}`);
    return handleApiError(err);
  }
}
