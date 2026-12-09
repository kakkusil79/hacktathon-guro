"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { num, optDate, optStr, str } from "@/lib/format";
import type { OrderStatus, PaymentKind } from "@/generated/prisma/client";
import type { FormState } from "@/actions/auth";

/** 입력된 데이터를 보고 진행 단계를 자동으로 맞춥니다. */
async function syncStatus(orderId: number) {
  const o = await prisma.order.findUniqueOrThrow({
    where: { id: orderId },
    include: { shipment: true, payments: true },
  });
  if (o.status === "CANCELLED") return;

  const fullyPaid =
    o.payments.length > 0 &&
    o.payments.every((p) => p.paidAmount.toNumber() >= p.amount.toNumber());

  let status: OrderStatus = "PO_RECEIVED";
  if (o.piNo) status = "PI_ISSUED";
  if (o.productionNo) status = "IN_PRODUCTION";
  if (o.producedAt) status = "PRODUCED";
  if (o.shipment?.releaseDate) status = "SHIPPED";
  if (status === "SHIPPED" && fullyPaid) status = "CLOSED";

  if (status !== o.status) {
    await prisma.order.update({ where: { id: orderId }, data: { status } });
  }
}

function refresh(orderId?: number) {
  revalidatePath("/", "layout");
  if (orderId) revalidatePath(`/orders/${orderId}`);
}

function parseItems(fd: FormData) {
  const names = fd.getAll("item.productName").map(String);
  const specs = fd.getAll("item.spec").map(String);
  const qtys = fd.getAll("item.quantity").map(String);
  const units = fd.getAll("item.unit").map(String);
  const prices = fd.getAll("item.unitPrice").map(String);
  return names
    .map((name, i) => ({
      productName: name.trim(),
      spec: specs[i]?.trim() || null,
      quantity: Math.round(Number(qtys[i]?.replace(/,/g, "")) || 0),
      unit: units[i]?.trim() || "PCS",
      unitPrice: Number(prices[i]?.replace(/,/g, "")) || 0,
    }))
    .filter((it) => it.productName && it.quantity > 0);
}

async function parsePO(fd: FormData) {
  const poNo = str(fd, "poNo");
  const poDate = optDate(fd, "poDate");
  const buyerName = str(fd, "buyerName");
  const country = str(fd, "buyerCountry");
  const paymentTerms = str(fd, "paymentTerms");
  const incoterms = str(fd, "incoterms");
  const items = parseItems(fd);

  if (!poNo || !poDate || !buyerName) return { error: "PO 번호, PO 일자, 바이어는 필수입니다." };
  if (!paymentTerms || !incoterms) return { error: "결제조건과 선적조건을 입력하세요." };
  if (items.length === 0) return { error: "품목을 1개 이상 입력하세요. (제품명·수량 필수)" };

  const buyer = await prisma.buyer.upsert({
    where: { name: buyerName },
    update: country ? { country } : {},
    create: { name: buyerName, country: country || "-" },
  });

  return {
    data: {
      poNo,
      poDate,
      buyerId: buyer.id,
      salesRepId: Number(str(fd, "salesRepId")),
      currency: str(fd, "currency") || "USD",
      paymentTerms,
      incoterms,
      requestedEta: optDate(fd, "requestedEta"),
      requirements: optStr(fd, "requirements"),
    },
    items,
  };
}

export async function createOrder(_prev: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  const parsed = await parsePO(fd);
  if ("error" in parsed) return { error: parsed.error };
  if (!parsed.data.salesRepId) parsed.data.salesRepId = me.id;

  const dup = await prisma.order.findUnique({
    where: { buyerId_poNo: { buyerId: parsed.data.buyerId, poNo: parsed.data.poNo } },
  });
  if (dup) return { error: "같은 바이어의 동일한 PO 번호가 이미 등록되어 있습니다." };

  const order = await prisma.order.create({
    data: { ...parsed.data, items: { create: parsed.items } },
  });
  await prisma.comment.create({
    data: { orderId: order.id, authorId: me.id, body: `PO ${order.poNo} 등록` },
  });
  refresh();
  redirect(`/orders/${order.id}`);
}

export async function updateOrder(orderId: number, _prev: FormState, fd: FormData): Promise<FormState> {
  await requireUser();
  const parsed = await parsePO(fd);
  if ("error" in parsed) return { error: parsed.error };

  const dup = await prisma.order.findFirst({
    where: { buyerId: parsed.data.buyerId, poNo: parsed.data.poNo, NOT: { id: orderId } },
  });
  if (dup) return { error: "같은 바이어의 동일한 PO 번호가 이미 등록되어 있습니다." };

  await prisma.$transaction([
    prisma.orderItem.deleteMany({ where: { orderId } }),
    prisma.order.update({
      where: { id: orderId },
      data: { ...parsed.data, items: { create: parsed.items } },
    }),
  ]);
  refresh(orderId);
  redirect(`/orders/${orderId}`);
}

export async function issuePI(orderId: number, _prev: FormState, fd: FormData): Promise<FormState> {
  await requireUser();
  const piNo = str(fd, "piNo");
  const piDate = optDate(fd, "piDate");
  if (!piNo || !piDate) return { error: "PI 번호와 PI 일자를 입력하세요." };
  const dup = await prisma.order.findFirst({ where: { piNo, NOT: { id: orderId } } });
  if (dup) return { error: "이미 사용된 PI 번호입니다." };

  await prisma.order.update({
    where: { id: orderId },
    data: { piNo, piDate, confirmedDate: optDate(fd, "confirmedDate") },
  });
  await syncStatus(orderId);
  refresh(orderId);
  return { ok: "저장했습니다." };
}

export async function updateProduction(orderId: number, _prev: FormState, fd: FormData): Promise<FormState> {
  await requireUser();
  await prisma.order.update({
    where: { id: orderId },
    data: {
      productionNo: optStr(fd, "productionNo"),
      productionRegAt: optDate(fd, "productionRegAt"),
      productionDueAt: optDate(fd, "productionDueAt"),
      producedAt: optDate(fd, "producedAt"),
    },
  });
  await syncStatus(orderId);
  refresh(orderId);
  return { ok: "저장했습니다." };
}

export async function updateShipment(orderId: number, _prev: FormState, fd: FormData): Promise<FormState> {
  await requireUser();
  const data = {
    forwarder: optStr(fd, "forwarder"),
    vessel: optStr(fd, "vessel"),
    portLoading: optStr(fd, "portLoading"),
    portDischarge: optStr(fd, "portDischarge"),
    releaseDate: optDate(fd, "releaseDate"),
    etd: optDate(fd, "etd"),
    eta: optDate(fd, "eta"),
    blNo: optStr(fd, "blNo"),
    invoiceNo: optStr(fd, "invoiceNo"),
    docInvoice: fd.has("docInvoice"),
    docPackingList: fd.has("docPackingList"),
    docExportDecl: fd.has("docExportDecl"),
    docOrigin: fd.has("docOrigin"),
    docChamber: fd.has("docChamber"),
    docBL: fd.has("docBL"),
    memo: optStr(fd, "memo"),
  };
  await prisma.shipment.upsert({
    where: { orderId },
    update: data,
    create: { orderId, ...data },
  });
  await syncStatus(orderId);
  refresh(orderId);
  return { ok: "저장했습니다." };
}

const KINDS: PaymentKind[] = ["ADVANCE", "BALANCE", "OTHER"];

export async function addPayment(orderId: number, _prev: FormState, fd: FormData): Promise<FormState> {
  await requireUser();
  const kind = (KINDS.find((k) => k === str(fd, "kind")) ?? "OTHER") as PaymentKind;
  const amount = num(fd, "amount");
  const dueDate = optDate(fd, "dueDate");
  if (amount <= 0 || !dueDate) return { error: "청구 금액과 입금 기한을 입력하세요." };

  await prisma.payment.create({
    data: {
      orderId,
      kind,
      amount,
      dueDate,
      paidAmount: num(fd, "paidAmount"),
      paidDate: optDate(fd, "paidDate"),
      memo: optStr(fd, "memo"),
    },
  });
  await syncStatus(orderId);
  refresh(orderId);
  return { ok: "추가했습니다." };
}

export async function recordPayment(paymentId: number, _prev: FormState, fd: FormData): Promise<FormState> {
  await requireUser();
  const p = await prisma.payment.update({
    where: { id: paymentId },
    data: {
      paidAmount: num(fd, "paidAmount"),
      paidDate: optDate(fd, "paidDate"),
      memo: optStr(fd, "memo"),
    },
  });
  await syncStatus(p.orderId);
  refresh(p.orderId);
  return { ok: "✔" };
}

export async function deletePayment(paymentId: number) {
  await requireUser();
  const p = await prisma.payment.delete({ where: { id: paymentId } });
  await syncStatus(p.orderId);
  refresh(p.orderId);
}

export async function addComment(orderId: number, fd: FormData) {
  const me = await requireUser();
  const body = str(fd, "body");
  if (!body) return;
  await prisma.comment.create({ data: { orderId, authorId: me.id, body } });
  refresh(orderId);
}

export async function setCancelled(orderId: number, cancelled: boolean) {
  const me = await requireUser();
  await prisma.order.update({
    where: { id: orderId },
    data: { status: cancelled ? "CANCELLED" : "PO_RECEIVED" },
  });
  if (!cancelled) await syncStatus(orderId);
  await prisma.comment.create({
    data: { orderId, authorId: me.id, body: cancelled ? "오더 취소 처리" : "오더 취소 해제" },
  });
  refresh(orderId);
}
