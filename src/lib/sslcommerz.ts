import crypto from "crypto";
import { PaymentStatus, SubscriptionStatus } from "@prisma/client";
import prisma from "@/lib/prisma";
import { ApiHttpError } from "@/lib/api-utils";

const DAY_MS = 86_400_000;

export interface SslCommerzConfig {
  storeId: string;
  storePasswd: string;
  isLive: boolean;
  baseUrl: string;
}

export function getSslCommerzConfig(): SslCommerzConfig | null {
  const storeId = process.env.SSLCOMMERZ_STORE_ID?.trim();
  const storePasswd = process.env.SSLCOMMERZ_STORE_PASSWD?.trim();
  if (!storeId || !storePasswd) return null;
  const isLive = process.env.SSLCOMMERZ_IS_LIVE === "true";
  return {
    storeId,
    storePasswd,
    isLive,
    baseUrl: isLive
      ? "https://securepay.sslcommerz.com"
      : "https://sandbox.sslcommerz.com",
  };
}

export function generateTranId(): string {
  const suffix = crypto.randomBytes(5).toString("hex").toUpperCase();
  return `SR-${Date.now()}-${suffix}`;
}

export function getAppBaseUrl(req: Request): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  const url = new URL(req.url);
  return url.origin;
}

export interface InitSessionInput {
  config: SslCommerzConfig;
  tranId: string;
  amountBdt: number;
  currency: string;
  planName: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  baseUrl: string;
  callbackPrefix?: string;
}

export interface InitSessionResult {
  gatewayUrl: string;
  sessionKey: string | null;
}

export async function initSslCommerzSession(
  input: InitSessionInput
): Promise<InitSessionResult> {
  const { config, baseUrl } = input;
  const prefix = input.callbackPrefix ?? "/api/payments/sslcommerz";
  const body = new URLSearchParams({
    store_id: config.storeId,
    store_passwd: config.storePasswd,
    total_amount: input.amountBdt.toFixed(2),
    currency: input.currency,
    tran_id: input.tranId,
    success_url: `${baseUrl}${prefix}/success`,
    fail_url: `${baseUrl}${prefix}/fail`,
    cancel_url: `${baseUrl}${prefix}/cancel`,
    ipn_url: `${baseUrl}${prefix}/ipn`,
    shipping_method: "NO",
    num_of_item: "1",
    product_name: input.planName,
    product_category: "Education",
    product_profile: "non-physical-goods",
    cus_name: input.customerName || "SeatReady Student",
    cus_email: input.customerEmail,
    cus_add1: "Dhaka",
    cus_city: "Dhaka",
    cus_postcode: "1200",
    cus_country: "Bangladesh",
    cus_phone: input.customerPhone || "01700000000",
  });

  const res = await fetch(`${config.baseUrl}/gwprocess/v4/api.php`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new ApiHttpError(
      502,
      `Payment gateway responded with HTTP ${res.status}`,
      "GATEWAY_INIT_FAILED"
    );
  }

  const data = (await res.json()) as {
    status?: string;
    failedreason?: string;
    GatewayPageURL?: string;
    sessionkey?: string;
  };

  if (data.status !== "SUCCESS" || !data.GatewayPageURL) {
    throw new ApiHttpError(
      502,
      data.failedreason || "Failed to initialize payment session",
      "GATEWAY_INIT_FAILED"
    );
  }

  return {
    gatewayUrl: data.GatewayPageURL,
    sessionKey: data.sessionkey ?? null,
  };
}

export interface ValidatedSslTransaction {
  status: string;
  tranId: string;
  valId: string;
  amount: number;
  currency: string;
  bankTranId: string | null;
}

export async function validateSslCommerzTransaction(
  valId: string,
  config: SslCommerzConfig
): Promise<ValidatedSslTransaction> {
  const qs = new URLSearchParams({
    val_id: valId,
    store_id: config.storeId,
    store_passwd: config.storePasswd,
    v: "1",
    format: "json",
  });

  const res = await fetch(
    `${config.baseUrl}/validator/api/validationserverAPI.php?${qs.toString()}`,
    {
      method: "GET",
      cache: "no-store",
    }
  );

  if (!res.ok) {
    throw new ApiHttpError(
      502,
      `Gateway validation request failed (HTTP ${res.status})`,
      "GATEWAY_VALIDATION_FAILED"
    );
  }

  const data = (await res.json()) as {
    status?: string;
    tran_id?: string;
    val_id?: string;
    amount?: string;
    currency?: string;
    bank_tran_id?: string;
  };

  const upperStatus = (data.status ?? "").toUpperCase();
  if (upperStatus !== "VALID" && upperStatus !== "VALIDATED") {
    throw new ApiHttpError(
      400,
      `Payment could not be validated (status: ${upperStatus || "UNKNOWN"})`,
      "PAYMENT_NOT_VALID"
    );
  }

  const amount = Number(data.amount ?? NaN);
  if (!Number.isFinite(amount) || !data.tran_id || !data.val_id) {
    throw new ApiHttpError(
      502,
      "Gateway validation returned incomplete fields",
      "GATEWAY_VALIDATION_INVALID"
    );
  }

  return {
    status: upperStatus,
    tranId: data.tran_id,
    valId: data.val_id,
    amount,
    currency: (data.currency ?? "BDT").toUpperCase(),
    bankTranId: data.bank_tran_id ?? null,
  };
}

/**
 * Extracts key/value fields from SSLCommerz POST callbacks (form-urlencoded, multipart, or JSON)
 * or GET redirects safely.
 */
export async function readCallbackPayload(
  req: Request
): Promise<Record<string, string>> {
  const result: Record<string, string> = {};
  const url = new URL(req.url);
  url.searchParams.forEach((value, key) => {
    result[key] = value;
  });

  if (req.method === "GET" || req.method === "HEAD") {
    return result;
  }

  const contentType = req.headers.get("content-type")?.toLowerCase() ?? "";
  try {
    if (contentType.includes("application/json")) {
      const json = (await req.json()) as Record<string, unknown>;
      for (const [k, v] of Object.entries(json)) {
        if (v !== null && v !== undefined) result[k] = String(v);
      }
    } else if (
      contentType.includes("application/x-www-form-urlencoded") ||
      contentType.includes("multipart/form-data")
    ) {
      const form = await req.formData();
      form.forEach((value, key) => {
        if (typeof value === "string") result[key] = value;
      });
    } else {
      const text = await req.text();
      if (text.trim().length > 0) {
        const params = new URLSearchParams(text);
        params.forEach((value, key) => {
          result[key] = value;
        });
      }
    }
  } catch {
    // Keep any query-string values collected above
  }

  return result;
}

export interface FulfillResult {
  alreadyProcessed: boolean;
  paymentId: string;
  tranId: string;
  status: PaymentStatus;
  subscriptionId: string;
  expiresAt: string;
}

/**
 * 100% idempotent payment verification + subscription activation inside a DB transaction.
 * Safe when called concurrently by both SSLCommerz IPN webhook and browser success redirect.
 */
export async function fulfillVerifiedPayment(input: {
  tranId: string;
  valId: string;
  paidAmountBdt: number;
  currency: string;
  bankTranId: string | null;
}): Promise<FulfillResult> {
  if (input.currency.toUpperCase() !== "BDT") {
    throw new ApiHttpError(400, "Currency mismatch", "CURRENCY_MISMATCH");
  }

  return prisma.$transaction(async (tx) => {
    // Lock payment row to prevent concurrent IPN + redirect races
    const locked = await tx.$queryRaw<
      Array<{ id: string; status: PaymentStatus }>
    >`
      SELECT id, status FROM payments WHERE tran_id = ${input.tranId} FOR UPDATE
    `;

    if (locked.length === 0) {
      throw new ApiHttpError(404, "Payment record not found", "NOT_FOUND");
    }

    const payment = await tx.payment.findUnique({
      where: { tranId: input.tranId },
      include: {
        plan: {
          select: { id: true, durationDays: true },
        },
        subscription: {
          select: { id: true, expiresAt: true },
        },
      },
    });

    if (!payment) {
      throw new ApiHttpError(404, "Payment record not found", "NOT_FOUND");
    }

    // Strict server-side amount verification
    if (Math.abs(input.paidAmountBdt - payment.amountBdt) > 0.01) {
      throw new ApiHttpError(
        400,
        "Paid amount does not match order amount",
        "AMOUNT_MISMATCH"
      );
    }

    // Idempotent fast return if already fulfilled
    if (payment.status === PaymentStatus.PAID && payment.subscription) {
      return {
        alreadyProcessed: true,
        paymentId: payment.id,
        tranId: payment.tranId,
        status: payment.status,
        subscriptionId: payment.subscription.id,
        expiresAt: payment.subscription.expiresAt.toISOString(),
      };
    }

    if (payment.status === PaymentStatus.REFUNDED) {
      throw new ApiHttpError(
        409,
        "Refunded payment cannot be re-activated",
        "PAYMENT_REFUNDED"
      );
    }

    const now = new Date();

    // Extend cleanly from existing active expiry if user renews early
    const existingActive = await tx.subscription.findFirst({
      where: {
        userId: payment.userId,
        status: SubscriptionStatus.ACTIVE,
        expiresAt: { gt: now },
        paymentId: { not: payment.id },
      },
      orderBy: { expiresAt: "desc" },
      select: { expiresAt: true },
    });

    const baseDate = existingActive ? existingActive.expiresAt : now;
    const expiresAt = new Date(
      baseDate.getTime() + payment.plan.durationDays * DAY_MS
    );

    const updatedPayment = await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: PaymentStatus.PAID,
        valId: input.valId,
        gatewayTxnId: input.bankTranId ?? payment.gatewayTxnId,
        paidAt: payment.paidAt ?? now,
      },
    });

    const subscription = await tx.subscription.upsert({
      where: { paymentId: payment.id },
      update: {
        status: SubscriptionStatus.ACTIVE,
      },
      create: {
        userId: payment.userId,
        planId: payment.planId,
        paymentId: payment.id,
        startsAt: now,
        expiresAt,
        status: SubscriptionStatus.ACTIVE,
      },
    });

    return {
      alreadyProcessed: false,
      paymentId: updatedPayment.id,
      tranId: updatedPayment.tranId,
      status: updatedPayment.status,
      subscriptionId: subscription.id,
      expiresAt: subscription.expiresAt.toISOString(),
    };
  });
}

export async function markPaymentTerminalIfPending(
  tranId: string,
  targetStatus: "FAILED" | "CANCELLED"
): Promise<void> {
  if (!tranId) return;
  await prisma.payment.updateMany({
    where: {
      tranId,
      status: PaymentStatus.PENDING,
    },
    data: {
      status:
        targetStatus === "FAILED"
          ? PaymentStatus.FAILED
          : PaymentStatus.CANCELLED,
    },
  });
}
