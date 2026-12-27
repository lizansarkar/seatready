import prisma from "@/lib/prisma";

export const AI_LIMITS = {
  chatGuestDaily: 3,
  chatFreeStudentDaily: 8,
  chatProDaily: 50,
  chatAdminDaily: 150,
  explainProDaily: 30,
  explainAdminDaily: 100,
  globalDailyBreaker: 1500,
} as const;

/**
 * Returns today's date key in Bangladesh time (UTC+6), e.g. "2026-12-27".
 */
export function getBdDateKey(): string {
  const bdNow = new Date(Date.now() + 6 * 60 * 60 * 1000);
  return bdNow.toISOString().slice(0, 10);
}

/**
 * Atomically consumes 1 slot for a specific `(usageKey, dateKey)` in PostgreSQL.
 * Safe across serverless Vercel instances and concurrent requests.
 */
async function consumeSlot(
  usageKey: string,
  dateKey: string,
  limit: number
): Promise<{ allowed: boolean; used: number; remaining: number }> {
  const rows = await prisma.$queryRaw<{ count: number }[]>`
    INSERT INTO chat_daily_usage (usage_key, date_key, count, updated_at)
    VALUES (${usageKey}, ${dateKey}, 1, NOW())
    ON CONFLICT (usage_key, date_key)
    DO UPDATE SET
      count = CASE
        WHEN chat_daily_usage.count < ${limit} THEN chat_daily_usage.count + 1
        ELSE chat_daily_usage.count
      END,
      updated_at = NOW()
    WHERE chat_daily_usage.count < ${limit}
    RETURNING count
  `;

  if (rows.length === 0) {
    return { allowed: false, used: limit, remaining: 0 };
  }

  const used = Number(rows[0]?.count ?? limit);
  return { allowed: true, used, remaining: Math.max(0, limit - used) };
}

export interface AiQuotaResult {
  allowed: boolean;
  reason?: "USER_LIMIT" | "GLOBAL_LIMIT";
  limit: number;
  used: number;
  remaining: number;
}

/**
 * Checks BOTH the per-user/IP daily quota AND the global daily circuit breaker
 * so no single abuser or botnet can drain Gemini API spend.
 */
export async function consumeAiQuota(
  usageKey: string,
  userLimit: number
): Promise<AiQuotaResult> {
  const dateKey = getBdDateKey();

  // Check global circuit breaker first
  const globalCheck = await consumeSlot(
    "global:ai",
    dateKey,
    AI_LIMITS.globalDailyBreaker
  );
  if (!globalCheck.allowed) {
    return {
      allowed: false,
      reason: "GLOBAL_LIMIT",
      limit: userLimit,
      used: userLimit,
      remaining: 0,
    };
  }

  const userCheck = await consumeSlot(usageKey, dateKey, userLimit);
  if (!userCheck.allowed) {
    return {
      allowed: false,
      reason: "USER_LIMIT",
      limit: userLimit,
      used: userCheck.used,
      remaining: 0,
    };
  }

  return {
    allowed: true,
    limit: userLimit,
    used: userCheck.used,
    remaining: userCheck.remaining,
  };
}
