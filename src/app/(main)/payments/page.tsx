import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { fmtDate, fmtMoney, today } from "@/lib/format";
import { PAYMENT_KIND_LABEL, PAYMENT_STATE_BADGE, PAYMENT_STATE_LABEL, paymentState } from "@/lib/order";
import { DdayText, Empty, FilterLinks, PageTitle, StatusBadge } from "@/components/ui";

export default async function PaymentsPage({ searchParams }: PageProps<"/payments">) {
  const sp = await searchParams;
  const f = typeof sp.f === "string" ? sp.f : "open";
  const t = today();

  const payments = await prisma.payment.findMany({
    where: { order: { status: { not: "CANCELLED" } } },
    include: { order: { include: { buyer: true } } },
    orderBy: { dueDate: "asc" },
  });

  const rows = payments.map((p) => ({
    ...p,
    state: paymentState(p, t),
    amountN: p.amount.toNumber(),
    paidN: p.paidAmount.toNumber(),
    currency: p.order.currency,
  }));

  const groups = {
    open: rows.filter((r) => r.state !== "PAID"),
    overdue: rows.filter((r) => r.state === "OVERDUE"),
    advance: rows.filter((r) => r.kind === "ADVANCE" && r.state !== "PAID"),
    paid: rows.filter((r) => r.state === "PAID"),
    all: rows,
  };
  const list = groups[f as keyof typeof groups] ?? groups.open;

  // 통화별 요약
  const summary = new Map<string, { billed: number; paid: number; overdue: number }>();
  for (const r of rows) {
    const s = summary.get(r.currency) ?? { billed: 0, paid: 0, overdue: 0 };
    s.billed += r.amountN;
    s.paid += r.paidN;
    if (r.state === "OVERDUE") s.overdue += r.amountN - r.paidN;
    summary.set(r.currency, s);
  }

  return (
    <div>
      <PageTitle title="입금현황" desc="선수금 · 잔금 입금 확인 및 연체 관리 (청주 무역부)" color="#991b1b" />

      <div className="card mb-5 overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th>통화</th>
              <th className="text-right">청구 합계</th>
              <th className="text-right">입금 합계</th>
              <th className="text-right">미수금</th>
              <th className="text-right">연체 금액</th>
            </tr>
          </thead>
          <tbody>
            {summary.size === 0 && (
              <tr><td colSpan={5} className="text-center text-gray-500">등록된 청구 내역이 없습니다.</td></tr>
            )}
            {[...summary].map(([cur, s]) => (
              <tr key={cur} className="text-base">
                <td className="font-bold">{cur}</td>
                <td className="text-right tabular-nums">{fmtMoney(s.billed, cur)}</td>
                <td className="text-right tabular-nums text-green-800">{fmtMoney(s.paid, cur)}</td>
                <td className="text-right font-bold tabular-nums">{fmtMoney(s.billed - s.paid, cur)}</td>
                <td className="text-right font-extrabold tabular-nums text-red-700">{fmtMoney(s.overdue, cur)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mb-3">
        <FilterLinks
          current={f}
          options={[
            { key: "open", label: "미수 전체", href: "/payments?f=open", count: groups.open.length },
            { key: "overdue", label: "연체", href: "/payments?f=overdue", count: groups.overdue.length },
            { key: "advance", label: "선수금 미입금", href: "/payments?f=advance", count: groups.advance.length },
            { key: "paid", label: "입금완료", href: "/payments?f=paid", count: groups.paid.length },
            { key: "all", label: "전체", href: "/payments?f=all", count: groups.all.length },
          ]}
        />
      </div>

      <div className="card overflow-x-auto">
        {list.length === 0 ? (
          <Empty>해당하는 입금 내역이 없습니다.</Empty>
        ) : (
          <table className="table min-w-[1000px]">
            <thead>
              <tr>
                <th>입금 상태</th>
                <th>구분</th>
                <th>PO 번호</th>
                <th>바이어</th>
                <th>오더 상태</th>
                <th className="text-right">청구액</th>
                <th className="text-right">입금액</th>
                <th className="text-right">잔액</th>
                <th>입금 기한</th>
                <th>입금일</th>
                <th>메모</th>
              </tr>
            </thead>
            <tbody>
              {list.map((r) => (
                <tr key={r.id} className={r.state === "OVERDUE" ? "bg-red-50" : undefined}>
                  <td><span className={`badge ${PAYMENT_STATE_BADGE[r.state]}`}>{PAYMENT_STATE_LABEL[r.state]}</span></td>
                  <td className="font-semibold">{PAYMENT_KIND_LABEL[r.kind]}</td>
                  <td>
                    <Link href={`/orders/${r.orderId}`} className="font-bold text-blue-800 hover:underline">{r.order.poNo}</Link>
                  </td>
                  <td>{r.order.buyer.name}</td>
                  <td><StatusBadge status={r.order.status} /></td>
                  <td className="text-right tabular-nums">{fmtMoney(r.amountN, r.currency)}</td>
                  <td className="text-right tabular-nums">{fmtMoney(r.paidN, r.currency)}</td>
                  <td className="text-right font-bold tabular-nums">{fmtMoney(r.amountN - r.paidN, r.currency)}</td>
                  <td className="whitespace-nowrap">
                    {fmtDate(r.dueDate)}
                    {r.state !== "PAID" && <DdayText date={r.dueDate} warnDays={3} />}
                  </td>
                  <td className="whitespace-nowrap">{fmtDate(r.paidDate)}</td>
                  <td className="max-w-[160px] truncate text-xs text-gray-600">{r.memo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
