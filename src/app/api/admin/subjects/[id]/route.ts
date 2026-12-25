import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  handleApiError,
  parseJsonBody,
  requireAdmin,
  safeRevalidateCatalog,
} from "@/lib/api-utils";
import { updateSubjectSchema } from "@/lib/validations/catalog";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const data = await parseJsonBody(req, updateSubjectSchema);

    const updated = await prisma.subject.update({
      where: { id },
      data,
      select: {
        id: true,
        unitId: true,
        nameBn: true,
        nameEn: true,
        orderIndex: true,
        _count: { select: { questions: true } },
      },
    });

    safeRevalidateCatalog();

    return NextResponse.json({
      subject: {
        id: updated.id,
        unitId: updated.unitId,
        nameBn: updated.nameBn,
        nameEn: updated.nameEn,
        orderIndex: updated.orderIndex,
        questionCount: updated._count.questions,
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

    await prisma.subject.delete({ where: { id } });
    safeRevalidateCatalog();

    return NextResponse.json({ deleted: true, id });
  } catch (err) {
    return handleApiError(err);
  }
}
