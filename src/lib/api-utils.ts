import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { Prisma } from "@prisma/client";
import { ZodError, type ZodTypeAny, type z } from "zod";
import { auth } from "@/lib/auth";
import type { ApiErrorResponse } from "@/types/seatready";

export const CATALOG_CACHE_TAG = "catalog";

export class ApiHttpError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly details?: Record<string, string[] | undefined>;

  constructor(
    status: number,
    message: string,
    code?: string,
    details?: Record<string, string[] | undefined>
  ) {
    super(message);
    this.name = "ApiHttpError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function jsonError(
  status: number,
  error: string,
  code?: string,
  details?: Record<string, string[] | undefined>
): NextResponse<ApiErrorResponse> {
  const payload: ApiErrorResponse = { error };
  if (code) payload.code = code;
  if (details) payload.details = details;
  return NextResponse.json(payload, { status });
}

export function handleApiError(err: unknown): NextResponse<ApiErrorResponse> {
  if (err instanceof ApiHttpError) {
    return jsonError(err.status, err.message, err.code, err.details);
  }

  if (err instanceof ZodError) {
    const fieldErrors = err.flatten().fieldErrors;
    return jsonError(400, "Validation failed", "VALIDATION_ERROR", fieldErrors);
  }

  if (err instanceof SyntaxError) {
    return jsonError(400, "Invalid JSON request body", "INVALID_JSON");
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      return jsonError(
        409,
        "A record with this unique value already exists",
        "CONFLICT"
      );
    }
    if (err.code === "P2025") {
      return jsonError(404, "Requested record was not found", "NOT_FOUND");
    }
    if (err.code === "P2003") {
      return jsonError(
        400,
        "Referenced record does not exist",
        "INVALID_REFERENCE"
      );
    }
  }

  console.error("[API_ERROR]", err);
  return jsonError(500, "Internal server error", "INTERNAL_ERROR");
}

export async function requireSession() {
  const session = await auth();
  if (!session?.user?.id) {
    throw new ApiHttpError(401, "Authentication required", "UNAUTHORIZED");
  }
  return session;
}

export async function requireAdmin() {
  const session = await requireSession();
  if (session.user.role !== "ADMIN") {
    throw new ApiHttpError(403, "Admin access required", "FORBIDDEN");
  }
  return session;
}

export async function parseJsonBody<T extends ZodTypeAny>(
  req: Request,
  schema: T
): Promise<z.output<T>> {
  const raw = await req.json();
  return schema.parse(raw);
}

export function safeRevalidateCatalog(): void {
  try {
    revalidateTag(CATALOG_CACHE_TAG);
  } catch (err) {
    console.warn("[REVALIDATE_CATALOG_WARN]", err);
  }
}

export function toIsoString(value: Date | null | undefined): string | null {
  return value ? value.toISOString() : null;
}

export function decimalToNumber(
  value: Prisma.Decimal | number | string | null | undefined
): number {
  if (value === null || value === undefined) return 0;
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}
