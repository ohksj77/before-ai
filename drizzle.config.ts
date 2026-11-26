import { defineConfig } from "drizzle-kit";

// DRIZZLE_ENV_FILE 이 있으면 그 파일만 읽는다 (예: 운영 마이그레이션 시 .env.production.local).
// 없으면 로컬 개발용 .env.local / .env 를 읽는다.
const files = process.env.DRIZZLE_ENV_FILE ? [process.env.DRIZZLE_ENV_FILE] : [".env.local", ".env"];
for (const f of files) {
  try {
    process.loadEnvFile(f);
  } catch {}
}

// 마이그레이션은 세션 풀러(5432)·직접 연결로, 앱은 트랜잭션 풀러(6543)로 접속한다.
const url = process.env.MIGRATION_DATABASE_URL ?? process.env.DATABASE_URL;

export default defineConfig({
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: url! },
});
