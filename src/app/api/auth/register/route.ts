import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";
import {
  handleApiError,
  jsonError,
  parseJsonBody,
} from "@/lib/api-utils";
import { registerSchema } from "@/lib/validations/auth";
import type {
  Language,
  RegisterResponse,
  Role,
  Stream,
} from "@/types/seatready";

export async function POST(req: Request) {
  try {
    const data = await parseJsonBody(req, registerSchema);

    const existingEmail = await prisma.user.findUnique({
      where: { email: data.email },
      select: { id: true },
    });
    if (existingEmail) {
      return jsonError(
        409,
        "An account with this email already exists",
        "EMAIL_EXISTS"
      );
    }

    if (data.phone) {
      const existingPhone = await prisma.user.findUnique({
        where: { phone: data.phone },
        select: { id: true },
      });
      if (existingPhone) {
        return jsonError(
          409,
          "An account with this phone number already exists",
          "PHONE_EXISTS"
        );
      }
    }

    const passwordHash = await bcrypt.hash(data.password, 12);

    const created = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        phone: data.phone ?? null,
        passwordHash,
        // Strictly enforce default STUDENT role on public registration
        role: "STUDENT",
        stream: data.stream,
        preferredLanguage: data.preferredLanguage,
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

    const response: RegisterResponse = {
      user: {
        id: created.id,
        name: created.name,
        email: created.email,
        phone: created.phone,
        role: created.role as Role,
        stream: created.stream as Stream,
        preferredLanguage: created.preferredLanguage as Language,
        hasActiveSubscription: false,
        createdAt: created.createdAt.toISOString(),
      },
    };

    return NextResponse.json(response, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
