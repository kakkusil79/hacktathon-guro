import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { COMPANY } from "@/lib/company";
import { fmtDate, fmtNum } from "@/lib/format";
import { itemAmount, orderQty, orderTotal } from "@/lib/order";
import { PrintButton } from "@/components/PrintButton";

/** Proforma Invoice 문서 (임시 양식 — 회사 양식을 받으면 교체) */
export default async function PIPage({ params }: PageProps<"/orders/[id]/pi">) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const o = await prisma.order.findUnique({
    where: { id },
    include: { buyer: true, salesRep: true, items: { orderBy: { id: "asc" } } },
  });
  if (!o || !o.piNo) notFound();

  const total = orderTotal(o.items);
  const money = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div>
      <div className="no-print mb-4 flex justify-between">
        <Link href={`/orders/${id}`} className="btn-outline">← 오더 상세</Link>
        <PrintButton />
      </div>

      <article className="mx-auto max-w-[820px] border border-gray-400 bg-white p-10 text-[13px] leading-relaxed text-black print:border-0 print:p-0">
        <header className="border-b-4 border-brand pb-4">
          <p className="text-xl font-black text-brand">{COMPANY.name}</p>
          <p className="text-xs text-gray-700">
            {COMPANY.address} · Tel {COMPANY.tel} · {COMPANY.email}
          </p>
        </header>

        <h1 className="my-6 text-center text-2xl font-black tracking-[0.3em]">PROFORMA INVOICE</h1>

        <div className="grid grid-cols-2 gap-6">
          <table className="w-full border border-gray-500">
            <tbody>
              <PiRow k="Messrs." v={<><b>{o.buyer.name}</b><br />{o.buyer.address ?? o.buyer.country}</>} />
              <PiRow k="Attn." v={o.buyer.contact ?? "-"} />
            </tbody>
          </table>
          <table className="w-full border border-gray-500">
            <tbody>
              <PiRow k="PI No." v={<b>{o.piNo}</b>} />
              <PiRow k="PI Date" v={fmtDate(o.piDate)} />
              <PiRow k="Your PO No." v={`${o.poNo} (${fmtDate(o.poDate)})`} />
            </tbody>
          </table>
        </div>

        <table className="mt-6 w-full border-collapse border border-gray-500">
          <thead>
            <tr className="bg-gray-100">
              {["No", "Description", "Specification", "Q'ty", `Unit Price (${o.currency})`, `Amount (${o.currency})`].map((h) => (
                <th key={h} className="border border-gray-500 px-2 py-1.5 text-left text-xs font-bold">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {o.items.map((it, i) => (
              <tr key={it.id}>
                <td className="border border-gray-500 px-2 py-1.5 text-center">{i + 1}</td>
                <td className="border border-gray-500 px-2 py-1.5 font-semibold">{it.productName}</td>
                <td className="border border-gray-500 px-2 py-1.5">{it.spec}</td>
                <td className="border border-gray-500 px-2 py-1.5 text-right">{fmtNum(it.quantity)} {it.unit}</td>
                <td className="border border-gray-500 px-2 py-1.5 text-right">{money(it.unitPrice.toNumber())}</td>
                <td className="border border-gray-500 px-2 py-1.5 text-right">{money(itemAmount(it))}</td>
              </tr>
            ))}
            <tr className="bg-gray-100 font-black">
              <td colSpan={3} className="border border-gray-500 px-2 py-2 text-center">TOTAL</td>
              <td className="border border-gray-500 px-2 py-2 text-right">{fmtNum(orderQty(o.items))}</td>
              <td className="border border-gray-500 px-2 py-2" />
              <td className="border border-gray-500 px-2 py-2 text-right">{o.currency} {money(total)}</td>
            </tr>
          </tbody>
        </table>

        <table className="mt-6 w-full border border-gray-500">
          <tbody>
            <PiRow k="Terms of Payment" v={o.paymentTerms} />
            <PiRow k="Terms of Delivery" v={o.incoterms} />
            <PiRow k="Time of Shipment" v={o.confirmedDate ? `On or before ${fmtDate(o.confirmedDate)}` : "To be advised"} />
            <PiRow k="Remarks" v={o.requirements ?? "-"} />
            <PiRow
              k="Bank Information"
              v={<>{COMPANY.bank.name} / SWIFT: {COMPANY.bank.swift}<br />A/C No.: {COMPANY.bank.account} / Beneficiary: {COMPANY.bank.beneficiary}</>}
            />
          </tbody>
        </table>

        <div className="mt-14 grid grid-cols-2 gap-10 text-center text-xs">
          <div>
            <div className="border-t border-black pt-1">Accepted by (Buyer)</div>
          </div>
          <div>
            <div className="border-t border-black pt-1">{COMPANY.name}<br />{o.salesRep.name}</div>
          </div>
        </div>
      </article>
    </div>
  );
}

function PiRow({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <tr>
      <th className="w-36 border border-gray-500 bg-gray-100 px-2 py-1.5 text-left align-top text-xs font-bold">{k}</th>
      <td className="border border-gray-500 px-2 py-1.5 whitespace-pre-wrap">{v}</td>
    </tr>
  );
}
