import Link from "next/link";
import type { ReactNode } from "react";
import type { OrderStatus } from "@/generated/prisma/client";
import { STATUS_BADGE, STATUS_LABEL } from "@/lib/order";
import { daysFromToday } from "@/lib/format";

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`badge ${STATUS_BADGE[status]}`}>{STATUS_LABEL[status]}</span>;
}

export function PageTitle({
  title,
  desc,
  actions,
}: {
  title: string;
  desc?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="border-l-[6px] border-brand pl-3">
        <h1 className="text-2xl font-extrabold text-gray-900">{title}</h1>
        {desc && <p className="mt-0.5 text-sm text-gray-600">{desc}</p>}
      </div>
      {actions && <div className="flex gap-2">{actions}</div>}
    </div>
  );
}

/** 대시보드/목록 상단 요약 숫자 — 클릭 시 상세 목록으로 이동 */
export function StatCard({
  label,
  value,
  sub,
  alert,
  href,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  /** 지연·연체 등 주의가 필요한 건이 있을 때 숫자만 빨간색으로 */
  alert?: boolean;
  href?: string;
}) {
  const body = (
    <div className="card h-full border-t-4 border-t-brand p-4 transition-shadow hover:shadow-md">
      <p className="text-sm font-bold text-gray-600">{label}</p>
      <p className={`mt-1 text-3xl font-extrabold tabular-nums ${alert ? "text-red-700" : "text-brand"}`}>
        {value}
      </p>
      {sub && <p className="mt-1 text-xs text-gray-500">{sub}</p>}
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="px-4 py-10 text-center text-sm text-gray-500">{children}</p>;
}

/** 필터 링크 버튼 묶음 */
export function FilterLinks({
  options,
  current,
}: {
  options: { key: string; label: string; href: string; count?: number }[];
  current: string;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <Link
          key={o.key}
          href={o.href}
          className={`rounded border px-3 py-1.5 text-sm font-semibold ${
            o.key === current
              ? "border-brand bg-brand text-white"
              : "border-gray-300 bg-white text-gray-700 hover:bg-gray-100"
          }`}
        >
          {o.label}
          {o.count !== undefined && <span className="ml-1 opacity-75">{o.count}</span>}
        </Link>
      ))}
    </div>
  );
}

export function DdayText({ date, warnDays = 7 }: { date: Date | null; warnDays?: number }) {
  if (!date) return null;
  const diff = daysFromToday(date);
  const cls = diff < 0 ? "text-red-700" : diff <= warnDays ? "text-orange-700" : "text-gray-500";
  const label = diff === 0 ? "D-day" : diff > 0 ? `D-${diff}` : `D+${-diff}`;
  return <span className={`ml-1 text-xs font-bold ${cls}`}>{label}</span>;
}
