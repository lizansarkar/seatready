import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { handleApiError, jsonError, requireAdmin } from "@/lib/api-utils";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;

    const payment = await prisma.payment.findUnique({
      where: { id },
      select: { screenshotData: true },
    });

    if (!payment?.screenshotData) {
      return jsonError(404, "No screenshot attached to this payment", "NOT_FOUND");
    }

    const match = payment.screenshotData.match(
      /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/
    );
    if (!match) {
      return jsonError(404, "Invalid screenshot format", "INVALID_IMAGE");
    }

    const [, mimeType, b64] = match;
    const buffer = Buffer.from(b64, "base64");

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": mimeType,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
