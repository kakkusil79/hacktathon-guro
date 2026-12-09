import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TradeLink · 무역부 통합관리",
  description: "서울–청주 무역부 오더·생산·출고·입금 통합관리",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
