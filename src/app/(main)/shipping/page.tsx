import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { fmtDate, fmtNum } from "@/lib/format";
import { orderQty } from "@/lib/order";
import { DdayText, Empty, FilterLinks, PageTitle, StatCard, StatusBadge } from "@/components/ui";

const DOC_KEYS = ["docInvoice", "docPackingList", "docExportDecl", "docOrigin", "docChamber", "docBL"] as const;

export default async function ShippingPage({ searchParams }: PageProps<"/shipping">) {
  const sp = await searchParams;
  const f = typeof sp.f === "string" ? sp.f : "ready";

  const orders = await prisma.order.findMany({
    where: { status: { in: ["PRODUCED", "SHIPPED", "CLOSED"] } },
    include: { buyer: true, items: true, shipment: true },
    orderBy: [{ confirmedDate: { sort: "asc", nulls: "last" } }, { id: "asc" }],
  });

  const docCount = (o: (typeof orders)[number]) =>
    o.shipment ? DOC_KEYS.filter((k) => o.shipment![k]).length : 0;

  const groups = {
    ready: orders.filter((o) => o.status === "PRODUCED"),
    shipped: orders.filter((o) => o.status !== "PRODUCED"),
    docs: orders.filter((o) => docCount(o) < DOC_KEYS.length),
    all: orders,
  };
  const list = groups[f as keyof typeof groups] ?? groups.ready;

  return (
    <div>
      <PageTitle title="출고 · 선적" desc="생산 완료 후 출고 · 선적 · 수출 서류 진행 (청주 무역부)" color="#c2410c" />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard label="출고 대기" value={groups.ready.length} sub="생산완료 · 미출고" color="#c2410c" href="/shipping?f=ready" />
        <StatCard label="출고 완료" value={groups.shipped.length} color="#334155" href="/shipping?f=shipped" />
        <StatCard label="서류 미완료" value={groups.docs.length} sub="6종 서류 중 미체크 항목 있음" color="#991b1b" href="/shipping?f=docs" />
      </div>

      <div className="mb-3">
        <FilterLinks
          current={f}
          options={[
            { key: "ready", label: "출고 대기", href: "/shipping?f=ready", count: groups.ready.length },
            { key: "shipped", label: "출고 완료", href: "/shipping?f=shipped", count: groups.shipped.length },
            { key: "docs", label: "서류 미완료", href: "/shipping?f=docs", count: groups.docs.length },
            { key: "all", label: "전체", href: "/shipping?f=all", count: groups.all.length },
          ]}
        />
      </div>

      <div className="card overflow-x-auto">
        {list.length === 0 ? (
          <Empty>해당하는 오더가 없습니다.</Empty>
        ) : (
          <table className="table min-w-[1100px]">
            <thead>
              <tr>
                <th>상태</th>
                <th>PO 번호</th>
                <th>바이어</th>
                <th className="text-right">수량</th>
                <th>선적조건</th>
                <th>확정 납기</th>
                <th>출고일</th>
                <th>ETD / ETA</th>
                <th>구간</th>
                <th>B/L</th>
                <th>서류</th>
              </tr>
            </thead>
            <tbody>
              {list.map((o) => {
                const s = o.shipment;
                const docs = docCount(o);
                return (
                  <tr key={o.id}>
                    <td><StatusBadge status={o.status} /></td>
                    <td>
                      <Link href={`/orders/${o.id}`} className="font-bold text-blue-800 hover:underline">{o.poNo}</Link>
                    </td>
                    <td>{o.buyer.name}</td>
                    <td className="text-right tabular-nums">{fmtNum(orderQty(o.items))}</td>
                    <td className="text-xs">{o.incoterms}</td>
                    <td className="whitespace-nowrap">
                      {fmtDate(o.confirmedDate)}
                      {o.status === "PRODUCED" && <DdayText date={o.confirmedDate} />}
                    </td>
                    <td className="whitespace-nowrap">{fmtDate(s?.releaseDate)}</td>
                    <td className="text-xs whitespace-nowrap">
                      {fmtDate(s?.etd)}
                      <br />
                      {fmtDate(s?.eta)}
                    </td>
                    <td className="text-xs">
                      {s?.portLoading || s?.portDischarge ? `${s?.portLoading ?? "?"} → ${s?.portDischarge ?? "?"}` : "-"}
                    </td>
                    <td className="text-xs">{s?.blNo ?? "-"}</td>
                    <td>
                      <span className={`badge ${docs === DOC_KEYS.length ? "bg-green-800 text-white" : "bg-gray-200 text-gray-800"}`}>
                        {docs}/{DOC_KEYS.length}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
