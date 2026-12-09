import type { ReactNode } from "react";

export function AuthShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-1 items-center justify-center bg-brand px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center text-white">
          <p className="text-3xl font-black tracking-tight">TradeLink</p>
          <p className="mt-1 text-sm text-blue-100">서울–청주 무역부 통합관리</p>
        </div>
        <div className="rounded-md bg-white p-7 shadow-lg">
          <h1 className="mb-5 text-lg font-bold text-gray-900">{title}</h1>
          {children}
        </div>
        <p className="mt-6 text-center text-xs text-blue-200">사내 전용 시스템 · 무단 접근 금지</p>
      </div>
    </div>
  );
}
