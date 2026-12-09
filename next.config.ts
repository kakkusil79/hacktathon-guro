import type { NextConfig } from "next";

// 내부 업무 시스템: 모든 화면이 로그인 사용자별 실시간 데이터라 Cache Components는 사용하지 않습니다.
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
