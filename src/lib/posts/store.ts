import "server-only";

import { randomBytes } from "node:crypto";
import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { getDb, schema } from "../db";
import type { EraKey } from "../eras";
import type { PostSnapshot } from "./snapshot";

const { posts, postLikes } = schema;

export const PAGE_SIZE = 24;

export type FeedSort = "latest" | "popular";

export interface Post {
  id: string;
  githubId: number;
  era: EraKey;
  /** 자랑 문구 키 (lib/posts/phrases.ts) */
  phrase: string;
  snapshot: PostSnapshot;
  likeCount: number;
  createdAt: Date;
  hidden: boolean;
  /** 현재 보는 사람이 리스펙했는지 */
  likedByViewer: boolean;
}

function newId(): string {
  return randomBytes(8).toString("base64url");
}

/** 사용자 × 시대당 1개. 이미 있으면 내용만 갱신하고 리스펙은 유지한다. */
export async function upsertPost(input: {
  githubId: number;
  era: EraKey;
  phrase: string;
  snapshot: PostSnapshot;
}): Promise<{ id: string; created: boolean }> {
  const now = new Date();
  const rows = await getDb()
    .insert(posts)
    .values({ id: newId(), ...input })
    .onConflictDoUpdate({
      target: [posts.githubId, posts.era],
      set: { phrase: input.phrase, snapshot: input.snapshot, updatedAt: now },
    })
    // xmax = 0 이면 INSERT, 아니면 ON CONFLICT UPDATE 로 갱신된 행
    .returning({ id: posts.id, created: sql<boolean>`(xmax = 0)` });
  return rows[0];
}

type Row = typeof posts.$inferSelect;

async function withLikes(rows: Row[], viewerId?: number): Promise<Post[]> {
  let liked = new Set<string>();
  if (viewerId && rows.length) {
    const likes = await getDb()
      .select({ postId: postLikes.postId })
      .from(postLikes)
      .where(and(eq(postLikes.githubId, viewerId), inArray(postLikes.postId, rows.map((r) => r.id))));
    liked = new Set(likes.map((l) => l.postId));
  }
  return rows.map((r) => ({
    id: r.id,
    githubId: r.githubId,
    era: r.era as EraKey,
    phrase: r.phrase,
    snapshot: r.snapshot,
    likeCount: r.likeCount,
    createdAt: r.createdAt,
    hidden: r.hiddenAt !== null,
    likedByViewer: liked.has(r.id),
  }));
}

export async function listPosts(opts: {
  sort: FeedSort;
  era?: EraKey;
  page: number;
  viewerId?: number;
}): Promise<{ posts: Post[]; hasMore: boolean }> {
  const order =
    opts.sort === "popular"
      ? [desc(posts.likeCount), desc(posts.createdAt)]
      : [desc(posts.createdAt)];
  const rows = await getDb()
    .select()
    .from(posts)
    .where(and(isNull(posts.hiddenAt), opts.era ? eq(posts.era, opts.era) : undefined))
    .orderBy(...order)
    .limit(PAGE_SIZE + 1)
    .offset((opts.page - 1) * PAGE_SIZE);
  return {
    posts: await withLikes(rows.slice(0, PAGE_SIZE), opts.viewerId),
    hasMore: rows.length > PAGE_SIZE,
  };
}

export async function getPost(id: string, viewerId?: number): Promise<Post | null> {
  const rows = await getDb().select().from(posts).where(eq(posts.id, id)).limit(1);
  return rows[0] ? (await withLikes(rows, viewerId))[0] : null;
}

export async function listPostsByUser(githubId: number): Promise<Post[]> {
  const rows = await getDb()
    .select()
    .from(posts)
    .where(eq(posts.githubId, githubId))
    .orderBy(desc(posts.createdAt));
  return withLikes(rows, githubId);
}

/** 본인 글만 삭제된다. 삭제됐으면 true. */
export async function deletePost(id: string, githubId: number): Promise<boolean> {
  const rows = await getDb()
    .delete(posts)
    .where(and(eq(posts.id, id), eq(posts.githubId, githubId)))
    .returning({ id: posts.id });
  return rows.length > 0;
}

/** 리스펙 토글. 글이 없으면 null. */
export async function toggleLike(
  postId: string,
  githubId: number,
): Promise<{ liked: boolean; likeCount: number } | null> {
  return getDb().transaction(async (tx) => {
    // 글 행을 잠가 동시 토글 시 like_count 가 어긋나지 않게 한다
    const target = await tx
      .select({ id: posts.id })
      .from(posts)
      .where(and(eq(posts.id, postId), isNull(posts.hiddenAt)))
      .for("update");
    if (!target.length) return null;

    const inserted = await tx
      .insert(postLikes)
      .values({ postId, githubId })
      .onConflictDoNothing()
      .returning({ postId: postLikes.postId });

    const liked = inserted.length > 0;
    if (!liked) {
      await tx
        .delete(postLikes)
        .where(and(eq(postLikes.postId, postId), eq(postLikes.githubId, githubId)));
    }
    const rows = await tx
      .update(posts)
      .set({ likeCount: sql`greatest(${posts.likeCount} + ${liked ? 1 : -1}, 0)` })
      .where(eq(posts.id, postId))
      .returning({ likeCount: posts.likeCount });
    return rows[0] ? { liked, likeCount: rows[0].likeCount } : null;
  });
}

/** 관리자: 최근 게시글 (숨김 포함) */
export async function listRecentPostsForAdmin(limit = 50): Promise<Post[]> {
  const rows = await getDb().select().from(posts).orderBy(desc(posts.createdAt)).limit(limit);
  return withLikes(rows);
}

/** 관리자: 숨김/복구 */
export async function setPostHidden(postId: string, hidden: boolean): Promise<boolean> {
  const rows = await getDb()
    .update(posts)
    .set({ hiddenAt: hidden ? new Date() : null })
    .where(eq(posts.id, postId))
    .returning({ id: posts.id });
  return rows.length > 0;
}

/** 관리자: 영구 삭제 */
export async function adminDeletePost(postId: string): Promise<boolean> {
  const rows = await getDb().delete(posts).where(eq(posts.id, postId)).returning({ id: posts.id });
  return rows.length > 0;
}
