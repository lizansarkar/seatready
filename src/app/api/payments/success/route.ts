import { NextResponse } from "next/server";
import {
  fulfillVerifiedPayment,
  getAppBaseUrl,
  getSslCommerzConfig,
  readCallbackPayload,
  validateSslCommerzTransaction,
} from "@/lib/sslcommerz";

export const dynamic = "force-dynamic";

async function handleSuccess(req: Request) {
  const baseUrl = getAppBaseUrl(req);
  const payload = await readCallbackPayload(req);
  const tranId = (payload.tran_id ?? "").trim();
  const valId = (payload.val_id ?? "").trim();

  const redirectWith = (params: Record<string, string>) => {
    const target = new URL("/pricing", baseUrl);
    for (const [k, v] of Object.entries(params)) {
      if (v) target.searchParams.set(k, v);
    }
    return NextResponse.redirect(target, { status: 303 });
  };

  if (!tranId || !valId) {
    return redirectWith({
      payment: "failed",
      tranId,
      reason: "missing_verification_params",
    });
  }

  const config = getSslCommerzConfig();
  if (!config) {
    return redirectWith({
      payment: "failed",
      tranId,
      reason: "gateway_not_configured",
    });
  }

  try {
    // Strictly verify server-to-server even on browser success redirect
    const validated = await validateSslCommerzTransaction(valId, config);
    if (validated.tranId !== tranId) {
      return redirectWith({
        payment: "failed",
        tranId,
        reason: "tran_id_mismatch",
      });
    }

    await fulfillVerifiedPayment({
      tranId: validated.tranId,
      valId: validated.valId,
      paidAmountBdt: validated.amount,
      currency: validated.currency,
      bankTranId: validated.bankTranId ?? payload.bank_tran_id ?? null,
    });

    return redirectWith({
      payment: "success",
      tranId: validated.tranId,
    });
  } catch (err) {
    console.error("[PAYMENT_SUCCESS_VERIFY_ERROR]", err);
    return redirectWith({
      payment: "failed",
      tranId,
      reason: "verification_failed",
    });
  }
}

export async function POST(req: Request) {
  return handleSuccess(req);
}

export async function GET(req: Request) {
  return handleSuccess(req);
}
