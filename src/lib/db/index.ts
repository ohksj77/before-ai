import "server-only";

import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

type Db = PostgresJsDatabase<typeof schema>;

const globalForDb = globalThis as unknown as { db?: Db };

/** 지연 초기화 — 빌드 시점에 DATABASE_URL 이 없어도 import 는 안전하다. */
export function getDb(): Db {
  if (globalForDb.db) return globalForDb.db;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
  const sql = postgres(url, {
    // Supabase 트랜잭션 풀러(Supavisor, 6543)는 prepared statement 를 지원하지 않는다
    prepare: false,
    // 연결 하나에 쿼리를 이어 보내는 파이프라이닝을 끈다. 동시 쿼리가 연결 수보다 많을 때
    // postgres.js 가 파이프라이닝을 하는데, Supavisor 트랜잭션 모드에서는 응답이 오지 않아 멈춘다.
    // (재현: max=3 에 7개 동시 쿼리 → 무한 대기 / max_pipeline=1 이면 대기열로 처리)
    max_pipeline: 1,
    // 서버리스 인스턴스가 여러 개 뜨므로 인스턴스당 연결은 적게
    max: process.env.NODE_ENV === "production" ? 3 : 2,
    idle_timeout: 20,
    ssl: local ? false : "require",
  });
  globalForDb.db = drizzle(sql, { schema });
  return globalForDb.db;
}

export { schema };
