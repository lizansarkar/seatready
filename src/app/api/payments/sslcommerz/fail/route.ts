import { NextResponse } from "next/server";
import { getAppBaseUrl, readCallbackPayload } from "@/lib/sslcommerz";

export const dynamic = "force-dynamic";

/**
 * Browser fail redirect from SSLCommerz.
 * Only redirects to a friendly result state — never unlocks anything.
 */
async function handleRedirect(req: Request) {
  const baseUrl = getAppBaseUrl(req);
  const payload = await readCallbackPayload(req);
  const tranId = (payload.tran_id ?? "").trim();

  const target = new URL("/pricing", baseUrl);
  target.searchParams.set("payment", "failed");
  if (tranId) target.searchParams.set("tranId", tranId);

  console.info(`[PAYMENT] Fail redirect received tranId=${tranId || "none"}`);
  return NextResponse.redirect(target, { status: 303 });
}

export async function POST(req: Request) {
  return handleRedirect(req);
}

export async function GET(req: Request) {
  return handleRedirect(req);
}
