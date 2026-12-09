"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createSession, destroySession } from "@/lib/auth";
import { str } from "@/lib/format";

export type FormState = { error?: string; ok?: string } | undefined;

export async function login(_prev: FormState, fd: FormData): Promise<FormState> {
  const loginId = str(fd, "loginId");
  const password = str(fd, "password");
  if (!loginId || !password) return { error: "아이디와 비밀번호를 입력하세요." };

  const user = await prisma.user.findUnique({ where: { loginId } });
  const ok = user && user.active && (await bcrypt.compare(password, user.passwordHash));
  if (!ok) return { error: "아이디 또는 비밀번호가 올바르지 않습니다." };

  await createSession(user.id);
  redirect("/");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}

/** 최초 1회: 계정이 하나도 없을 때 관리자 계정 생성 */
export async function setupAdmin(_prev: FormState, fd: FormData): Promise<FormState> {
  if ((await prisma.user.count()) > 0) return { error: "이미 초기 설정이 완료되었습니다." };

  const loginId = str(fd, "loginId");
  const name = str(fd, "name");
  const password = str(fd, "password");
  const dept = str(fd, "dept") === "SEOUL" ? "SEOUL" : "CHEONGJU";
  if (!loginId || !name) return { error: "아이디와 이름을 입력하세요." };
  if (password.length < 8) return { error: "비밀번호는 8자 이상이어야 합니다." };

  const user = await prisma.user.create({
    data: { loginId, name, dept, role: "ADMIN", passwordHash: await bcrypt.hash(password, 10) },
  });
  await createSession(user.id);
  redirect("/");
}
