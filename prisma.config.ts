import "dotenv/config";
import { defineConfig } from "prisma/config";
import { migrationUrl } from "./src/lib/db-url";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // 스키마 기본값(tradelink), Supabase 6543 → 5432 변환은 src/lib/db-url.ts 참고
    url: migrationUrl(process.env["DATABASE_URL"]),
  },
});
