"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// 주요 탭: 굵고 큰 글자, 메인 컬러 한 가지로 통일
const TABS = [
  { href: "/", label: "대시보드", match: (p: string) => p === "/" },
  { href: "/orders", label: "오더현황", match: (p: string) => p.startsWith("/orders") },
  { href: "/production", label: "생산현황", match: (p: string) => p.startsWith("/production") },
  { href: "/shipping", label: "출고·선적", match: (p: string) => p.startsWith("/shipping") },
  { href: "/payments", label: "입금현황", match: (p: string) => p.startsWith("/payments") },
];

export function MainTabs() {
  const pathname = usePathname();
  return (
    <nav className="no-print border-b-[3px] border-brand bg-white">
      <ul className="mx-auto flex max-w-[1400px] gap-1.5 overflow-x-auto px-4 pt-3">
        {TABS.map((t) => {
          const active = t.match(pathname);
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={`block rounded-t-lg px-7 py-3 text-lg font-extrabold whitespace-nowrap transition-colors ${
                  active
                    ? "bg-brand text-white"
                    : "text-brand hover:bg-brand-50"
                }`}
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
