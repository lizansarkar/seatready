import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  handleApiError,
  jsonError,
  parseJsonBody,
  requireSession,
} from "@/lib/api-utils";
import { hasValidSubscription } from "@/lib/scoring";
import { preferencesSchema } from "@/lib/validations/auth";
import type {
  Language,
  Role,
  Stream,
  UserProfileDto,
} from "@/types/seatready";

export async function GET() {
  try {
    const session = await requireSession();
    const [user, hasActiveSubscription] = await Promise.all([
      prisma.user.findUnique({
        where: { id: session.user.id },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          role: true,
          stream: true,
          preferredLanguage: true,
          createdAt: true,
        },
      }),
      hasValidSubscription(session.user.id),
    ]);

    if (!user) {
      return jsonError(404, "User not found", "NOT_FOUND");
    }

    const dto: UserProfileDto = {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role as Role,
      stream: user.stream as Stream,
      preferredLanguage: user.preferredLanguage as Language,
      hasActiveSubscription,
      createdAt: user.createdAt.toISOString(),
    };

    return NextResponse.json({ user: dto });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await requireSession();
    const data = await parseJsonBody(req, preferencesSchema);

    const updated = await prisma.user.update({
      where: { id: session.user.id },
      data: {
        ...(data.preferredLanguage !== undefined
          ? { preferredLanguage: data.preferredLanguage }
          : {}),
        ...(data.stream !== undefined ? { stream: data.stream } : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        stream: true,
        preferredLanguage: true,
        createdAt: true,
      },
    });

    const hasActiveSubscription = await hasValidSubscription(session.user.id);

    const dto: UserProfileDto = {
      id: updated.id,
      name: updated.name,
      email: updated.email,
      phone: updated.phone,
      role: updated.role as Role,
      stream: updated.stream as Stream,
      preferredLanguage: updated.preferredLanguage as Language,
      hasActiveSubscription,
      createdAt: updated.createdAt.toISOString(),
    };

    return NextResponse.json({ user: dto });
  } catch (err) {
    return handleApiError(err);
  }
}
