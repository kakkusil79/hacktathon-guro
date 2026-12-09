import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { updateOrder } from "@/actions/orders";
import { dateInput } from "@/lib/format";
import { POForm } from "@/components/POForm";
import { PageTitle } from "@/components/ui";

export default async function EditOrderPage({ params }: PageProps<"/orders/[id]/edit">) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();

  const [order, buyers, salesReps] = await Promise.all([
    prisma.order.findUnique({ where: { id }, include: { buyer: true, items: { orderBy: { id: "asc" } } } }),
    prisma.buyer.findMany({ orderBy: { name: "asc" }, select: { name: true, country: true } }),
    prisma.user.findMany({
      orderBy: [{ dept: "desc" }, { name: "asc" }],
      select: { id: true, name: true, dept: true },
    }),
  ]);
  if (!order) notFound();

  return (
    <div>
      <PageTitle
        title={`PO 수정 · ${order.poNo}`}
        color="#1e40af"
        actions={<Link href={`/orders/${id}`} className="btn-outline">취소</Link>}
      />
      <POForm
        action={updateOrder.bind(null, id)}
        submitLabel="수정 저장"
        buyers={buyers}
        salesReps={salesReps.map((u) => ({ id: u.id, name: `${u.name} (${u.dept === "SEOUL" ? "서울" : "청주"})` }))}
        defaults={{
          poNo: order.poNo,
          poDate: dateInput(order.poDate),
          buyerName: order.buyer.name,
          buyerCountry: order.buyer.country,
          salesRepId: order.salesRepId,
          currency: order.currency,
          paymentTerms: order.paymentTerms,
          incoterms: order.incoterms,
          requestedEta: dateInput(order.requestedEta),
          requirements: order.requirements ?? "",
          items: order.items.map((i) => ({
            productName: i.productName,
            spec: i.spec ?? "",
            quantity: String(i.quantity),
            unit: i.unit,
            unitPrice: i.unitPrice.toString(),
          })),
        }}
      />
    </div>
  );
}
