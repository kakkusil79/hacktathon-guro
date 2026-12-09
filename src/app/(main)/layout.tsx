import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { logout } from "@/actions/auth";
import { DEPT_LABEL } from "@/lib/order";
import { MainTabs } from "@/components/MainTabs";

export default async function MainLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="no-print bg-brand text-white">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-4 py-3">
          <Link href="/" className="flex items-baseline gap-3">
            <span className="text-2xl font-black tracking-tight">TradeLink</span>
            <span className="hidden text-sm text-blue-200 sm:inline">서울–청주 무역부 통합관리</span>
          </Link>
          <div className="flex items-center gap-4 text-sm">
            <span>
              <span className="mr-2 rounded bg-white/15 px-2 py-0.5 text-xs font-bold">
                {DEPT_LABEL[user.dept]}
              </span>
              <b>{user.name}</b>
            </span>
            {user.role === "ADMIN" && (
              <>
                <Link href="/admin/users" className="text-blue-100 hover:text-white hover:underline">
                  계정관리
                </Link>
                <Link href="/admin/sample" className="text-blue-100 hover:text-white hover:underline">
                  샘플 데이터
                </Link>
              </>
            )}
            <Link href="/account" className="text-blue-100 hover:text-white hover:underline">
              내 정보
            </Link>
            <form action={logout}>
              <button className="cursor-pointer rounded border border-white/40 px-2.5 py-1 text-xs font-semibold hover:bg-white/10">
                로그아웃
              </button>
            </form>
          </div>
        </div>
      </header>
      <MainTabs />
      <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6">{children}</main>
    </div>
  );
}
