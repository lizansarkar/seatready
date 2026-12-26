import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { PaymentStatus } from "@prisma/client";
import prisma from "@/lib/prisma";
import { ApiHttpError, handleApiError, requireSession } from "@/lib/api-utils";
import { getManualPaymentConfig } from "@/lib/payment-config";

const MAX_SCREENSHOT_BYTES = 2 * 1024 * 1024; // 2 MB strict limit
const ALLOWED_MIME_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

const manualSubmitSchema = z.object({
  planId: z.string().trim().min(1, "Please select a plan."),
  gateway: z.enum(["BKASH", "NAGAD"], {
    errorMap: () => ({ message: "Please select Nagad or bKash." }),
  }),
  trxId: z
    .string({ required_error: "Transaction ID (TrxID) is required." })
    .trim()
    .transform((v) => v.toUpperCase())
    .refine(
      (v) => /^[A-Z0-9-]{6,32}$/.test(v),
      "Enter a valid Transaction ID (6–32 letters/numbers)."
    ),
  senderNumber: z
    .string({ required_error: "Sender mobile number is required." })
    .trim()
    .transform((v) => v.replace(/[\s-]/g, ""))
    .refine(
      (v) => /^01[3-9]\d{8}$/.test(v),
      "Enter a valid 11-digit Bangladesh mobile number (01XXXXXXXXX)."
    ),
});

function hasValidImageMagicBytes(buf: Buffer, mime: string): boolean {
  if (buf.length < 12) return false;
  if (mime === "image/png") {
    return (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47
    );
  }
  if (mime === "image/jpeg") {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mime === "image/webp") {
    return (
      buf.subarray(0, 4).toString("ascii") === "RIFF" &&
      buf.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  return false;
}

/**
 * Manual bKash / Nagad payment submission endpoint.
 * - Accepts multipart/form-data (with optional <= 2 MB image screenshot) or JSON.
 * - Validates fields with Zod and image magic bytes on the server.
 * - Prevents duplicate TrxID atomically via unique DB column.
 * - Amount always comes strictly from the Plan table in Postgres.
 */
export async function POST(req: Request) {
  try {
    const session = await requireSession();
    const contentType = req.headers.get("content-type")?.toLowerCase() ?? "";

    let rawFields: Record<string, unknown> = {};
    let screenshotData: string | null = null;

    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      rawFields = {
        planId: String(form.get("planId") ?? ""),
        gateway: String(form.get("gateway") ?? ""),
        trxId: String(form.get("trxId") ?? ""),
        senderNumber: String(form.get("senderNumber") ?? ""),
      };

      const fileEntry = form.get("screenshot");
      if (fileEntry instanceof File && fileEntry.size > 0) {
        if (fileEntry.size > MAX_SCREENSHOT_BYTES) {
          throw new ApiHttpError(
            400,
            "Screenshot must be 2 MB or smaller.",
            "FILE_TOO_LARGE"
          );
        }

        const mime = fileEntry.type.toLowerCase();
        if (!ALLOWED_MIME_TYPES.has(mime)) {
          throw new ApiHttpError(
            400,
            "Only PNG, JPG, or WebP images are allowed.",
            "INVALID_FILE_TYPE"
          );
        }

        const buf = Buffer.from(await fileEntry.arrayBuffer());
        if (!hasValidImageMagicBytes(buf, mime)) {
          throw new ApiHttpError(
            400,
            "Uploaded file does not appear to be a valid image.",
            "INVALID_IMAGE"
          );
        }

        screenshotData = `data:${mime};base64,${buf.toString("base64")}`;
      }
    } else {
      rawFields = (await req.json()) as Record<string, unknown>;
    }

    const data = manualSubmitSchema.parse(rawFields);

    // Ensure selected gateway has a configured receiving number
    const cfg = getManualPaymentConfig();
    if (data.gateway === "NAGAD" && !cfg.nagadNumber) {
      throw new ApiHttpError(
        503,
        "Nagad manual payment is not configured yet.",
        "GATEWAY_NOT_CONFIGURED"
      );
    }
    if (data.gateway === "BKASH" && !cfg.bkashNumber) {
      throw new ApiHttpError(
        503,
        "bKash manual payment is not configured yet. Please use Nagad.",
        "GATEWAY_NOT_CONFIGURED"
      );
    }

    const plan = await prisma.plan.findFirst({
      where: { id: data.planId, isActive: true },
    });
    if (!plan) {
      throw new ApiHttpError(
        404,
        "Selected plan was not found or is inactive.",
        "PLAN_NOT_FOUND"
      );
    }

    // Check duplicate TrxID before insert (DB unique constraint also prevents races)
    const existingTrx = await prisma.payment.findUnique({
      where: { trxId: data.trxId },
      select: { id: true },
    });
    if (existingTrx) {
      throw new ApiHttpError(
        409,
        "This Transaction ID (TrxID) has already been submitted.",
        "DUPLICATE_TRX_ID"
      );
    }

    const tranId = `MAN-${Date.now()}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

    const payment = await prisma.payment.create({
      data: {
        userId: session.user.id,
        planId: plan.id,
        amountBdt: plan.priceBdt, // Strictly from DB plan
        currency: "BDT",
        gateway: data.gateway,
        tranId,
        trxId: data.trxId,
        gatewayTxnId: data.trxId,
        senderNumber: data.senderNumber,
        screenshotData,
        status: PaymentStatus.PENDING,
      },
      select: {
        id: true,
        tranId: true,
        trxId: true,
        gateway: true,
        amountBdt: true,
        status: true,
        createdAt: true,
      },
    });

    console.info(
      `[PAYMENT] Manual submission PENDING tranId=${payment.tranId} gateway=${payment.gateway} trxId=${payment.trxId} amount=${payment.amountBdt} BDT`
    );

    return NextResponse.json(
      {
        paymentId: payment.id,
        tranId: payment.tranId,
        trxId: payment.trxId,
        gateway: payment.gateway,
        amountBdt: payment.amountBdt,
        status: payment.status,
        message:
          "Your payment is under review. It is usually approved within a few hours.",
      },
      { status: 201 }
    );
  } catch (err) {
    // Handle concurrent duplicate TrxID unique violation cleanly
    if (
      err &&
      typeof err === "object" &&
      "code" in err &&
      (err as { code?: string }).code === "P2002"
    ) {
      return NextResponse.json(
        {
          error: "This Transaction ID (TrxID) has already been submitted.",
          code: "DUPLICATE_TRX_ID",
        },
        { status: 409 }
      );
    }
    return handleApiError(err);
  }
}
