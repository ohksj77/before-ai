import "server-only";

import { count, gt, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { getDb, schema } from "./db";

/** 인증자 수 캐시 태그 — 인증서 생성·계정 삭제 시 무효화한다. */
export const CERTIFIED_COUNT_TAG = "certified-count";

/**
 * 지금까지 인증서를 만든 개발자 수.
 * 랜딩 정적 셸에 포함되도록 캐시하고, 변경 시 태그로 갱신한다.
 * DB 장애·빌드 환경에서 DB가 없을 때도 랜딩이 깨지지 않도록 null 을 돌려준다.
 */
export async function getCertifiedCount(): Promise<number | null> {
  "use cache";
  cacheTag(CERTIFIED_COUNT_TAG);
  cacheLife("minutes");
  try {
    const [row] = await getDb()
      .select({ n: count() })
      .from(schema.reports)
      // github_id <= 0 은 데모·개발용 가상 사용자
      .where(gt(schema.reports.githubId, 0));
    return row?.n ?? 0;
  } catch (e) {
    console.error("[stats] certified count failed", e);
    return null;
  }
}

/** 전체 통계 페이지 공개 최소 인증자 수 — 소수일 때 개인이 드러나지 않도록 */
export function statsMinUsers(): number {
  const n = Number(process.env.STATS_MIN_USERS);
  return Number.isInteger(n) && n >= 0 ? n : 10;
}

/** 첫 커밋 메시지는 이 인원 이상이 같은 메시지일 때만 노출 (k-익명성) */
export const MESSAGE_MIN_USERS = 3;

export interface Bucket {
  key: string;
  n: number;
}

export interface GlobalStats {
  users: number;
  baUsers: number;
  baTotal: number;
  baAvg: number;
  badges: Bucket[];
  archetypes: Bucket[];
  languages: Bucket[];
  firstCommits: Bucket[];
  firstCommitTotal: number;
  joinYears: Bucket[];
  eraAvg: { era: string; avg: number; users: number }[];
  maxPeakDay: number;
  maxStreak: number;
}

type Row = Record<string, unknown>;

/** 인증자 전체 익명 집계 (데모·가상 사용자 제외). 시간 단위 캐시 + 인증 시 태그 무효화 */
export async function getGlobalStats(): Promise<GlobalStats | null> {
  "use cache";
  cacheTag(CERTIFIED_COUNT_TAG);
  cacheLife("hours");
  try {
    const db = getDb();
    const q = async (query: ReturnType<typeof sql>) => (await db.execute<Row>(query)) as unknown as Row[];
    const buckets = (rows: Row[]): Bucket[] => rows.map((r) => ({ key: String(r.k), n: Number(r.n) }));
    const ba = sql`r.payload->'eras'->'ba'`;
    const real = sql`r.github_id > 0`;

    const [summary, badges, archetypes, languages, firstCommits, joinYears, eraAvg] = await Promise.all([
      q(sql`
        select count(*) as users,
               count(*) filter (where jsonb_typeof(${ba}) = 'object') as ba_users,
               coalesce(sum((${ba}->'totals'->>'all')::int), 0) as ba_total,
               coalesce(avg((${ba}->'totals'->>'all')::int), 0) as ba_avg,
               coalesce(max((${ba}->'peakDay'->>'count')::int), 0) as max_peak,
               coalesce(max((${ba}->>'longestStreak')::int), 0) as max_streak,
               count(*) filter (where r.payload->'genesis'->'oldestCommit' is not null
                                  and jsonb_typeof(r.payload->'genesis'->'oldestCommit') = 'object') as first_commit_total
        from reports r where ${real}`),
      q(sql`select r.payload->>'eraBadge' as k, count(*) as n from reports r where ${real} group by 1 order by 2 desc`),
      q(sql`select ${ba}->>'archetype' as k, count(*) as n from reports r
            where ${real} and jsonb_typeof(${ba}) = 'object' group by 1 order by 2 desc`),
      q(sql`select ${ba}->'topLanguages'->0->>'name' as k, count(*) as n from reports r
            where ${real} and ${ba}->'topLanguages'->0->>'name' is not null group by 1 order by 2 desc limit 8`),
      q(sql`select lower(trim(r.payload->'genesis'->'oldestCommit'->>'message')) as k, count(*) as n from reports r
            where ${real} and r.payload->'genesis'->'oldestCommit'->>'message' is not null
            group by 1 having count(*) >= ${MESSAGE_MIN_USERS} order by 2 desc limit 10`),
      q(sql`select extract(year from u.github_created_at)::int as k, count(*) as n
            from reports r join users u on u.github_id = r.github_id where ${real} group by 1 order by 1`),
      q(sql`select e.era, avg((r.payload->'eras'->e.era->'totals'->>'all')::int) as avg, count(*) as users
            from reports r cross join (values ('2023'), ('2024'), ('2025')) as e(era)
            where ${real} and jsonb_typeof(r.payload->'eras'->e.era) = 'object'
            group by e.era order by e.era`),
    ]);
    const s = summary[0] ?? {};
    return {
      users: Number(s.users ?? 0),
      baUsers: Number(s.ba_users ?? 0),
      baTotal: Number(s.ba_total ?? 0),
      baAvg: Math.round(Number(s.ba_avg ?? 0)),
      maxPeakDay: Number(s.max_peak ?? 0),
      maxStreak: Number(s.max_streak ?? 0),
      firstCommitTotal: Number(s.first_commit_total ?? 0),
      badges: buckets(badges),
      archetypes: buckets(archetypes),
      languages: buckets(languages),
      firstCommits: buckets(firstCommits),
      joinYears: buckets(joinYears),
      eraAvg: eraAvg.map((r) => ({ era: String(r.era), avg: Math.round(Number(r.avg)), users: Number(r.users) })),
    };
  } catch (e) {
    console.error("[stats] global stats failed", e);
    return null;
  }
}
