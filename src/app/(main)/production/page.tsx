import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { fmtDate, fmtNum, today } from "@/lib/format";
import { orderQty } from "@/lib/order";
import { DdayText, Empty, FilterLinks, PageTitle, StatCard, StatusBadge } from "@/components/ui";

export default async function ProductionPage({ searchParams }: PageProps<"/production">) {
  const sp = await searchParams;
  const f = typeof sp.f === "string" ? sp.f : "all";
  const t = today();

  const orders = await prisma.order.findMany({
    where: { status: { in: ["PI_ISSUED", "IN_PRODUCTION", "PRODUCED"] } },
    include: { buyer: true, items: true },
    orderBy: [{ confirmedDate: { sort: "asc", nulls: "last" } }, { id: "asc" }],
  });

  const isDelayed = (o: (typeof orders)[number]) =>
    o.status === "IN_PRODUCTION" && !!o.productionDueAt && o.productionDueAt < t;

  const groups = {
    all: orders,
    waiting: orders.filter((o) => o.status === "PI_ISSUED"),
    inprod: orders.filter((o) => o.status === "IN_PRODUCTION"),
    delayed: orders.filter(isDelayed),
    done: orders.filter((o) => o.status === "PRODUCED"),
  };
  const list = groups[f as keyof typeof groups] ?? orders;

  return (
    <div>
      <PageTitle title="생산현황" desc="PI 발행 후 생산관리 ERP 등록 · 생산 완료까지 (청주 무역부)" color="#166534" />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="생산 등록 대기" value={groups.waiting.length} sub="PI 발행 · 미등록" color="#475569" href="/production?f=waiting" />
        <StatCard label="생산중" value={groups.inprod.length} color="#166534" href="/production?f=inprod" />
        <StatCard label="생산 지연" value={groups.delayed.length} sub="완료 예정일 경과" color="#b91c1c" href="/production?f=delayed" />
        <StatCard label="생산완료 · 출고대기" value={groups.done.length} color="#0f766e" href="/production?f=done" />
      </div>

      <div className="mb-3">
        <FilterLinks
          current={f}
          options={[
            { key: "all", label: "전체", href: "/production", count: groups.all.length },
            { key: "waiting", label: "등록 대기", href: "/production?f=waiting", count: groups.waiting.length },
            { key: "inprod", label: "생산중", href: "/production?f=inprod", count: groups.inprod.length },
            { key: "delayed", label: "지연", href: "/production?f=delayed", count: groups.delayed.length },
            { key: "done", label: "생산완료", href: "/production?f=done", count: groups.done.length },
          ]}
        />
      </div>

      <div className="card overflow-x-auto">
        {list.length === 0 ? (
          <Empty>해당하는 오더가 없습니다.</Empty>
        ) : (
          <table className="table min-w-[1000px]">
            <thead>
              <tr>
                <th>상태</th>
                <th>PO 번호</th>
                <th>바이어</th>
                <th>제품</th>
                <th className="text-right">수량</th>
                <th>생산 등록번호</th>
                <th>등록일</th>
                <th>완료 예정일</th>
                <th>완료일</th>
                <th>확정 납기</th>
              </tr>
            </thead>
            <tbody>
              {list.map((o) => (
                <tr key={o.id} className={isDelayed(o) ? "bg-red-50" : undefined}>
                  <td>
                    <StatusBadge status={o.status} />
                    {isDelayed(o) && <span className="badge ml-1 bg-red-700 text-white">지연</span>}
                  </td>
                  <td>
                    <Link href={`/orders/${o.id}`} className="font-bold text-blue-800 hover:underline">{o.poNo}</Link>
                  </td>
                  <td>{o.buyer.name}</td>
                  <td className="max-w-[200px] truncate">
                    {o.items[0]?.productName}
                    {o.items.length > 1 && <span className="text-gray-500"> 외 {o.items.length - 1}건</span>}
                  </td>
                  <td className="text-right tabular-nums">{fmtNum(orderQty(o.items))}</td>
                  <td>{o.productionNo ?? <span className="font-semibold text-orange-700">미등록</span>}</td>
                  <td className="whitespace-nowrap">{fmtDate(o.productionRegAt)}</td>
                  <td className="whitespace-nowrap">
                    {fmtDate(o.productionDueAt)}
                    {!o.producedAt && <DdayText date={o.productionDueAt} />}
                  </td>
                  <td className="whitespace-nowrap">{fmtDate(o.producedAt)}</td>
                  <td className="whitespace-nowrap">
                    {fmtDate(o.confirmedDate)}
                    <DdayText date={o.confirmedDate} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
