import { sql } from "drizzle-orm";
import {
  bigint,
  bigserial,
  boolean,
  integer,
  jsonb,
  index,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import type { PostSnapshot } from "../posts/snapshot";
import type { Report } from "../report/types";

/** 내부 키는 github_id — login 은 바뀔 수 있다. */
export const users = pgTable(
  "users",
  {
    githubId: bigint("github_id", { mode: "number" }).primaryKey(),
    login: text("login").notNull(),
    name: text("name"),
    avatarUrl: text("avatar_url").notNull(),
    githubCreatedAt: timestamp("github_created_at", { withTimezone: true }).notNull(),
    /** 공유 링크 공개 여부. 기본 비공개, 공유 버튼을 누를 때 공개로 전환. */
    isPublic: boolean("is_public").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("users_login_lower_idx").on(sql`lower(${t.login})`)],
);

export const reports = pgTable("reports", {
  githubId: bigint("github_id", { mode: "number" })
    .primaryKey()
    .references(() => users.githubId, { onDelete: "cascade" }),
  version: integer("version").notNull(),
  payload: jsonb("payload").$type<Report>().notNull(),
  analyzedAt: timestamp("analyzed_at", { withTimezone: true }).notNull(),
});

/**
 * 자랑 게시판 글. 사용자 × 시대당 1개 (다시 올리면 갱신).
 * snapshot 은 게시 시점의 기록 — 이후 재분석해도 글 내용은 바뀌지 않는다.
 */
export const posts = pgTable(
  "posts",
  {
    id: text("id").primaryKey(),
    githubId: bigint("github_id", { mode: "number" })
      .notNull()
      .references(() => users.githubId, { onDelete: "cascade" }),
    era: text("era").notNull(),
    /** 미리 정해둔 자랑 문구 키 (lib/posts/phrases.ts). 자유 입력이 없어 신고·검토가 필요 없다 */
    phrase: text("phrase").notNull(),
    snapshot: jsonb("snapshot").$type<PostSnapshot>().notNull(),
    likeCount: integer("like_count").notNull().default(0),
    /** 관리자 숨김 시각. null 이면 노출 */
    hiddenAt: timestamp("hidden_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("posts_user_era_idx").on(t.githubId, t.era),
    index("posts_created_idx").on(t.createdAt),
    index("posts_popular_idx").on(t.likeCount, t.createdAt),
  ],
);

/** 리스펙(좋아요). 사용자당 글 하나에 1회. */
export const postLikes = pgTable(
  "post_likes",
  {
    postId: text("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    githubId: bigint("github_id", { mode: "number" }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.postId, t.githubId] }), index("post_likes_user_idx").on(t.githubId)],
);

/**
 * 제품 지표용 이벤트 (자체 수집, 외부 분석 도구 없음).
 * actor = "gh:<githubId>" 또는 "anon:<익명 쿠키 ID>" — 개인 식별 정보는 담지 않는다.
 */
export const events = pgTable(
  "events",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    name: text("name").notNull(),
    actor: text("actor").notNull(),
    githubId: bigint("github_id", { mode: "number" }),
    props: jsonb("props").$type<Record<string, string | number | boolean>>().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("events_name_created_idx").on(t.name, t.createdAt)],
);
