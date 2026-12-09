import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { login } from "@/actions/auth";
import { ActionForm } from "@/components/ActionForm";
import { AuthShell } from "@/components/AuthShell";

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/");
  if ((await prisma.user.count()) === 0) redirect("/setup");

  return (
    <AuthShell title="로그인">
      <ActionForm action={login} submitLabel="로그인" submitClassName="btn-primary w-full py-2.5 text-base" className="flex flex-col gap-4">
        <div>
          <label className="label" htmlFor="loginId">아이디</label>
          <input id="loginId" name="loginId" className="input py-2" autoComplete="username" autoFocus required />
        </div>
        <div>
          <label className="label" htmlFor="password">비밀번호</label>
          <input id="password" name="password" type="password" className="input py-2" autoComplete="current-password" required />
        </div>
      </ActionForm>
      <p className="mt-6 text-xs text-gray-500">계정 발급·비밀번호 초기화는 시스템 관리자에게 문의하세요.</p>
    </AuthShell>
  );
}
