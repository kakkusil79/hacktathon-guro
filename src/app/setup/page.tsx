import { redirect } from "next/navigation";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { setupAdmin } from "@/actions/auth";
import { ActionForm } from "@/components/ActionForm";
import { AuthShell } from "@/components/AuthShell";

// 계정이 하나도 없을 때만 열리는 최초 관리자 설정 화면
export default async function SetupPage() {
  await connection(); // 요청 시점에 계정 존재 여부 확인
  if ((await prisma.user.count()) > 0) redirect("/login");

  return (
    <AuthShell title="최초 관리자 계정 만들기">
      <p className="mb-4 text-sm text-gray-600">
        시스템에 계정이 없습니다. 관리자 계정을 만든 뒤, 관리자 메뉴에서 직원 계정을 추가하세요.
      </p>
      <ActionForm action={setupAdmin} submitLabel="관리자 계정 생성" submitClassName="btn-primary w-full py-2.5" className="flex flex-col gap-3">
        <div>
          <label className="label">아이디</label>
          <input name="loginId" className="input" required />
        </div>
        <div>
          <label className="label">이름</label>
          <input name="name" className="input" required />
        </div>
        <div>
          <label className="label">소속</label>
          <select name="dept" className="input" defaultValue="CHEONGJU">
            <option value="CHEONGJU">청주 무역부</option>
            <option value="SEOUL">서울 무역부</option>
          </select>
        </div>
        <div>
          <label className="label">비밀번호 (8자 이상)</label>
          <input name="password" type="password" className="input" minLength={8} required />
        </div>
      </ActionForm>
    </AuthShell>
  );
}
