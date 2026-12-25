import { NextResponse } from "next/server";
import { ApiHttpError, handleApiError } from "@/lib/api-utils";
import {
  fulfillVerifiedPayment,
  getSslCommerzConfig,
  markPaymentTerminalIfPending,
  readCallbackPayload,
  validateSslCommerzTransaction,
} from "@/lib/sslcommerz";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const payload = await readCallbackPayload(req);
    const tranId = (payload.tran_id ?? "").trim();
    const valId = (payload.val_id ?? "").trim();
    const rawStatus = (payload.status ?? "").trim().toUpperCase();

    if (!tranId) {
      throw new ApiHttpError(400, "Missing tran_id", "MISSING_TRAN_ID");
    }

    if (rawStatus === "FAILED") {
      await markPaymentTerminalIfPending(tranId, "FAILED");
      return NextResponse.json({ ok: true, status: "FAILED", tranId });
    }

    if (rawStatus === "CANCELLED") {
      await markPaymentTerminalIfPending(tranId, "CANCELLED");
      return NextResponse.json({ ok: true, status: "CANCELLED", tranId });
    }

    const config = getSslCommerzConfig();
    if (!config) {
      throw new ApiHttpError(
        503,
        "SSLCommerz credentials not configured",
        "PAYMENT_NOT_CONFIGURED"
      );
    }

    if (!valId) {
      throw new ApiHttpError(400, "Missing val_id", "MISSING_VAL_ID");
    }

    // Strict server-to-server verification — never trust IPN body status alone
    const validated = await validateSslCommerzTransaction(valId, config);

    if (validated.tranId !== tranId) {
      throw new ApiHttpError(
        400,
        "Transaction ID mismatch during verification",
        "TRAN_ID_MISMATCH"
      );
    }

    const result = await fulfillVerifiedPayment({
      tranId: validated.tranId,
      valId: validated.valId,
      paidAmountBdt: validated.amount,
      currency: validated.currency,
      bankTranId: validated.bankTranId ?? payload.bank_tran_id ?? null,
    });

    return NextResponse.json({
      ok: true,
      ...result,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
