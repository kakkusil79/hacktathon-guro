"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// 주요 탭: 굵고 큰 글자, 탭마다 고유 색상
const TABS = [
  { href: "/", label: "대시보드", color: "#334155", match: (p: string) => p === "/" },
  { href: "/orders", label: "오더현황", color: "#1e40af", match: (p: string) => p.startsWith("/orders") },
  { href: "/production", label: "생산현황", color: "#166534", match: (p: string) => p.startsWith("/production") },
  { href: "/shipping", label: "출고·선적", color: "#c2410c", match: (p: string) => p.startsWith("/shipping") },
  { href: "/payments", label: "입금현황", color: "#991b1b", match: (p: string) => p.startsWith("/payments") },
];

export function MainTabs() {
  const pathname = usePathname();
  return (
    <nav className="no-print border-b-4 border-brand bg-white">
      <ul className="mx-auto flex max-w-[1400px] gap-1 overflow-x-auto px-4 pt-3">
        {TABS.map((t) => {
          const active = t.match(pathname);
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                className="block rounded-t-md border-x border-t-4 px-6 py-3 text-lg font-extrabold whitespace-nowrap transition-colors"
                style={
                  active
                    ? { background: t.color, borderColor: t.color, color: "#fff" }
                    : { borderColor: t.color, borderLeftColor: "#d1d5db", borderRightColor: "#d1d5db", color: t.color }
                }
              >
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
