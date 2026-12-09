"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { createSampleData, deleteSampleData } from "@/lib/sample-data";
import type { FormState } from "@/actions/auth";

export async function makeSampleData(): Promise<FormState> {
  await requireAdmin();
  const users = await prisma.user.findMany({ where: { active: true }, select: { id: true, dept: true } });
  const n = await createSampleData(prisma, {
    seoul: users.filter((u) => u.dept === "SEOUL").map((u) => u.id),
    cheongju: users.filter((u) => u.dept === "CHEONGJU").map((u) => u.id),
  });
  revalidatePath("/", "layout");
  return n > 0
    ? { ok: `샘플 오더 ${n}건을 만들었습니다. 각 탭에서 확인하세요.` }
    : { error: "이미 샘플 데이터가 있습니다. 먼저 삭제한 뒤 다시 만드세요." };
}

export async function removeSampleData(): Promise<FormState> {
  await requireAdmin();
  const n = await deleteSampleData(prisma);
  revalidatePath("/", "layout");
  return { ok: `샘플 오더 ${n}건을 삭제했습니다.` };
}
