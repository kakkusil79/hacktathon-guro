import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { fmtDate, fmtDateTime, fmtMoney, today } from "@/lib/format";
import { STATUS_FLOW, STATUS_LABEL, DEPT_LABEL, paymentState } from "@/lib/order";
import { DdayText, Empty, PageTitle, StatCard, StatusBadge } from "@/components/ui";

export default async function DashboardPage() {
  const t = today();
  const in14 = new Date(t.getTime() + 14 * 86_400_000);

  const [statusCounts, delayed, dueSoon, payments, comments] = await Promise.all([
    prisma.order.groupBy({ by: ["status"], _count: true }),
    prisma.order.count({
      where: { status: "IN_PRODUCTION", productionDueAt: { lt: t }, producedAt: null },
    }),
    prisma.order.findMany({
      where: {
        status: { in: ["PI_ISSUED", "IN_PRODUCTION", "PRODUCED"] },
        confirmedDate: { lte: in14 },
      },
      include: { buyer: true },
      orderBy: { confirmedDate: "asc" },
      take: 8,
    }),
    prisma.payment.findMany({ include: { order: { select: { currency: true, status: true } } } }),
    prisma.comment.findMany({
      include: { author: true, order: { select: { id: true, poNo: true, buyer: { select: { name: true } } } } },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
  ]);

  const count = (s: string) => statusCounts.find((c) => c.status === s)?._count ?? 0;
  const active = count("PO_RECEIVED") + count("PI_ISSUED") + count("IN_PRODUCTION") + count("PRODUCED") + count("SHIPPED");

  // 미수금 / 연체 (통화별 합계)
  const outstanding = new Map<string, number>();
  let overdueCount = 0;
  for (const p of payments) {
    if (p.order.status === "CANCELLED") continue;
    const remain = p.amount.toNumber() - p.paidAmount.toNumber();
    if (remain <= 0) continue;
    outstanding.set(p.order.currency, (outstanding.get(p.order.currency) ?? 0) + remain);
    if (paymentState(p, t) === "OVERDUE") overdueCount++;
  }
  const outstandingText = [...outstanding].map(([c, v]) => fmtMoney(v, c)).join(" / ") || "없음";

  return (
    <div className="flex flex-col gap-6">
      <PageTitle title="대시보드" desc={`${fmtDate(t)} 기준 업무 현황`} color="#334155" />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <StatCard label="진행중 오더" value={active} sub="PO 접수 ~ 출고" color="#1e40af" href="/orders?status=active" />
        <StatCard label="PI 미발행" value={count("PO_RECEIVED")} sub="서울 PI 발행 대기" color="#475569" href="/orders?status=PO_RECEIVED" />
        <StatCard label="생산 지연" value={delayed} sub="완료 예정일 경과" color="#166534" href="/production?f=delayed" />
        <StatCard label="출고 대기" value={count("PRODUCED")} sub="생산완료 · 미출고" color="#c2410c" href="/shipping?f=ready" />
        <StatCard label="입금 연체" value={overdueCount} sub={`미수금 ${outstandingText}`} color="#991b1b" href="/payments?f=overdue" />
      </div>

      {/* 진행 단계별 건수 */}
      <section className="card">
        <div className="card-head">
          <h2 className="card-title">오더 진행 단계</h2>
        </div>
        <div className="grid grid-cols-3 divide-x divide-gray-200 md:grid-cols-6">
          {STATUS_FLOW.map((s, i) => (
            <Link key={s} href={`/orders?status=${s}`} className="px-3 py-4 text-center hover:bg-gray-50">
              <p className="text-xs font-bold text-gray-500">
                {i + 1}. {STATUS_LABEL[s]}
              </p>
              <p className="mt-1 text-2xl font-extrabold tabular-nums text-gray-900">{count(s)}</p>
            </Link>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card">
          <div className="card-head">
            <h2 className="card-title">납기 임박 (14일 이내 · 미출고)</h2>
            <Link href="/production" className="text-sm font-semibold text-blue-800 hover:underline">
              생산현황 →
            </Link>
          </div>
          {dueSoon.length === 0 ? (
            <Empty>14일 이내 납기 오더가 없습니다.</Empty>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>PO 번호</th>
                  <th>바이어</th>
                  <th>상태</th>
                  <th>확정 납기</th>
                </tr>
              </thead>
              <tbody>
                {dueSoon.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <Link href={`/orders/${o.id}`} className="font-bold text-blue-800 hover:underline">
                        {o.poNo}
                      </Link>
                    </td>
                    <td>{o.buyer.name}</td>
                    <td>
                      <StatusBadge status={o.status} />
                    </td>
                    <td className="whitespace-nowrap">
                      {fmtDate(o.confirmedDate)}
                      <DdayText date={o.confirmedDate} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="card">
          <div className="card-head">
            <h2 className="card-title">최근 업무 소통</h2>
          </div>
          {comments.length === 0 ? (
            <Empty>최근 소통 내역이 없습니다.</Empty>
          ) : (
            <ul className="divide-y divide-gray-200">
              {comments.map((c) => (
                <li key={c.id}>
                  <Link href={`/orders/${c.order.id}#comments`} className="block px-4 py-2.5 hover:bg-gray-50">
                    <div className="flex items-center justify-between gap-2 text-xs text-gray-500">
                      <span>
                        <b className="text-gray-800">{c.order.poNo}</b> · {c.order.buyer.name}
                      </span>
                      <span>{fmtDateTime(c.createdAt)}</span>
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-sm">
                      <b className={c.author.dept === "SEOUL" ? "text-blue-800" : "text-green-800"}>
                        [{DEPT_LABEL[c.author.dept].slice(0, 2)}] {c.author.name}
                      </b>{" "}
                      {c.body}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
