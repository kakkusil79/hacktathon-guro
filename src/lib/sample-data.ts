// 샘플(데모) 데이터 생성기 — 관리자 메뉴의 "샘플 데이터 만들기"와 로컬 seed 에서 사용
// 모든 날짜는 "오늘" 기준 상대값이라 언제 만들어도 납기 임박/지연/연체 등이 자연스럽게 보입니다.
import type { OrderStatus, PaymentKind, PrismaClient } from "@/generated/prisma/client";

const DAY = 86_400_000;

function dayOf(base: Date, offset: number) {
  return new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate()) + offset * DAY);
}

const BUYERS = [
  { name: "Global Trading LLC", country: "USA", contact: "John Smith", address: "1200 Harbor Blvd, Los Angeles, CA, USA", email: "purchasing@globaltrading.example" },
  { name: "Hanoi Industrial JSC", country: "Vietnam", contact: "Nguyen Van An", address: "Thang Long IP, Hanoi, Vietnam", email: "order@hanoiind.example" },
  { name: "Euro Parts GmbH", country: "Germany", contact: "Anna Müller", address: "Speicherstadt 12, Hamburg, Germany", email: "einkauf@europarts.example" },
  { name: "Tokyo Supply Co., Ltd.", country: "Japan", contact: "Tanaka Hiroshi", address: "2-3-1 Shiba, Minato-ku, Tokyo, Japan", email: "buying@tokyosupply.example" },
  { name: "Gulf Engineering FZE", country: "UAE", contact: "Ahmed Al Mansoori", address: "Jebel Ali Free Zone, Dubai, UAE", email: "procurement@gulfeng.example" },
  { name: "Mexicana de Equipos S.A.", country: "Mexico", contact: "Carlos Ramírez", address: "Av. Industrial 450, Monterrey, Mexico", email: "compras@mexequipos.example" },
  { name: "Aussie Flow Pty Ltd", country: "Australia", contact: "Liam Wilson", address: "Port Melbourne, VIC, Australia", email: "orders@aussieflow.example" },
  { name: "Siam Machinery Co., Ltd.", country: "Thailand", contact: "Somchai P.", address: "Amata City, Chonburi, Thailand", email: "purchase@siammach.example" },
  { name: "PT Nusantara Teknik", country: "Indonesia", contact: "Budi Santoso", address: "Cikarang, West Java, Indonesia", email: "po@nusantara.example" },
  { name: "Polska Instal Sp. z o.o.", country: "Poland", contact: "Piotr Nowak", address: "ul. Portowa 8, Gdańsk, Poland", email: "zakupy@polskainstal.example" },
];

// [제품명, 규격, 단위, 기준 단가(USD)]
const PRODUCTS: [string, string, string, number][] = [
  ["Industrial Ball Valve BV-50", "DN50, SUS304, PN16", "PCS", 42.5],
  ["Gate Valve GV-80", "DN80, Ductile iron", "PCS", 88],
  ["Centrifugal Pump CP-15", "1.5kW, 220V/60Hz", "SET", 310],
  ["Pump Housing PH-20", "Cast iron, machined", "PCS", 72],
  ["Flange Set FL-100", "DN100, PN16, A105", "SET", 15.8],
  ["Stainless Bolt Kit BK-16", "M16 x 70, A2-70", "KIT", 2.1],
  ["Control Unit CU-3", "PLC type, 24V DC", "PCS", 145],
  ["Pressure Gauge PG-10", "0-10 bar, 100mm", "PCS", 9.6],
  ["Strainer Y-Type YS-65", "DN65, Cast steel", "PCS", 54],
  ["Rubber Gasket RG-50", "DN50, EPDM", "PCS", 0.85],
  ["Check Valve CV-40", "DN40, Bronze", "PCS", 31],
  ["Filter Cartridge FC-20", "20 inch, 5 micron", "PCS", 6.4],
];

type Terms = "TT30" | "TT50" | "TT100" | "LC";
const TERMS_TEXT: Record<Terms, string> = {
  TT30: "T/T 30% advance, 70% before shipment",
  TT50: "T/T 50% advance, 50% against B/L copy",
  TT100: "T/T 100% before shipment",
  LC: "L/C at sight",
};
const INCOTERMS = ["FOB Busan", "CIF", "CFR", "FOB Incheon", "EXW Cheongju"];
const FORWARDERS = ["Hanjin Logistics", "CJ Logistics", "Pantos Logistics", "Sebang Global", "Kukbo Express"];
const VESSELS = ["HMM BLESSING 012E", "EVER GIVEN 145W", "MSC AURORA 233E", "ONE HARMONY 061S", "KMTC TOKYO 2408"];
const DISCHARGE: Record<string, string> = {
  USA: "Los Angeles, USA", Vietnam: "Haiphong, Vietnam", Germany: "Hamburg, Germany", Japan: "Tokyo, Japan",
  UAE: "Jebel Ali, UAE", Mexico: "Manzanillo, Mexico", Australia: "Melbourne, Australia", Thailand: "Laem Chabang, Thailand",
  Indonesia: "Jakarta, Indonesia", Poland: "Gdańsk, Poland",
};

/**
 * 오더 시나리오: [단계, 바이어, PO 일자(오늘 기준 일수), 결제조건, 품목 수, 특이사항]
 * 특이사항: delayed(생산 지연), overdue(입금 연체), partial(부분입금), docs(서류 미완료), soon(납기 임박)
 */
type Flag = "delayed" | "overdue" | "partial" | "docs" | "soon" | "advanceLate";
type Scenario = [OrderStatus, number, number, Terms, number, Flag?];

const SCENARIOS: Scenario[] = [
  // PO 접수 (PI 발행 대기) — 서울
  ["PO_RECEIVED", 0, -1, "TT30", 2],
  ["PO_RECEIVED", 4, -2, "LC", 1],
  ["PO_RECEIVED", 7, -3, "TT50", 3],
  ["PO_RECEIVED", 9, -4, "TT30", 2],
  // PI 발행 (생산 등록 대기)
  ["PI_ISSUED", 1, -6, "TT100", 1],
  ["PI_ISSUED", 5, -8, "TT30", 2, "advanceLate"],
  ["PI_ISSUED", 2, -10, "TT50", 2],
  ["PI_ISSUED", 6, -12, "TT30", 1],
  // 생산중
  ["IN_PRODUCTION", 3, -16, "LC", 2],
  ["IN_PRODUCTION", 0, -19, "TT30", 3],
  ["IN_PRODUCTION", 8, -22, "TT50", 1, "delayed"],
  ["IN_PRODUCTION", 2, -25, "TT30", 2, "soon"],
  ["IN_PRODUCTION", 4, -28, "TT100", 2, "delayed"],
  // 생산완료 (출고 대기)
  ["PRODUCED", 1, -33, "TT30", 2, "soon"],
  ["PRODUCED", 9, -35, "TT50", 1, "docs"],
  ["PRODUCED", 7, -37, "TT30", 2, "overdue"],
  ["PRODUCED", 3, -39, "LC", 1],
  // 출고완료 (입금 진행)
  ["SHIPPED", 0, -48, "TT50", 2, "overdue"],
  ["SHIPPED", 5, -52, "TT30", 1],
  ["SHIPPED", 2, -58, "LC", 2, "partial"],
  ["SHIPPED", 6, -63, "TT50", 3, "docs"],
  ["SHIPPED", 8, -68, "TT30", 1, "overdue"],
  // 종결 (입금 완료)
  ["CLOSED", 1, -80, "TT100", 2],
  ["CLOSED", 3, -88, "TT30", 1],
  ["CLOSED", 4, -95, "LC", 2],
  ["CLOSED", 9, -104, "TT50", 1],
  ["CLOSED", 0, -118, "TT30", 3],
  // 취소
  ["CANCELLED", 7, -20, "TT30", 1],
];

const STAGE_RANK: Record<OrderStatus, number> = {
  PO_RECEIVED: 0, PI_ISSUED: 1, IN_PRODUCTION: 2, PRODUCED: 3, SHIPPED: 4, CLOSED: 5, CANCELLED: 1,
};

const PO_PREFIX = ["GT", "HN", "EP", "TS", "GE", "MX", "AF", "SM", "NT", "PI"];

type Users = { seoul: number[]; cheongju: number[] };

/** 샘플 오더 생성. 이미 샘플이 있으면 0 을 돌려줍니다. */
export async function createSampleData(prisma: PrismaClient, users: Users, base = new Date()) {
  if ((await prisma.order.count({ where: { isSample: true } })) > 0) return 0;
  const seoul = users.seoul.length ? users.seoul : users.cheongju;
  const cheongju = users.cheongju.length ? users.cheongju : users.seoul;
  if (!seoul.length) throw new Error("담당자로 지정할 활성 계정이 없습니다.");

  const d = (o: number) => dayOf(base, o);
  const buyerIds: number[] = [];
  for (const b of BUYERS) {
    const row = await prisma.buyer.upsert({ where: { name: b.name }, update: {}, create: b });
    buyerIds.push(row.id);
  }

  const yy = String(base.getUTCFullYear()).slice(2);
  let created = 0;

  for (const [i, [status, bIdx, poOff, terms, nItems, flag]] of SCENARIOS.entries()) {
    const buyer = BUYERS[bIdx];
    const rank = STAGE_RANK[status];
    const rep = seoul[i % seoul.length];
    const cj = cheongju[i % cheongju.length];
    const currency = buyer.country === "Germany" || buyer.country === "Poland" ? "EUR" : buyer.country === "Japan" ? "JPY" : "USD";
    const fx = currency === "EUR" ? 0.92 : currency === "JPY" ? 150 : 1;

    // 품목
    const items = Array.from({ length: nItems }, (_, k) => {
      const [productName, spec, unit, price] = PRODUCTS[(i * 3 + k * 5) % PRODUCTS.length];
      const baseQty = [200, 300, 500, 800, 1000, 1200, 2000][(i + k * 2) % 7];
      // 고가 품목은 수량 적게, 저가 소모품은 많게
      const quantity = price > 100 ? baseQty / 10 : price < 5 ? baseQty * 10 : baseQty;
      return { productName, spec, unit, quantity, unitPrice: Math.round(price * fx * (1 + ((i % 4) - 1.5) / 20) * 100) / 100 };
    });
    const total = items.reduce((s, it) => s + it.quantity * it.unitPrice, 0);

    // 일정
    const poDate = poOff;
    const piDate = poDate + 2;
    let confirmed = poDate + 40;
    if (flag === "soon") confirmed = Math.max(3, Math.min(confirmed, 6));
    const prodReg = piDate + 3;
    let prodDue = confirmed - 7;
    if (flag === "delayed") prodDue = -3;
    const produced = rank >= 3 ? Math.min(prodDue - 1, -2) : null;
    const release = rank >= 4 ? Math.min(confirmed - 1, -3) : null;
    const etd = release != null ? release + 1 : confirmed;
    const eta = etd + 18 + (i % 10);

    const poNo = `${PO_PREFIX[bIdx]}-${yy}${String(120 + i * 7).padStart(4, "0")}`;
    const piNo = rank >= 1 ? `PI-${yy}-${String(i + 1).padStart(3, "0")}` : null;

    // 결제 일정
    const payments: { kind: PaymentKind; amount: number; dueDate: Date; paidAmount: number; paidDate: Date | null; memo?: string }[] = [];
    const round = (n: number) => Math.round(n * 100) / 100;
    if (rank >= 1) {
      const advRatio = terms === "TT30" ? 0.3 : terms === "TT50" ? 0.5 : 0;
      if (advRatio > 0) {
        const advDue = flag === "advanceLate" ? -3 : piDate + 7;
        const advPaid = rank >= 2 || (rank === 1 && flag !== "advanceLate" && advDue < 0);
        payments.push({
          kind: "ADVANCE", amount: round(total * advRatio), dueDate: d(advDue),
          paidAmount: advPaid ? round(total * advRatio) : 0, paidDate: advPaid ? d(advDue - 2) : null,
          memo: flag === "advanceLate" ? "선수금 입금 지연 — 바이어 확인중" : undefined,
        });
      }
      const balRatio = 1 - (terms === "TT30" ? 0.3 : terms === "TT50" ? 0.5 : 0);
      const balDue = terms === "TT50" || terms === "LC" ? etd + 10 : confirmed - 5;
      // 출고완료(SHIPPED)는 잔금이 남아 있어야 함 (전액 입금 시 앱 규칙상 '종결')
      let balPaid = 0;
      let dueDate = balDue;
      if (rank === 5) balPaid = round(total * balRatio);
      else if (flag === "partial") balPaid = round(total * balRatio * 0.5);
      if (flag === "overdue") dueDate = Math.min(balDue, -4 - (i % 5));
      else if (rank === 4) dueDate = 3 + (i % 7); // 입금 예정
      else if (flag === "partial") dueDate = 2;
      payments.push({
        kind: "BALANCE", amount: round(total * balRatio), dueDate: d(dueDate),
        paidAmount: balPaid, paidDate: balPaid > 0 ? d(Math.min(dueDate - 1, -1)) : null,
        memo: flag === "overdue" ? "기한 경과 — 독촉 메일 발송" : flag === "partial" ? "50% 입금, 잔액 다음 주 예정" : undefined,
      });
    }

    // 출고/선적
    const docsAll = rank >= 4 && flag !== "docs";
    const shipment =
      rank >= 3 && status !== "CANCELLED"
        ? {
            forwarder: FORWARDERS[i % FORWARDERS.length],
            vessel: VESSELS[i % VESSELS.length],
            portLoading: "Busan, Korea",
            portDischarge: DISCHARGE[buyer.country],
            releaseDate: release != null ? d(release) : null,
            etd: d(etd),
            eta: d(eta),
            blNo: release != null ? `HDMU${yy}${String(483920 + i * 137)}` : null,
            invoiceNo: `CI-${yy}-${String(i + 1).padStart(3, "0")}`,
            docInvoice: true,
            docPackingList: true,
            docExportDecl: rank >= 4,
            docOrigin: docsAll || (rank === 3 && flag !== "docs"),
            docChamber: docsAll,
            docBL: docsAll,
            memo: flag === "docs" ? "원산지증명서 발급 대기 (상공회의소)" : null,
          }
        : null;

    const order = await prisma.order.create({
      data: {
        isSample: true,
        status,
        poNo,
        poDate: d(poDate),
        buyerId: buyerIds[bIdx],
        salesRepId: rep,
        currency,
        paymentTerms: TERMS_TEXT[terms],
        incoterms: INCOTERMS[i % INCOTERMS.length].startsWith("CIF") || INCOTERMS[i % INCOTERMS.length].startsWith("CFR")
          ? `${INCOTERMS[i % INCOTERMS.length]} ${DISCHARGE[buyer.country].split(",")[0]}`
          : INCOTERMS[i % INCOTERMS.length],
        requestedEta: d(poDate + 35 + (i % 3) * 5),
        requirements: [
          "Export carton packing, shipping mark as per buyer's instruction",
          "Pre-shipment inspection required (SGS)",
          "Mill test certificate (EN 10204 3.1) to be attached",
          "Palletized, max 1,000kg per pallet",
          null,
        ][i % 5],
        piNo,
        piDate: rank >= 1 ? d(piDate) : null,
        confirmedDate: rank >= 1 ? d(confirmed) : null,
        productionNo: rank >= 2 && status !== "CANCELLED" ? `MO-${yy}${String(5100 + i * 11)}` : null,
        productionRegAt: rank >= 2 && status !== "CANCELLED" ? d(prodReg) : null,
        productionDueAt: rank >= 2 && status !== "CANCELLED" ? d(prodDue) : null,
        producedAt: produced != null ? d(produced) : null,
        items: { create: items },
        shipment: shipment ? { create: shipment } : undefined,
        payments: payments.length ? { create: payments } : undefined,
        createdAt: d(poDate),
      },
    });

    // 업무 소통
    const notes: [number, string, number][] = [[rep, `PO ${poNo} 등록 (${buyer.name})`, poDate]];
    if (rank >= 1) notes.push([cj, `생산 일정 검토 결과 ${d(confirmed).toISOString().slice(0, 10)} 선적 가능합니다.`, poDate + 1]);
    if (rank >= 1) notes.push([rep, `확인했습니다. 해당 납기로 PI ${piNo} 발송했습니다.`, piDate]);
    if (rank >= 2) notes.push([cj, "선수금 확인 후 생산관리 ERP에 생산 등록 완료했습니다.", prodReg]);
    if (flag === "delayed") notes.push([cj, "원자재 입고 지연으로 생산 완료가 약 1주 늦어질 예정입니다. 바이어 안내 부탁드립니다.", -1]);
    if (flag === "advanceLate") notes.push([cj, "선수금이 아직 입금되지 않았습니다. 바이어에 확인 부탁드립니다.", -1]);
    if (rank >= 3) notes.push([cj, "생산 완료되었습니다. 선적 부킹 진행하겠습니다.", produced ?? -2]);
    if (flag === "docs") notes.push([cj, "원산지증명서는 상공회의소 발급 대기 중입니다.", -1]);
    if (rank >= 4) notes.push([cj, `출고 완료, B/L 사본 공유드립니다. ETA ${d(eta).toISOString().slice(0, 10)}`, release ?? -3]);
    if (flag === "overdue") notes.push([cj, "잔금 기한이 지났습니다. 바이어 독촉 부탁드립니다.", 0]);
    if (flag === "overdue") notes.push([rep, "바이어에 리마인드 메일 보냈고, 이번 주 송금 예정이라는 답변 받았습니다.", 0]);
    if (status === "CANCELLED") notes.push([rep, "바이어 사정으로 오더 취소되었습니다.", -5]);

    // 업무 시간대(KST 09~17시)에 순서대로 남긴 것처럼 기록
    for (const [n, [authorId, body, off]] of notes.entries()) {
      const t = d(Math.min(off, 0)).getTime() + (n % 8) * 3_600_000 + n * 60_000;
      const at = new Date(Math.min(t, base.getTime() - (notes.length - n) * 60_000)); // 미래 시각 방지
      await prisma.comment.create({ data: { orderId: order.id, authorId, body, createdAt: at } });
    }
    created++;
  }
  return created;
}

/** 샘플 오더와, 샘플에만 쓰인 바이어를 삭제합니다. */
export async function deleteSampleData(prisma: PrismaClient) {
  const { count } = await prisma.order.deleteMany({ where: { isSample: true } });
  await prisma.buyer.deleteMany({ where: { name: { in: BUYERS.map((b) => b.name) }, orders: { none: {} } } });
  return count;
}
