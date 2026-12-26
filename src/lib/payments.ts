import { PaymentStatus, SubscriptionStatus } from "@prisma/client";
import prisma from "@/lib/prisma";
import { ApiHttpError } from "@/lib/api-utils";
import type { SubscriptionDto } from "@/types/seatready";

const DAY_MS = 86_400_000;

/**
 * Checks whether a user currently holds an ACTIVE subscription with expiresAt > NOW().
 */
export async function hasActiveSubscription(userId: string): Promise<boolean> {
  const count = await prisma.subscription.count({
    where: {
      userId,
      status: SubscriptionStatus.ACTIVE,
      expiresAt: { gt: new Date() },
    },
  });
  return count > 0;
}

/**
 * Shared server-side gate used by exam APIs to decide whether a student may open an exam.
 * - Free exams stay open to every logged-in student (within their stream).
 * - Admins always have access.
 * - Paid exams require an ACTIVE subscription with expiresAt in the future.
 */
export async function canUserOpenExam(
  userId: string,
  role: string | undefined,
  isFree: boolean
): Promise<boolean> {
  if (isFree) return true;
  if (role === "ADMIN") return true;
  return hasActiveSubscription(userId);
}

export async function getActiveSubscriptionForUser(
  userId: string
): Promise<SubscriptionDto | null> {
  const now = new Date();
  const sub = await prisma.subscription.findFirst({
    where: {
      userId,
      status: SubscriptionStatus.ACTIVE,
      expiresAt: { gt: now },
    },
    orderBy: { expiresAt: "desc" },
    include: {
      plan: { select: { nameBn: true, nameEn: true } },
    },
  });

  if (!sub) return null;

  return {
    id: sub.id,
    planId: sub.planId,
    planNameBn: sub.plan.nameBn,
    planNameEn: sub.plan.nameEn,
    startsAt: sub.startsAt.toISOString(),
    expiresAt: sub.expiresAt.toISOString(),
    status: sub.status,
    isValid: sub.status === SubscriptionStatus.ACTIVE && sub.expiresAt > now,
  };
}

export interface GrantedSubscriptionResult {
  alreadyExists: boolean;
  subscriptionId: string;
  userId: string;
  planId: string;
  startsAt: string;
  expiresAt: string;
}

/**
 * Given a verified PAID payment ID, creates or returns the corresponding Subscription.
 * - Starts at now, expires at now + plan.durationDays.
 * - If the student already has an ACTIVE unexpired subscription, extends from its expiresAt.
 * - 100% idempotent: safe to call twice or concurrently for the same payment (row lock + unique paymentId).
 */
export async function grantSubscriptionForVerifiedPayment(
  paymentId: string
): Promise<GrantedSubscriptionResult> {
  return prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<
      Array<{ id: string; status: PaymentStatus }>
    >`
      SELECT id, status FROM payments WHERE id = ${paymentId} FOR UPDATE
    `;

    if (locked.length === 0) {
      throw new ApiHttpError(404, "Payment record not found", "NOT_FOUND");
    }

    const payment = await tx.payment.findUnique({
      where: { id: paymentId },
      include: {
        plan: { select: { id: true, nameEn: true, durationDays: true } },
        subscription: true,
      },
    });

    if (!payment) {
      throw new ApiHttpError(404, "Payment record not found", "NOT_FOUND");
    }

    if (payment.status !== PaymentStatus.PAID) {
      throw new ApiHttpError(
        409,
        "Cannot grant subscription for a payment that is not verified as PAID",
        "PAYMENT_NOT_PAID"
      );
    }

    // Idempotent fast return if subscription was already created for this payment
    if (payment.subscription) {
      console.info(
        `[PAYMENT] Subscription already exists for tranId=${payment.tranId} subId=${payment.subscription.id}`
      );
      return {
        alreadyExists: true,
        subscriptionId: payment.subscription.id,
        userId: payment.subscription.userId,
        planId: payment.subscription.planId,
        startsAt: payment.subscription.startsAt.toISOString(),
        expiresAt: payment.subscription.expiresAt.toISOString(),
      };
    }

    const now = new Date();
    const existingActive = await tx.subscription.findFirst({
      where: {
        userId: payment.userId,
        status: SubscriptionStatus.ACTIVE,
        expiresAt: { gt: now },
      },
      orderBy: { expiresAt: "desc" },
      select: { expiresAt: true },
    });

    const baseDate = existingActive ? existingActive.expiresAt : now;
    const expiresAt = new Date(
      baseDate.getTime() + payment.plan.durationDays * DAY_MS
    );

    const sub = await tx.subscription.create({
      data: {
        userId: payment.userId,
        planId: payment.planId,
        paymentId: payment.id,
        startsAt: now,
        expiresAt,
        status: SubscriptionStatus.ACTIVE,
      },
    });

    console.info(
      `[PAYMENT] Subscription activated tranId=${payment.tranId} plan="${payment.plan.nameEn}" expiresAt=${expiresAt.toISOString()}`
    );

    return {
      alreadyExists: false,
      subscriptionId: sub.id,
      userId: sub.userId,
      planId: sub.planId,
      startsAt: sub.startsAt.toISOString(),
      expiresAt: sub.expiresAt.toISOString(),
    };
  });
}

/**
 * Marks a PENDING payment as FAILED (never overwrites PAID or REFUNDED).
 */
export async function markPaymentFailedIfPending(
  tranId: string,
  reason: string
): Promise<void> {
  if (!tranId) return;
  const updated = await prisma.payment.updateMany({
    where: {
      tranId,
      status: PaymentStatus.PENDING,
    },
    data: {
      status: PaymentStatus.FAILED,
    },
  });
  if (updated.count > 0) {
    console.warn(`[PAYMENT] Marked FAILED tranId=${tranId} reason="${reason}"`);
  }
}

/**
 * Marks a PENDING payment as CANCELLED (never overwrites PAID or REFUNDED).
 */
export async function markPaymentCancelledIfPending(
  tranId: string,
  reason: string
): Promise<void> {
  if (!tranId) return;
  const updated = await prisma.payment.updateMany({
    where: {
      tranId,
      status: PaymentStatus.PENDING,
    },
    data: {
      status: PaymentStatus.CANCELLED,
    },
  });
  if (updated.count > 0) {
    console.info(`[PAYMENT] Marked CANCELLED tranId=${tranId} reason="${reason}"`);
  }
}
