import { requireUser } from "@/lib/auth";
import { changeMyPassword } from "@/actions/users";
import { DEPT_LABEL } from "@/lib/order";
import { ActionForm } from "@/components/ActionForm";
import { PageTitle } from "@/components/ui";

export default async function AccountPage() {
  const me = await requireUser();
  return (
    <div className="max-w-lg">
      <PageTitle title="내 정보" color="#0f2a4a" />
      <section className="card mb-5 p-4 text-sm">
        <p><b>아이디</b> {me.loginId}</p>
        <p><b>이름</b> {me.name}</p>
        <p><b>소속</b> {DEPT_LABEL[me.dept]}</p>
      </section>
      <section className="card">
        <div className="card-head"><h2 className="card-title">비밀번호 변경</h2></div>
        <ActionForm action={changeMyPassword} submitLabel="변경" resetOnOk className="flex flex-col gap-3 p-4">
          <div><label className="label">현재 비밀번호</label><input name="current" type="password" className="input" required /></div>
          <div><label className="label">새 비밀번호 (8자 이상)</label><input name="next" type="password" className="input" minLength={8} required /></div>
        </ActionForm>
      </section>
    </div>
  );
}
