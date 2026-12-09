"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin, requireUser } from "@/lib/auth";
import { str } from "@/lib/format";
import type { FormState } from "@/actions/auth";

export async function createUser(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const loginId = str(fd, "loginId");
  const name = str(fd, "name");
  const password = str(fd, "password");
  const dept = str(fd, "dept") === "SEOUL" ? "SEOUL" : "CHEONGJU";
  const role = str(fd, "role") === "ADMIN" ? "ADMIN" : "MEMBER";

  if (!loginId || !name) return { error: "아이디와 이름을 입력하세요." };
  if (password.length < 8) return { error: "비밀번호는 8자 이상이어야 합니다." };
  if (await prisma.user.findUnique({ where: { loginId } })) {
    return { error: "이미 사용 중인 아이디입니다." };
  }

  await prisma.user.create({
    data: { loginId, name, dept, role, passwordHash: await bcrypt.hash(password, 10) },
  });
  revalidatePath("/admin/users");
  return { ok: `${name} (${loginId}) 계정을 만들었습니다.` };
}

export async function toggleUserActive(userId: number) {
  const me = await requireAdmin();
  if (me.id === userId) return; // 자기 자신은 비활성화 불가
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  await prisma.user.update({ where: { id: userId }, data: { active: !user.active } });
  revalidatePath("/admin/users");
}

export async function resetPassword(userId: number, _prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const password = str(fd, "password");
  if (password.length < 8) return { error: "8자 이상" };
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: await bcrypt.hash(password, 10) },
  });
  return { ok: "변경됨" };
}

/** 본인 비밀번호 변경 */
export async function changeMyPassword(_prev: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  const current = str(fd, "current");
  const next = str(fd, "next");
  const user = await prisma.user.findUniqueOrThrow({ where: { id: me.id } });
  if (!(await bcrypt.compare(current, user.passwordHash))) {
    return { error: "현재 비밀번호가 올바르지 않습니다." };
  }
  if (next.length < 8) return { error: "새 비밀번호는 8자 이상이어야 합니다." };
  await prisma.user.update({
    where: { id: me.id },
    data: { passwordHash: await bcrypt.hash(next, 10) },
  });
  return { ok: "비밀번호를 변경했습니다." };
}
