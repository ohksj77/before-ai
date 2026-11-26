import "server-only";

import { sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "./db";
import type { EraKey } from "./eras";
import { CERTIFIED_COUNT_TAG } from "./stats";

/** 순위를 보여줄 최소 동기 수 — 너무 적으면 순위가 의미 없고 개인이 드러난다 */
export function cohortMinUsers(): number {
  const n = Number(process.env.COHORT_MIN_USERS);
  return Number.isInteger(n) && n >= 0 ? n : 30;
}

export interface CohortRank {
  year: number;
  size: number;
  /** 나보다 기여가 많은 사람 수 */
  above: number;
}

/**
 * 같은 해 가입한 인증자(동기) 중 해당 시대 기여 순위.
 * (year, era, value) 별로 캐시 — 같은 값이면 같은 순위라 캐시 적중률이 높다.
 */
export async function getCohortRank(year: number, era: EraKey, value: number): Promise<CohortRank | null> {
  "use cache";
  cacheTag(CERTIFIED_COUNT_TAG);
  cacheLife("hours");
  try {
    const rows = (await getDb().execute(sql`
      select count(*) as size,
             count(*) filter (where (r.payload->'eras'->${era}->'totals'->>'all')::int > ${value}) as above
      from reports r
      join users u on u.github_id = r.github_id
      where r.github_id > 0
        and extract(year from u.github_created_at) = ${year}
        and jsonb_typeof(r.payload->'eras'->${era}) = 'object'
    `)) as unknown as { size: string; above: string }[];
    const r = rows[0];
    return r ? { year, size: Number(r.size), above: Number(r.above) } : null;
  } catch (e) {
    console.error("[cohort] rank failed", e);
    return null;
  }
}
