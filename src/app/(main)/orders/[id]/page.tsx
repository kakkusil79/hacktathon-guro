import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { prisma } from "@/lib/prisma";
import {
  addComment,
  addPayment,
  deletePayment,
  issuePI,
  recordPayment,
  setCancelled,
  updateProduction,
  updateShipment,
} from "@/actions/orders";
import { dateInput, fmtDate, fmtDateTime, fmtMoney, fmtNum, today } from "@/lib/format";
import {
  DEPT_LABEL,
  PAYMENT_KIND_LABEL,
  PAYMENT_STATE_BADGE,
  PAYMENT_STATE_LABEL,
  STATUS_FLOW,
  STATUS_LABEL,
  itemAmount,
  orderQty,
  orderTotal,
  paymentState,
} from "@/lib/order";
import { ActionForm } from "@/components/ActionForm";
import { DdayText, StatusBadge } from "@/components/ui";

const DOCS = [
  ["docInvoice", "상업송장 (C/I)"],
  ["docPackingList", "패킹리스트 (P/L)"],
  ["docExportDecl", "수출신고필증"],
  ["docOrigin", "원산지증명서 (C/O)"],
  ["docChamber", "상공회의소 등록/인증"],
  ["docBL", "B/L"],
] as const;

export default async function OrderDetailPage({ params }: PageProps<"/orders/[id]">) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      buyer: true,
      salesRep: true,
      items: { orderBy: { id: "asc" } },
      shipment: true,
      payments: { orderBy: { dueDate: "asc" } },
      comments: { include: { author: true }, orderBy: { createdAt: "asc" } },
    },
  });
  if (!order) notFound();

  const t = today();
  const total = orderTotal(order.items);
  const paidTotal = order.payments.reduce((s, p) => s + p.paidAmount.toNumber(), 0);
  const billed = order.payments.reduce((s, p) => s + p.amount.toNumber(), 0);
  const sh = order.shipment;
  const cancelled = order.status === "CANCELLED";
  const stepIdx = STATUS_FLOW.indexOf(order.status);
  const defaultPiNo = `PI-${fmtDate(t).replace(/-/g, "")}-${String(order.id).padStart(3, "0")}`;

  return (
    <div>
      {/* 제목 */}
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="border-l-[6px] border-blue-800 pl-3">
          <p className="text-sm font-semibold text-gray-500">
            <Link href="/orders" className="hover:underline">오더현황</Link> › 오더 상세
          </p>
          <h1 className="flex items-center gap-3 text-2xl font-extrabold text-gray-900">
            {order.poNo}
            <StatusBadge status={order.status} />
          </h1>
          <p className="text-sm text-gray-600">
            {order.buyer.name} ({order.buyer.country}) · 서울 담당 {order.salesRep.name} · 총액{" "}
            <b>{fmtMoney(total, order.currency)}</b>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {order.piNo && (
            <Link href={`/orders/${id}/pi`} className="btn-primary">PI 문서 보기/인쇄</Link>
          )}
          <Link href={`/orders/${id}/edit`} className="btn-outline">PO 수정</Link>
          <form action={setCancelled.bind(null, id, !cancelled)}>
            <button className={cancelled ? "btn-outline" : "btn-danger"}>
              {cancelled ? "취소 해제" : "오더 취소"}
            </button>
          </form>
        </div>
      </div>

      {/* 진행 단계 */}
      {!cancelled && (
        <ol className="card mb-5 grid grid-cols-3 overflow-hidden md:grid-cols-6">
          {STATUS_FLOW.map((s, i) => {
            const done = i <= stepIdx;
            return (
              <li
                key={s}
                className={`border-r border-gray-200 px-3 py-2.5 text-center text-sm font-bold last:border-r-0 ${
                  i === stepIdx ? "bg-blue-800 text-white" : done ? "bg-blue-50 text-blue-900" : "text-gray-400"
                }`}
              >
                {i + 1}. {STATUS_LABEL[s]}
              </li>
            );
          })}
        </ol>
      )}

      <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
        <div className="flex flex-col gap-5">
          {/* 1. PO */}
          <Section no={1} title="바이어 PO" dept="SEOUL">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 p-4 text-sm md:grid-cols-4">
              <Field label="PO 번호" value={order.poNo} />
              <Field label="PO 일자" value={fmtDate(order.poDate)} />
              <Field label="바이어" value={`${order.buyer.name} (${order.buyer.country})`} />
              <Field label="서울 담당" value={order.salesRep.name} />
              <Field label="결제조건" value={order.paymentTerms} />
              <Field label="선적조건" value={order.incoterms} />
              <Field label="바이어 요청 납기" value={fmtDate(order.requestedEta)} />
              <Field label="통화" value={order.currency} />
              <div className="col-span-2 md:col-span-4">
                <Field label="기타 요구사항" value={order.requirements || "-"} />
              </div>
            </dl>
            <div className="overflow-x-auto border-t border-gray-200">
              <table className="table">
                <thead>
                  <tr>
                    <th>No</th>
                    <th>제품명</th>
                    <th>규격/사양</th>
                    <th className="text-right">수량</th>
                    <th className="text-right">단가</th>
                    <th className="text-right">금액</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((it, i) => (
                    <tr key={it.id}>
                      <td>{i + 1}</td>
                      <td className="font-semibold">{it.productName}</td>
                      <td className="text-gray-600">{it.spec}</td>
                      <td className="text-right tabular-nums">{fmtNum(it.quantity)} {it.unit}</td>
                      <td className="text-right tabular-nums">{it.unitPrice.toNumber().toFixed(2)}</td>
                      <td className="text-right font-semibold tabular-nums">{fmtMoney(itemAmount(it), order.currency)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-gray-50 font-extrabold">
                    <td colSpan={3} className="px-3 py-2">합계</td>
                    <td className="px-3 py-2 text-right tabular-nums">{fmtNum(orderQty(order.items))}</td>
                    <td />
                    <td className="px-3 py-2 text-right tabular-nums">{fmtMoney(total, order.currency)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </Section>

          {/* 2. PI */}
          <Section no={2} title="납기 협의 · PI 발행" dept="SEOUL" done={!!order.piNo}>
            <ActionForm action={issuePI.bind(null, id)} submitLabel={order.piNo ? "PI 정보 수정" : "PI 발행"} className="p-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="label">PI 번호 *</label>
                  <input name="piNo" className="input" defaultValue={order.piNo ?? defaultPiNo} />
                </div>
                <div>
                  <label className="label">PI 일자 *</label>
                  <input name="piDate" type="date" className="input" defaultValue={dateInput(order.piDate ?? t)} />
                </div>
                <div>
                  <label className="label">확정 납기 (청주 협의)</label>
                  <input name="confirmedDate" type="date" className="input" defaultValue={dateInput(order.confirmedDate)} />
                </div>
              </div>
            </ActionForm>
          </Section>

          {/* 3. 생산 */}
          <Section no={3} title="생산 등록 (생산관리 ERP)" dept="CHEONGJU" done={!!order.producedAt}>
            <ActionForm action={updateProduction.bind(null, id)} className="p-4">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="label">생산 등록번호</label>
                  <input name="productionNo" className="input" defaultValue={order.productionNo ?? ""} placeholder="생산관리 ERP 번호" />
                </div>
                <div>
                  <label className="label">생산 등록일</label>
                  <input name="productionRegAt" type="date" className="input" defaultValue={dateInput(order.productionRegAt)} />
                </div>
                <div>
                  <label className="label">
                    생산 완료 예정일
                    {!order.producedAt && <DdayText date={order.productionDueAt} />}
                  </label>
                  <input name="productionDueAt" type="date" className="input" defaultValue={dateInput(order.productionDueAt)} />
                </div>
                <div>
                  <label className="label">생산 완료일</label>
                  <input name="producedAt" type="date" className="input" defaultValue={dateInput(order.producedAt)} />
                </div>
              </div>
            </ActionForm>
          </Section>

          {/* 4. 출고/선적 */}
          <Section no={4} title="출고 · 선적 · 서류" dept="CHEONGJU" done={!!sh?.releaseDate}>
            <ActionForm action={updateShipment.bind(null, id)} className="p-4">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <TextIn name="forwarder" label="포워더" v={sh?.forwarder} />
                <TextIn name="vessel" label="선명/항차 (편명)" v={sh?.vessel} />
                <TextIn name="portLoading" label="선적항" v={sh?.portLoading} />
                <TextIn name="portDischarge" label="도착항" v={sh?.portDischarge} />
                <DateIn name="releaseDate" label="출고일 (입력 시 출고완료)" v={sh?.releaseDate} />
                <DateIn name="etd" label="ETD" v={sh?.etd} />
                <DateIn name="eta" label="ETA" v={sh?.eta} />
                <TextIn name="blNo" label="B/L 번호" v={sh?.blNo} />
                <TextIn name="invoiceNo" label="Invoice 번호" v={sh?.invoiceNo} />
              </div>
              <fieldset className="mt-4 rounded border border-gray-300 p-3">
                <legend className="px-1 text-xs font-bold text-gray-600">수출 서류 체크리스트</legend>
                <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
                  {DOCS.map(([key, label]) => (
                    <label key={key} className="flex items-center gap-2 text-sm">
                      <input type="checkbox" name={key} defaultChecked={!!sh?.[key]} className="h-4 w-4 accent-orange-700" />
                      {label}
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="mt-4">
                <label className="label">메모</label>
                <textarea name="memo" rows={2} className="input" defaultValue={sh?.memo ?? ""} />
              </div>
            </ActionForm>
          </Section>

          {/* 5. 입금 */}
          <Section no={5} title="입금 관리" dept="CHEONGJU" done={order.status === "CLOSED"}>
            <div className="grid grid-cols-3 divide-x divide-gray-200 border-b border-gray-200 text-center">
              <Sum label="오더 총액" v={fmtMoney(total, order.currency)} />
              <Sum label="청구 합계" v={fmtMoney(billed, order.currency)} />
              <Sum label="입금 합계" v={fmtMoney(paidTotal, order.currency)} accent={paidTotal < billed ? "#991b1b" : "#166534"} />
            </div>
            {order.payments.length > 0 && (
              <div className="overflow-x-auto">
                <table className="table min-w-[760px]">
                  <thead>
                    <tr>
                      <th>구분</th>
                      <th className="text-right">청구액</th>
                      <th>입금 기한</th>
                      <th>상태</th>
                      <th>입금 처리 (입금액 · 입금일 · 메모)</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {order.payments.map((p) => {
                      const st = paymentState(p, t);
                      return (
                        <tr key={p.id}>
                          <td className="font-semibold">{PAYMENT_KIND_LABEL[p.kind]}</td>
                          <td className="text-right tabular-nums">{fmtMoney(p.amount.toNumber(), order.currency)}</td>
                          <td className="whitespace-nowrap">
                            {fmtDate(p.dueDate)}
                            {st !== "PAID" && <DdayText date={p.dueDate} warnDays={3} />}
                          </td>
                          <td>
                            <span className={`badge ${PAYMENT_STATE_BADGE[st]}`}>{PAYMENT_STATE_LABEL[st]}</span>
                          </td>
                          <td>
                            <ActionForm action={recordPayment.bind(null, p.id)} submitLabel="저장" submitClassName="btn-outline py-1" className="flex flex-wrap items-end gap-2 [&>div:last-child]:mt-0">
                              <input name="paidAmount" className="input w-28 text-right" defaultValue={p.paidAmount.toString()} />
                              <input name="paidDate" type="date" className="input w-36" defaultValue={dateInput(p.paidDate)} />
                              <input name="memo" className="input w-32" defaultValue={p.memo ?? ""} placeholder="메모" />
                            </ActionForm>
                          </td>
                          <td>
                            <form action={deletePayment.bind(null, p.id)}>
                              <button className="text-xs font-bold text-red-700 hover:underline">삭제</button>
                            </form>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            <ActionForm action={addPayment.bind(null, id)} submitLabel="+ 청구(입금 예정) 추가" submitClassName="btn-outline" resetOnOk className="border-t border-gray-200 bg-gray-50 p-4">
              <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
                <div>
                  <label className="label">구분</label>
                  <select name="kind" className="input">
                    <option value="ADVANCE">선수금</option>
                    <option value="BALANCE">잔금</option>
                    <option value="OTHER">기타</option>
                  </select>
                </div>
                <div>
                  <label className="label">청구액 *</label>
                  <input name="amount" className="input text-right" inputMode="decimal" />
                </div>
                <div>
                  <label className="label">입금 기한 *</label>
                  <input name="dueDate" type="date" className="input" />
                </div>
                <div>
                  <label className="label">입금액</label>
                  <input name="paidAmount" className="input text-right" inputMode="decimal" />
                </div>
                <div>
                  <label className="label">입금일</label>
                  <input name="paidDate" type="date" className="input" />
                </div>
                <div>
                  <label className="label">메모</label>
                  <input name="memo" className="input" />
                </div>
              </div>
            </ActionForm>
          </Section>
        </div>

        {/* 업무 소통 */}
        <aside id="comments" className="card flex h-fit flex-col xl:sticky xl:top-4">
          <div className="card-head">
            <h2 className="card-title">업무 소통 (서울 ↔ 청주)</h2>
            <span className="text-xs text-gray-500">{order.comments.length}건</span>
          </div>
          <ul className="flex max-h-[560px] flex-col gap-3 overflow-y-auto p-4">
            {order.comments.length === 0 && <li className="text-sm text-gray-500">아직 소통 내역이 없습니다.</li>}
            {order.comments.map((c) => (
              <li
                key={c.id}
                className={`rounded border-l-4 bg-gray-50 px-3 py-2 ${c.author.dept === "SEOUL" ? "border-blue-800" : "border-green-800"}`}
              >
                <div className="flex justify-between gap-2 text-xs">
                  <b className={c.author.dept === "SEOUL" ? "text-blue-800" : "text-green-800"}>
                    {c.author.name} · {DEPT_LABEL[c.author.dept]}
                  </b>
                  <span className="text-gray-500">{fmtDateTime(c.createdAt)}</span>
                </div>
                <p className="mt-1 text-sm whitespace-pre-wrap">{c.body}</p>
              </li>
            ))}
          </ul>
          <form action={addComment.bind(null, id)} className="border-t border-gray-200 p-3">
            <textarea name="body" rows={3} className="input" placeholder="납기 협의, 요청사항, 확인 내용 등을 남기세요" required />
            <button className="btn-primary mt-2 w-full">등록</button>
          </form>
        </aside>
      </div>
    </div>
  );
}

function Section({
  no,
  title,
  dept,
  done,
  children,
}: {
  no: number;
  title: string;
  dept: "SEOUL" | "CHEONGJU";
  done?: boolean;
  children: ReactNode;
}) {
  return (
    <section className="card overflow-hidden">
      <div className="card-head">
        <h2 className="card-title">
          {no}. {title}
          {done && <span className="ml-2 text-sm text-green-800">✔ 완료</span>}
        </h2>
        <span className={`badge ${dept === "SEOUL" ? "bg-blue-800 text-white" : "bg-green-800 text-white"}`}>
          {DEPT_LABEL[dept]}
        </span>
      </div>
      {children}
    </section>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold text-gray-500">{label}</dt>
      <dd className="mt-0.5 font-semibold whitespace-pre-wrap text-gray-900">{value}</dd>
    </div>
  );
}

function TextIn({ name, label, v }: { name: string; label: string; v?: string | null }) {
  return (
    <div>
      <label className="label">{label}</label>
      <input name={name} className="input" defaultValue={v ?? ""} />
    </div>
  );
}

function DateIn({ name, label, v }: { name: string; label: string; v?: Date | null }) {
  return (
    <div>
      <label className="label">{label}</label>
      <input name={name} type="date" className="input" defaultValue={dateInput(v)} />
    </div>
  );
}

function Sum({ label, v, accent }: { label: string; v: string; accent?: string }) {
  return (
    <div className="px-3 py-3">
      <p className="text-xs font-semibold text-gray-500">{label}</p>
      <p className="mt-0.5 text-lg font-extrabold tabular-nums" style={{ color: accent }}>{v}</p>
    </div>
  );
}
