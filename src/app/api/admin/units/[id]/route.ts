import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  handleApiError,
  parseJsonBody,
  requireAdmin,
  safeRevalidateCatalog,
} from "@/lib/api-utils";
import { updateUnitSchema } from "@/lib/validations/catalog";
import type { Stream } from "@/types/seatready";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const data = await parseJsonBody(req, updateUnitSchema);

    const updated = await prisma.unit.update({
      where: { id },
      data,
      select: {
        id: true,
        slug: true,
        nameBn: true,
        nameEn: true,
        universityGroup: true,
        stream: true,
        _count: { select: { exams: true } },
      },
    });

    safeRevalidateCatalog();

    return NextResponse.json({
      unit: {
        id: updated.id,
        slug: updated.slug,
        nameBn: updated.nameBn,
        nameEn: updated.nameEn,
        universityGroup: updated.universityGroup,
        stream: updated.stream as Stream,
        examCount: updated._count.exams,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;

    await prisma.unit.delete({ where: { id } });
    safeRevalidateCatalog();

    return NextResponse.json({ deleted: true, id });
  } catch (err) {
    return handleApiError(err);
  }
}
