// DATABASE_URL 정규화 — 앱(src/lib/prisma.ts)과 마이그레이션(prisma.config.ts)에서 함께 사용

/** URL 에 schema 가 없을 때 사용할 기본 스키마 (다른 앱의 public 스키마와 섞이지 않도록) */
export const DEFAULT_SCHEMA = "tradelink";

const isSupabasePooler = (u: URL) => u.hostname.endsWith(".pooler.supabase.com");

/**
 * 앱 런타임용: node-pg 에 넘길 연결 정보와 스키마를 분리합니다.
 * - `?schema=` 가 없으면 DEFAULT_SCHEMA
 * - `sslmode=require` 또는 Supabase 주소면 SSL 사용 (libpq 의 require 와 같이 인증서 체인 검증 없음:
 *   Supabase 풀러는 자체 CA 인증서를 써서 node-pg 기본 검증에 실패합니다)
 */
export function runtimeDb(raw: string) {
  const url = new URL(raw);
  const schema = url.searchParams.get("schema") || DEFAULT_SCHEMA;
  url.searchParams.delete("schema");
  url.searchParams.delete("pgbouncer"); // Prisma 전용 옵션, node-pg 에는 불필요

  const sslmode = url.searchParams.get("sslmode");
  url.searchParams.delete("sslmode");
  const useSsl = sslmode === "require" || (sslmode !== "disable" && isSupabasePooler(url));

  return {
    connectionString: url.toString(),
    ssl: useSsl ? { rejectUnauthorized: false } : undefined,
    schema,
  };
}

/**
 * 마이그레이션용 URL.
 * - `?schema=` 가 없으면 DEFAULT_SCHEMA 를 붙입니다.
 * - Supabase Transaction pooler(6543)는 마이그레이션 잠금에서 멈추므로
 *   같은 호스트의 Session pooler(5432)로 바꿉니다. (계정·비밀번호 동일)
 */
export function migrationUrl(raw: string | undefined) {
  if (!raw) return raw;
  const url = new URL(raw);
  if (!url.searchParams.get("schema")) url.searchParams.set("schema", DEFAULT_SCHEMA);
  if (isSupabasePooler(url) && url.port === "6543") {
    url.port = "5432";
    url.searchParams.delete("pgbouncer");
  }
  if (isSupabasePooler(url) && !url.searchParams.has("sslmode")) {
    url.searchParams.set("sslmode", "require");
  }
  return url.toString();
}
