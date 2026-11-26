import "server-only";

import { and, eq, inArray, ne, sql } from "drizzle-orm";
import { getDb, schema } from "../db";
import { REPORT_VERSION, type Report } from "./types";

const { users, reports, posts, postLikes } = schema;

/**
 * 재분석 쿨다운. 호출 비용은 사용자 본인 토큰 한도에서 나가므로 길 필요는 없고,
 * Private contributions 설정 변경 후 "켜고 다시 분석" 흐름을 막지 않을 만큼만 둔다.
 */
export const REANALYZE_COOLDOWN_MS = 10 * 60 * 1000;

export interface StoredReport {
  report: Report;
  isPublic: boolean;
  analyzedAt: Date;
}

export async function saveReport(report: Report): Promise<void> {
  const db = getDb();
  const { githubId, login, name, avatarUrl, createdAt } = report.user;
  const now = new Date();

  await db.transaction(async (tx) => {
    // login 을 바꾼 다른 사용자가 이 login 을 쥐고 있으면 비워준다 (lower(login) unique).
    await tx
      .update(users)
      .set({ login: sql`${users.login} || ':' || ${users.githubId}` })
      .where(and(sql`lower(${users.login}) = lower(${login})`, ne(users.githubId, githubId)));

    await tx
      .insert(users)
      .values({ githubId, login, name, avatarUrl, githubCreatedAt: new Date(createdAt) })
      .onConflictDoUpdate({
        target: users.githubId,
        set: { login, name, avatarUrl, updatedAt: now },
      });

    await tx
      .insert(reports)
      .values({ githubId, version: REPORT_VERSION, payload: report, analyzedAt: now })
      .onConflictDoUpdate({
        target: reports.githubId,
        set: { version: REPORT_VERSION, payload: report, analyzedAt: now },
      });
  });
}

async function findBy(where: ReturnType<typeof eq>): Promise<StoredReport | null> {
  const rows = await getDb()
    .select({
      payload: reports.payload,
      version: reports.version,
      analyzedAt: reports.analyzedAt,
      isPublic: users.isPublic,
    })
    .from(reports)
    .innerJoin(users, eq(users.githubId, reports.githubId))
    .where(where)
    .limit(1);
  const row = rows[0];
  // 구조가 바뀐 옛 리포트는 없는 것으로 취급 → 재분석 유도
  if (!row || row.version !== REPORT_VERSION) return null;
  return { report: row.payload, isPublic: row.isPublic, analyzedAt: row.analyzedAt };
}

export function findReportByLogin(login: string) {
  return findBy(sql`lower(${users.login}) = lower(${login})`);
}

export function findReportByGithubId(githubId: number) {
  return findBy(eq(users.githubId, githubId));
}

export async function setVisibility(githubId: number, isPublic: boolean): Promise<void> {
  await getDb()
    .update(users)
    .set({ isPublic, updatedAt: new Date() })
    .where(eq(users.githubId, githubId));
}

/**
 * "내 데이터 전부 삭제".
 * reports·posts(와 그 글에 달린 리스펙)는 cascade 로 지워지고,
 * 내가 남의 글에 누른 리스펙은 카운트를 되돌린 뒤 지운다.
 */
export async function deleteUser(githubId: number): Promise<void> {
  await getDb().transaction(async (tx) => {
    const mine = await tx
      .delete(postLikes)
      .where(eq(postLikes.githubId, githubId))
      .returning({ postId: postLikes.postId });
    // (post_id, github_id) 가 PK 라 글마다 최대 1개 → 한 번에 1씩 감소
    if (mine.length) {
      await tx
        .update(posts)
        .set({ likeCount: sql`greatest(${posts.likeCount} - 1, 0)` })
        .where(inArray(posts.id, mine.map((m) => m.postId)));
    }
    await tx.delete(users).where(eq(users.githubId, githubId));
  });
}
