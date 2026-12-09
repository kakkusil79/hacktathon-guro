import Link from "next/link";
import { prisma } from "@/lib/prisma";
import type { OrderStatus, Prisma } from "@/generated/prisma/client";
import { fmtDate, fmtMoney, fmtNum } from "@/lib/format";
import { STATUS_FLOW, STATUS_LABEL, orderQty, orderTotal } from "@/lib/order";
import { DdayText, Empty, FilterLinks, PageTitle, StatusBadge } from "@/components/ui";

const ACTIVE: OrderStatus[] = ["PO_RECEIVED", "PI_ISSUED", "IN_PRODUCTION", "PRODUCED", "SHIPPED"];

export default async function OrdersPage({ searchParams }: PageProps<"/orders">) {
  const sp = await searchParams;
  const status = typeof sp.status === "string" ? sp.status : "all";
  const q = typeof sp.q === "string" ? sp.q.trim() : "";

  const where: Prisma.OrderWhereInput = {};
  if (status === "active") where.status = { in: ACTIVE };
  else if (status === "CANCELLED" || STATUS_FLOW.includes(status as OrderStatus)) {
    where.status = status as OrderStatus;
  }
  if (q) {
    where.OR = [
      { poNo: { contains: q, mode: "insensitive" } },
      { piNo: { contains: q, mode: "insensitive" } },
      { buyer: { name: { contains: q, mode: "insensitive" } } },
      { items: { some: { productName: { contains: q, mode: "insensitive" } } } },
    ];
  }

  const [orders, counts] = await Promise.all([
    prisma.order.findMany({
      where,
      include: { buyer: true, salesRep: true, items: true },
      orderBy: [{ poDate: "desc" }, { id: "desc" }],
    }),
    prisma.order.groupBy({ by: ["status"], _count: true }),
  ]);

  const c = (s: string) => counts.find((x) => x.status === s)?._count ?? 0;
  const qs = (s: string) => `/orders?status=${s}${q ? `&q=${encodeURIComponent(q)}` : ""}`;
  const filters = [
    { key: "all", label: "전체", href: qs("all"), count: counts.reduce((s, x) => s + x._count, 0) },
    { key: "active", label: "진행중", href: qs("active"), count: ACTIVE.reduce((s, x) => s + c(x), 0) },
    ...STATUS_FLOW.map((s) => ({ key: s, label: STATUS_LABEL[s], href: qs(s), count: c(s) })),
    { key: "CANCELLED", label: "취소", href: qs("CANCELLED"), count: c("CANCELLED") },
  ];

  return (
    <div>
      <PageTitle
        title="오더현황"
        desc="바이어 PO 접수부터 입금 종결까지 전체 오더"
        color="#1e40af"
        actions={
          <Link href="/orders/new" className="btn-primary px-5 py-2 text-base">
            + 신규 PO 등록
          </Link>
        }
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <FilterLinks options={filters} current={status} />
        <form className="flex gap-2">
          <input type="hidden" name="status" value={status} />
          <input name="q" defaultValue={q} placeholder="PO/PI 번호, 바이어, 제품명" className="input w-64" />
          <button className="btn-outline">검색</button>
        </form>
      </div>

      <div className="card overflow-x-auto">
        {orders.length === 0 ? (
          <Empty>조건에 맞는 오더가 없습니다.</Empty>
        ) : (
          <table className="table min-w-[1100px]">
            <thead>
              <tr>
                <th>상태</th>
                <th>PO 번호</th>
                <th>PO 일자</th>
                <th>바이어</th>
                <th>서울 담당</th>
                <th>제품</th>
                <th className="text-right">수량</th>
                <th className="text-right">금액</th>
                <th>결제 / 선적조건</th>
                <th>확정 납기</th>
                <th>PI 번호</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td>
                    <StatusBadge status={o.status} />
                  </td>
                  <td>
                    <Link href={`/orders/${o.id}`} className="font-bold whitespace-nowrap text-blue-800 hover:underline">
                      {o.poNo}
                    </Link>
                    {o.isSample && <span className="badge ml-1 border border-gray-300 bg-white text-[10px] font-semibold text-gray-500">샘플</span>}
                  </td>
                  <td className="whitespace-nowrap">{fmtDate(o.poDate)}</td>
                  <td>
                    {o.buyer.name}
                    <span className="ml-1 text-xs text-gray-500">{o.buyer.country}</span>
                  </td>
                  <td className="whitespace-nowrap">{o.salesRep.name}</td>
                  <td className="max-w-[200px] truncate">
                    {o.items[0]?.productName}
                    {o.items.length > 1 && <span className="text-gray-500"> 외 {o.items.length - 1}건</span>}
                  </td>
                  <td className="text-right tabular-nums">{fmtNum(orderQty(o.items))}</td>
                  <td className="text-right font-semibold whitespace-nowrap tabular-nums">
                    {fmtMoney(orderTotal(o.items), o.currency)}
                  </td>
                  <td className="text-xs text-gray-600">
                    {o.paymentTerms}
                    <br />
                    {o.incoterms}
                  </td>
                  <td className="whitespace-nowrap">
                    {fmtDate(o.confirmedDate)}
                    {o.status !== "SHIPPED" && o.status !== "CLOSED" && o.status !== "CANCELLED" && (
                      <DdayText date={o.confirmedDate} />
                    )}
                  </td>
                  <td className="whitespace-nowrap">{o.piNo ?? <span className="text-gray-400">미발행</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
