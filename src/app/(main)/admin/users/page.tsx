import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { createUser, resetPassword, toggleUserActive } from "@/actions/users";
import { DEPT_LABEL } from "@/lib/order";
import { fmtDate } from "@/lib/format";
import { ActionForm } from "@/components/ActionForm";
import { PageTitle } from "@/components/ui";

export default async function UsersPage() {
  const me = await requireAdmin();
  const users = await prisma.user.findMany({ orderBy: [{ dept: "asc" }, { name: "asc" }] });

  return (
    <div className="flex flex-col gap-5">
      <PageTitle title="계정 관리" desc="직원 계정 발급 · 비활성화 · 비밀번호 초기화 (관리자 전용)" color="#0f2a4a" />

      <section className="card">
        <div className="card-head"><h2 className="card-title">신규 계정</h2></div>
        <ActionForm action={createUser} submitLabel="계정 생성" resetOnOk className="p-4">
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
            <div><label className="label">아이디</label><input name="loginId" className="input" required /></div>
            <div><label className="label">이름</label><input name="name" className="input" required /></div>
            <div>
              <label className="label">소속</label>
              <select name="dept" className="input">
                <option value="SEOUL">서울 무역부</option>
                <option value="CHEONGJU">청주 무역부</option>
              </select>
            </div>
            <div>
              <label className="label">권한</label>
              <select name="role" className="input">
                <option value="MEMBER">일반</option>
                <option value="ADMIN">관리자</option>
              </select>
            </div>
            <div><label className="label">초기 비밀번호 (8자 이상)</label><input name="password" type="password" className="input" minLength={8} required /></div>
          </div>
        </ActionForm>
      </section>

      <section className="card overflow-x-auto">
        <table className="table min-w-[860px]">
          <thead>
            <tr>
              <th>아이디</th>
              <th>이름</th>
              <th>소속</th>
              <th>권한</th>
              <th>상태</th>
              <th>생성일</th>
              <th>비밀번호 초기화</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className={u.active ? undefined : "text-gray-400"}>
                <td className="font-semibold">{u.loginId}</td>
                <td>{u.name}</td>
                <td>{DEPT_LABEL[u.dept]}</td>
                <td>{u.role === "ADMIN" ? "관리자" : "일반"}</td>
                <td>{u.active ? <span className="badge bg-green-800 text-white">사용</span> : <span className="badge bg-gray-300 text-gray-700">중지</span>}</td>
                <td>{fmtDate(u.createdAt)}</td>
                <td>
                  <ActionForm action={resetPassword.bind(null, u.id)} submitLabel="변경" submitClassName="btn-outline py-1" resetOnOk className="flex items-center gap-2 [&>div:last-child]:mt-0">
                    <input name="password" type="password" className="input w-40" placeholder="새 비밀번호" minLength={8} required />
                  </ActionForm>
                </td>
                <td>
                  {u.id !== me.id && (
                    <form action={toggleUserActive.bind(null, u.id)}>
                      <button className={u.active ? "btn-danger py-1" : "btn-outline py-1"}>{u.active ? "사용 중지" : "다시 사용"}</button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
