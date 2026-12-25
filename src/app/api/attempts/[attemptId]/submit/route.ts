import { NextResponse } from "next/server";
import { handleApiError, requireSession } from "@/lib/api-utils";
import { submitAttemptTransactional } from "@/lib/scoring";

export async function POST(
  _req: Request,
  context: { params: Promise<{ attemptId: string }> }
) {
  try {
    const session = await requireSession();
    const { attemptId } = await context.params;

    const result = await submitAttemptTransactional(attemptId, {
      userId: session.user.id,
      isAdmin: session.user.role === "ADMIN",
    });

    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}
