import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { makeSampleData, removeSampleData } from "@/actions/sample";
import { ActionForm } from "@/components/ActionForm";
import { PageTitle } from "@/components/ui";

export default async function SampleDataPage() {
  await requireAdmin();
  const [sample, real, users] = await Promise.all([
    prisma.order.count({ where: { isSample: true } }),
    prisma.order.count({ where: { isSample: false } }),
    prisma.user.groupBy({ by: ["dept"], where: { active: true }, _count: true }),
  ]);
  const seoul = users.find((u) => u.dept === "SEOUL")?._count ?? 0;
  const cheongju = users.find((u) => u.dept === "CHEONGJU")?._count ?? 0;

  return (
    <div className="max-w-3xl">
      <PageTitle
        title="샘플 데이터"
        desc="화면 확인·시연용 데모 오더를 만들거나 지웁니다. (관리자 전용)"
        color="#0f2a4a"
        actions={<Link href="/admin/users" className="btn-outline">계정 관리</Link>}
      />

      <section className="card mb-5">
        <div className="grid grid-cols-2 divide-x divide-gray-200 text-center">
          <div className="p-4">
            <p className="text-sm font-bold text-gray-600">샘플 오더</p>
            <p className="text-3xl font-extrabold text-blue-800">{sample}</p>
          </div>
          <div className="p-4">
            <p className="text-sm font-bold text-gray-600">실제 오더</p>
            <p className="text-3xl font-extrabold text-gray-900">{real}</p>
          </div>
        </div>
      </section>

      <section className="card mb-5">
        <div className="card-head"><h2 className="card-title">샘플 데이터 만들기</h2></div>
        <div className="p-4 text-sm text-gray-700">
          <ul className="mb-2 list-disc space-y-1 pl-5">
            <li>바이어 10곳, 오더 28건 (PO 접수 4 · PI 발행 4 · 생산중 5 · 생산완료 4 · 출고완료 5 · 종결 5 · 취소 1)</li>
            <li>생산 지연, 납기 임박, 서류 미완료, 선수금 지연, 잔금 연체·부분입금 사례 포함</li>
            <li>날짜는 오늘 기준으로 계산되고, 서울↔청주 업무 소통 내역도 함께 만들어집니다.</li>
            <li>
              담당자는 현재 활성 계정에서 지정됩니다 (서울 {seoul}명 · 청주 {cheongju}명).
              {(seoul === 0 || cheongju === 0) && (
                <b className="text-orange-700"> 한쪽 부서 계정이 없으면 다른 부서 계정이 대신 지정됩니다.</b>
              )}
            </li>
          </ul>
          <ActionForm action={makeSampleData} submitLabel="샘플 데이터 만들기">
            <span />
          </ActionForm>
        </div>
      </section>

      <section className="card">
        <div className="card-head"><h2 className="card-title">샘플 데이터 삭제</h2></div>
        <div className="p-4 text-sm text-gray-700">
          <p>샘플로 만든 오더(와 관련 생산·출고·입금·소통 내역)만 삭제합니다. 실제로 입력한 오더는 지워지지 않습니다.</p>
          <ActionForm action={removeSampleData} submitLabel="샘플 데이터 삭제" submitClassName="btn-danger">
            <span />
          </ActionForm>
        </div>
      </section>
    </div>
  );
}
