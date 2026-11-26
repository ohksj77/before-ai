import "server-only";

import { sql } from "drizzle-orm";
import { getDb } from "../db";

export interface Metrics {
  days: number;
  landingVisitors: number;
  loginStarts: number;
  loginSuccess: number;
  newCerts: number;
  analyzedUsers: number;
  analyses: number;
  failures: number;
  p95Ms: number | null;
  ownerViewers: number;
  ownerCompleted: number;
  sharers: number;
  posts: number;
  likes: number;
  badgeCopies: number;
}

/** 기획서 8장 성공 지표 — 한 번의 스캔으로 FILTER 집계 */
export async function getMetrics(days: number): Promise<Metrics> {
  const rows = await getDb().execute<Record<string, string | number | null>>(sql`
    select
      count(distinct actor)     filter (where name = 'page_view' and props->>'page' = 'landing')                     as landing_visitors,
      count(distinct actor)     filter (where name = 'login_start')                                                  as login_starts,
      count(distinct github_id) filter (where name = 'login_success')                                                as login_success,
      count(*)                  filter (where name = 'analysis_complete' and props->>'isNew' = 'true')               as new_certs,
      count(distinct github_id) filter (where name = 'analysis_complete')                                            as analyzed_users,
      count(*)                  filter (where name = 'analysis_complete' and props->>'cached' = 'false')             as analyses,
      count(*)                  filter (where name = 'analysis_failed')                                              as failures,
      percentile_cont(0.95) within group (order by (props->>'ms')::float)
                                filter (where name = 'analysis_complete' and props->>'cached' = 'false')             as p95_ms,
      count(distinct github_id) filter (where name = 'page_view' and props->>'page' = 'report' and props->>'owner' = 'true') as owner_viewers,
      count(distinct github_id) filter (where name = 'report_end_reached' and props->>'owner' = 'true')              as owner_completed,
      count(distinct github_id) filter (where name = 'share_click'
                                          and (props->>'owner' = 'true' or props->>'kind' in ('post', 'vs')))        as sharers,
      count(*)                  filter (where name = 'post_create' and props->>'updated' = 'false')                  as posts,
      count(*)                  filter (where name = 'post_like' and props->>'liked' = 'true')                       as likes,
      count(*)                  filter (where name = 'badge_copy')                                                   as badge_copies
    from events
    where created_at >= now() - make_interval(days => ${days})
  `);
  const r = rows[0] ?? {};
  const n = (k: string) => Number(r[k] ?? 0);
  return {
    days,
    landingVisitors: n("landing_visitors"),
    loginStarts: n("login_starts"),
    loginSuccess: n("login_success"),
    newCerts: n("new_certs"),
    analyzedUsers: n("analyzed_users"),
    analyses: n("analyses"),
    failures: n("failures"),
    p95Ms: r.p95_ms === null || r.p95_ms === undefined ? null : Number(r.p95_ms),
    ownerViewers: n("owner_viewers"),
    ownerCompleted: n("owner_completed"),
    sharers: n("sharers"),
    posts: n("posts"),
    likes: n("likes"),
    badgeCopies: n("badge_copies"),
  };
}
