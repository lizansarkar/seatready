import { NextResponse } from "next/server";
import { z } from "zod";
import { PaymentStatus } from "@prisma/client";
import prisma from "@/lib/prisma";
import {
  ApiHttpError,
  handleApiError,
  parseJsonBody,
  requireAdmin,
} from "@/lib/api-utils";
import { grantSubscriptionForVerifiedPayment } from "@/lib/payments";

const reviewSchema = z.object({
  action: z.enum(["approve", "reject"]),
  reason: z.string().trim().max(300).optional(),
});

/**
 * Admin endpoint to approve or reject manual bKash/Nagad payments.
 * - Approve: marks PAID and idempotently activates/extends Subscription via shared helper.
 * - Reject: marks FAILED and saves optional rejectReason.
 */
export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const { action, reason } = await parseJsonBody(req, reviewSchema);

    if (action === "approve") {
      const payment = await prisma.$transaction(async (tx) => {
        const locked = await tx.$queryRaw<Array<{ id: string }>>`
          SELECT id FROM payments WHERE id = ${id} FOR UPDATE
        `;
        if (locked.length === 0) {
          throw new ApiHttpError(404, "Payment not found", "NOT_FOUND");
        }

        const existing = await tx.payment.findUnique({
          where: { id },
          select: { id: true, tranId: true, status: true, paidAt: true },
        });
        if (!existing) {
          throw new ApiHttpError(404, "Payment not found", "NOT_FOUND");
        }
        if (existing.status === PaymentStatus.REFUNDED) {
          throw new ApiHttpError(
            409,
            "Refunded payment cannot be approved",
            "PAYMENT_REFUNDED"
          );
        }

        const now = new Date();
        return tx.payment.update({
          where: { id },
          data: {
            status: PaymentStatus.PAID,
            rejectReason: null,
            reviewedAt: now,
            paidAt: existing.paidAt ?? now,
          },
          select: { id: true, tranId: true, status: true },
        });
      });

      const subResult = await grantSubscriptionForVerifiedPayment(payment.id);
      console.info(
        `[PAYMENT] Admin APPROVED tranId=${payment.tranId} subId=${subResult.subscriptionId}`
      );

      return NextResponse.json({
        ok: true,
        action: "approve",
        paymentId: payment.id,
        status: payment.status,
        subscription: subResult,
      });
    }

    // action === "reject"
    const rejected = await prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT id FROM payments WHERE id = ${id} FOR UPDATE
      `;
      if (locked.length === 0) {
        throw new ApiHttpError(404, "Payment not found", "NOT_FOUND");
      }

      const existing = await tx.payment.findUnique({
        where: { id },
        select: { id: true, tranId: true, status: true },
      });
      if (!existing) {
        throw new ApiHttpError(404, "Payment not found", "NOT_FOUND");
      }
      if (existing.status === PaymentStatus.PAID) {
        throw new ApiHttpError(
          409,
          "Cannot reject an already approved payment",
          "ALREADY_PAID"
        );
      }

      return tx.payment.update({
        where: { id },
        data: {
          status: PaymentStatus.FAILED,
          rejectReason: reason && reason.length > 0 ? reason : null,
          reviewedAt: new Date(),
        },
        select: { id: true, tranId: true, status: true, rejectReason: true },
      });
    });

    console.info(
      `[PAYMENT] Admin REJECTED tranId=${rejected.tranId} reason="${rejected.rejectReason ?? "none"}"`
    );

    return NextResponse.json({
      ok: true,
      action: "reject",
      paymentId: rejected.id,
      status: rejected.status,
      rejectReason: rejected.rejectReason,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
