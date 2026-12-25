import { NextResponse } from "next/server";
import {
  getAppBaseUrl,
  markPaymentTerminalIfPending,
  readCallbackPayload,
} from "@/lib/sslcommerz";

export const dynamic = "force-dynamic";

async function handleFail(req: Request) {
  const baseUrl = getAppBaseUrl(req);
  const payload = await readCallbackPayload(req);
  const tranId = (payload.tran_id ?? "").trim();

  if (tranId) {
    await markPaymentTerminalIfPending(tranId, "FAILED").catch(() => {});
  }

  const target = new URL("/pricing", baseUrl);
  target.searchParams.set("payment", "failed");
  if (tranId) target.searchParams.set("tranId", tranId);
  return NextResponse.redirect(target, { status: 303 });
}

export async function POST(req: Request) {
  return handleFail(req);
}

export async function GET(req: Request) {
  return handleFail(req);
}
