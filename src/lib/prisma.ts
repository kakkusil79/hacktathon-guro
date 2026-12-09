import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

// 개발 모드의 핫 리로드 때마다 커넥션이 새로 생기지 않도록 전역에 캐싱합니다.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createPrismaClient() {
  const raw = process.env.DATABASE_URL;
  if (!raw) throw new Error("DATABASE_URL 환경변수가 없습니다.");

  // `?schema=tradelink` : 다른 앱과 같은 DB를 쓸 때 TradeLink 테이블을 별도 스키마에 둡니다.
  // (prisma migrate 도 같은 파라미터를 읽어 그 스키마에 테이블을 만듭니다)
  const url = new URL(raw);
  const schema = url.searchParams.get("schema") ?? undefined;
  url.searchParams.delete("schema");

  // `sslmode=require` : libpq 와 같은 의미(암호화 O, 인증서 체인 검증 X)로 맞춥니다.
  // Supabase 풀러는 자체 CA 인증서를 써서 node-pg 기본 검증에 실패하기 때문입니다.
  const sslmode = url.searchParams.get("sslmode");
  url.searchParams.delete("sslmode");
  const ssl = sslmode === "require" ? { rejectUnauthorized: false } : undefined;

  const adapter = new PrismaPg({ connectionString: url.toString(), ssl, max: 5 }, { schema });
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
