// 로컬 확인용 샘플 데이터 — 운영 DB에는 실행하지 마세요. (운영은 /setup 에서 관리자 생성)
import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "../src/lib/prisma";

const DAY = 86_400_000;
const base = new Date();
const d = (offset: number) =>
  new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate()) + offset * DAY);

async function main() {
  if ((await prisma.user.count()) > 0) {
    console.log("이미 데이터가 있어 시드를 건너뜁니다. (초기화: npm run db:reset)");
    return;
  }

  const hash = await bcrypt.hash("tradelink1234", 10);
  const [admin, seoul1, seoul2, cj1] = await Promise.all([
    prisma.user.create({ data: { loginId: "admin", name: "관리자", dept: "CHEONGJU", role: "ADMIN", passwordHash: hash } }),
    prisma.user.create({ data: { loginId: "seoul1", name: "김서울", dept: "SEOUL", passwordHash: hash } }),
    prisma.user.create({ data: { loginId: "seoul2", name: "이영업", dept: "SEOUL", passwordHash: hash } }),
    prisma.user.create({ data: { loginId: "cheongju1", name: "박청주", dept: "CHEONGJU", passwordHash: hash } }),
  ]);
  void admin;

  const buyers = await Promise.all(
    [
      { name: "Global Trading LLC", country: "USA", contact: "John Smith", address: "Los Angeles, CA, USA" },
      { name: "Hanoi Industrial JSC", country: "Vietnam", contact: "Nguyen Van A", address: "Hanoi, Vietnam" },
      { name: "Euro Parts GmbH", country: "Germany", contact: "Anna Müller", address: "Hamburg, Germany" },
      { name: "Tokyo Supply Co.", country: "Japan", contact: "Tanaka", address: "Tokyo, Japan" },
    ].map((b) => prisma.buyer.create({ data: b })),
  );

  type Seed = {
    po: string; buyer: number; rep: number; poDate: number; cur?: string; pay: string; inco: string;
    req?: number; items: [string, string, number, number][];
    pi?: [number, number]; prod?: [number, number, number | null]; ship?: { release?: number; etd: number; eta: number; docs: number };
    payments?: [kind: "ADVANCE" | "BALANCE", ratio: number, due: number, paid: boolean][];
    status: "PO_RECEIVED" | "PI_ISSUED" | "IN_PRODUCTION" | "PRODUCED" | "SHIPPED" | "CLOSED";
    comments?: [number, string][];
  };

  const seeds: Seed[] = [
    { po: "GT-2026-118", buyer: 0, rep: seoul1.id, poDate: -1, pay: "T/T 30% advance, 70% before shipment", inco: "FOB Busan", req: 45,
      items: [["Industrial Valve A-100", "DN50, SUS304", 500, 42.5], ["Valve Gasket", "DN50", 1000, 1.2]], status: "PO_RECEIVED",
      comments: [[seoul1.id, "바이어가 45일 내 선적 요청합니다. 생산 가능 일정 확인 부탁드립니다."]] },
    { po: "HN-0921", buyer: 1, rep: seoul2.id, poDate: -6, pay: "T/T 100% before shipment", inco: "CIF Haiphong", req: 30,
      items: [["Pump Housing P-20", "Cast iron", 300, 88]], pi: [-4, 24], status: "PI_ISSUED",
      payments: [["BALANCE", 1, 20, false]],
      comments: [[cj1.id, "생산 일정상 24일 후 선적 가능합니다."], [seoul2.id, "확인했습니다. 해당 납기로 PI 발송했습니다."]] },
    { po: "EP-55102", buyer: 2, rep: seoul1.id, poDate: -20, cur: "EUR", pay: "T/T 30% advance, 70% against B/L copy", inco: "FOB Busan", req: 25,
      items: [["Flange Set F-80", "PN16", 1200, 15.8], ["Bolt Kit", "M16", 1200, 2.1]], pi: [-18, 10], prod: [-15, -2, null], status: "IN_PRODUCTION",
      payments: [["ADVANCE", 0.3, -12, true], ["BALANCE", 0.7, 20, false]],
      comments: [[seoul1.id, "선수금 입금 확인 부탁드립니다."], [cj1.id, "선수금 입금 확인했습니다. 생산 등록 완료."]] },
    { po: "TS-7781", buyer: 3, rep: seoul2.id, poDate: -25, cur: "JPY", pay: "L/C at sight", inco: "CFR Osaka", req: 20,
      items: [["Control Unit C-3", "220V", 80, 15200]], pi: [-23, 6], prod: [-21, 8, null], status: "IN_PRODUCTION",
      payments: [["BALANCE", 1, 15, false]] },
    { po: "GT-2026-097", buyer: 0, rep: seoul1.id, poDate: -40, pay: "T/T 30% advance, 70% before shipment", inco: "FOB Busan",
      items: [["Industrial Valve A-80", "DN40, SUS304", 800, 36]], pi: [-38, 3], prod: [-35, -4, -3], status: "PRODUCED",
      payments: [["ADVANCE", 0.3, -30, true], ["BALANCE", 0.7, 2, false]],
      ship: { etd: 5, eta: 25, docs: 2 },
      comments: [[cj1.id, "생산 완료되었습니다. 잔금 입금 후 선적 진행 예정입니다."]] },
    { po: "HN-0877", buyer: 1, rep: seoul2.id, poDate: -60, pay: "T/T 50% advance, 50% after B/L", inco: "CIF Haiphong",
      items: [["Pump Housing P-10", "Cast iron", 400, 72]], pi: [-58, -12], prod: [-55, -20, -18], status: "SHIPPED",
      payments: [["ADVANCE", 0.5, -50, true], ["BALANCE", 0.5, -5, false]],
      ship: { release: -12, etd: -11, eta: -3, docs: 6 },
      comments: [[cj1.id, "잔금 기한 지났습니다. 바이어에 확인 요청 부탁드립니다."]] },
    { po: "EP-54987", buyer: 2, rep: seoul1.id, poDate: -90, cur: "EUR", pay: "T/T 100% before shipment", inco: "FOB Busan",
      items: [["Flange Set F-50", "PN10", 2000, 11]], pi: [-88, -40], prod: [-85, -48, -47], status: "CLOSED",
      payments: [["BALANCE", 1, -45, true]], ship: { release: -40, etd: -39, eta: -10, docs: 6 } },
  ];

  for (const s of seeds) {
    const total = s.items.reduce((sum, [, , q, p]) => sum + q * p, 0);
    const order = await prisma.order.create({
      data: {
        poNo: s.po,
        poDate: d(s.poDate),
        buyerId: buyers[s.buyer].id,
        salesRepId: s.rep,
        currency: s.cur ?? "USD",
        paymentTerms: s.pay,
        incoterms: s.inco,
        requestedEta: s.req ? d(s.poDate + s.req) : null,
        requirements: "Export carton packing, shipping mark as per buyer's instruction",
        status: s.status,
        piNo: s.pi ? `PI-${s.po}` : null,
        piDate: s.pi ? d(s.pi[0]) : null,
        confirmedDate: s.pi ? d(s.pi[1]) : null,
        productionNo: s.prod ? `MO-${s.po.replace(/\D/g, "").slice(-5)}` : null,
        productionRegAt: s.prod ? d(s.prod[0]) : null,
        productionDueAt: s.prod ? d(s.prod[1]) : null,
        producedAt: s.prod?.[2] != null ? d(s.prod[2]) : null,
        items: { create: s.items.map(([productName, spec, quantity, unitPrice]) => ({ productName, spec, quantity, unitPrice })) },
        shipment: s.ship
          ? {
              create: {
                forwarder: "Hanjin Logistics", vessel: "HMM BLESSING 012E", portLoading: "Busan, Korea",
                portDischarge: buyers[s.buyer].country, releaseDate: s.ship.release != null ? d(s.ship.release) : null,
                etd: d(s.ship.etd), eta: d(s.ship.eta), blNo: s.ship.release != null ? `HJBL${s.po.replace(/\D/g, "")}` : null,
                docInvoice: s.ship.docs >= 1, docPackingList: s.ship.docs >= 2, docExportDecl: s.ship.docs >= 3,
                docOrigin: s.ship.docs >= 4, docChamber: s.ship.docs >= 5, docBL: s.ship.docs >= 6,
              },
            }
          : undefined,
        payments: s.payments
          ? {
              create: s.payments.map(([kind, ratio, due, paid]) => ({
                kind, amount: Math.round(total * ratio * 100) / 100, dueDate: d(due),
                paidAmount: paid ? Math.round(total * ratio * 100) / 100 : 0, paidDate: paid ? d(due - 1) : null,
              })),
            }
          : undefined,
      },
    });
    await prisma.comment.create({ data: { orderId: order.id, authorId: s.rep, body: `PO ${s.po} 등록`, createdAt: d(s.poDate) } });
    for (const [authorId, body] of s.comments ?? []) {
      await prisma.comment.create({ data: { orderId: order.id, authorId, body } });
    }
  }

  console.log("샘플 데이터 생성 완료 — 계정: admin / seoul1 / seoul2 / cheongju1, 비밀번호: tradelink1234");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
