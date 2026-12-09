import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { createOrder } from "@/actions/orders";
import { dateInput, today } from "@/lib/format";
import { POForm } from "@/components/POForm";
import { PageTitle } from "@/components/ui";

export default async function NewOrderPage() {
  const me = await requireUser();
  const [buyers, salesReps] = await Promise.all([
    prisma.buyer.findMany({ orderBy: { name: "asc" }, select: { name: true, country: true } }),
    prisma.user.findMany({
      where: { active: true },
      orderBy: [{ dept: "desc" }, { name: "asc" }],
      select: { id: true, name: true, dept: true },
    }),
  ]);

  return (
    <div>
      <PageTitle
        title="신규 PO 등록"
        desc="바이어로부터 받은 PO 내용을 입력하면 청주 무역부에 바로 공유됩니다."
        color="#1e40af"
        actions={<Link href="/orders" className="btn-outline">목록으로</Link>}
      />
      <POForm
        action={createOrder}
        submitLabel="PO 등록"
        buyers={buyers}
        salesReps={salesReps.map((u) => ({ id: u.id, name: `${u.name} (${u.dept === "SEOUL" ? "서울" : "청주"})` }))}
        defaults={{ poDate: dateInput(today()), salesRepId: me.id }}
      />
    </div>
  );
}
