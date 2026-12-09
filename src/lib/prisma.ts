import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { runtimeDb } from "@/lib/db-url";

// 개발 모드의 핫 리로드 때마다 커넥션이 새로 생기지 않도록 전역에 캐싱합니다.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createPrismaClient() {
  const raw = process.env.DATABASE_URL;
  if (!raw) throw new Error("DATABASE_URL 환경변수가 없습니다.");

  // 스키마(기본 tradelink)·SSL 처리는 src/lib/db-url.ts 참고
  const { connectionString, ssl, schema } = runtimeDb(raw);
  const adapter = new PrismaPg({ connectionString, ssl, max: 5 }, { schema });
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
