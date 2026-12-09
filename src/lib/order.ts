import type { OrderStatus, PaymentKind, Dept } from "@/generated/prisma/client";

export const STATUS_FLOW: OrderStatus[] = [
  "PO_RECEIVED",
  "PI_ISSUED",
  "IN_PRODUCTION",
  "PRODUCED",
  "SHIPPED",
  "CLOSED",
];

export const STATUS_LABEL: Record<OrderStatus, string> = {
  PO_RECEIVED: "PO 접수",
  PI_ISSUED: "PI 발행",
  IN_PRODUCTION: "생산중",
  PRODUCED: "생산완료",
  SHIPPED: "출고완료",
  CLOSED: "종결",
  CANCELLED: "취소",
};

// 회사 시스템용 진한 단색 배지
export const STATUS_BADGE: Record<OrderStatus, string> = {
  PO_RECEIVED: "bg-slate-600 text-white",
  PI_ISSUED: "bg-blue-800 text-white",
  IN_PRODUCTION: "bg-green-800 text-white",
  PRODUCED: "bg-teal-800 text-white",
  SHIPPED: "bg-orange-700 text-white",
  CLOSED: "bg-gray-900 text-white",
  CANCELLED: "bg-gray-300 text-gray-700 line-through",
};

export const PAYMENT_KIND_LABEL: Record<PaymentKind, string> = {
  ADVANCE: "선수금",
  BALANCE: "잔금",
  OTHER: "기타",
};

export const DEPT_LABEL: Record<Dept, string> = {
  SEOUL: "서울 무역부",
  CHEONGJU: "청주 무역부",
};

type Item = { quantity: number; unitPrice: { toNumber(): number } | number };

export function itemAmount(i: Item) {
  const price = typeof i.unitPrice === "number" ? i.unitPrice : i.unitPrice.toNumber();
  return i.quantity * price;
}

export function orderTotal(items: Item[]) {
  return items.reduce((s, i) => s + itemAmount(i), 0);
}

export function orderQty(items: { quantity: number }[]) {
  return items.reduce((s, i) => s + i.quantity, 0);
}

/** 입금 상태: 완납 / 부분입금 / 미입금 / 연체 */
export function paymentState(
  p: { amount: { toNumber(): number }; paidAmount: { toNumber(): number }; dueDate: Date },
  todayDate: Date,
) {
  const amount = p.amount.toNumber();
  const paid = p.paidAmount.toNumber();
  if (paid >= amount) return "PAID" as const;
  if (p.dueDate < todayDate) return "OVERDUE" as const;
  if (paid > 0) return "PARTIAL" as const;
  return "UNPAID" as const;
}

export const PAYMENT_STATE_LABEL = {
  PAID: "입금완료",
  PARTIAL: "부분입금",
  UNPAID: "미입금",
  OVERDUE: "연체",
} as const;

export const PAYMENT_STATE_BADGE = {
  PAID: "bg-green-800 text-white",
  PARTIAL: "bg-amber-600 text-white",
  UNPAID: "bg-slate-500 text-white",
  OVERDUE: "bg-red-700 text-white",
} as const;
