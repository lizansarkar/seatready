import { NextResponse } from "next/server";
import { getAppBaseUrl, readCallbackPayload } from "@/lib/sslcommerz";

export const dynamic = "force-dynamic";

/**
 * Browser success redirect from SSLCommerz.
 * STRICT SECURITY RULE: NEVER unlocks a subscription or marks payment PAID.
 * Only redirects the student to a result view while awaiting server IPN verification.
 */
async function handleRedirect(req: Request) {
  const baseUrl = getAppBaseUrl(req);
  const payload = await readCallbackPayload(req);
  const tranId = (payload.tran_id ?? "").trim();

  const target = new URL("/pricing", baseUrl);
  target.searchParams.set("payment", "pending");
  if (tranId) target.searchParams.set("tranId", tranId);

  console.info(`[PAYMENT] Success redirect received (no unlock) tranId=${tranId || "none"}`);
  return NextResponse.redirect(target, { status: 303 });
}

export async function POST(req: Request) {
  return handleRedirect(req);
}

export async function GET(req: Request) {
  return handleRedirect(req);
}
