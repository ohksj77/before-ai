import Link from "next/link";
import { getEra, type EraKey } from "@/lib/eras";
import { phraseText } from "@/lib/posts/phrases";
import type { PostSnapshot } from "@/lib/posts/snapshot";
import { ARCHETYPES, ERA_BADGES, formatDate, formatNumber, heroLabel, relativeTime } from "@/lib/report/copy";
import { Avatar } from "./Avatar";
import { LikeButton } from "./LikeButton";

export interface PostCardData {
  id: string;
  era: EraKey;
  /** 자랑 문구 키 */
  phrase: string;
  snapshot: PostSnapshot;
  likeCount: number;
  likedByViewer: boolean;
  createdAt: Date | string;
}

interface Props {
  post: PostCardData;
  loggedIn: boolean;
  /** 상세 페이지에선 크게, 글 링크 없이 */
  variant?: "feed" | "detail" | "preview";
  /** 작성자 본인일 때 보여줄 추가 액션 (삭제 버튼 등) */
  actions?: React.ReactNode;
}

/** 자랑 게시판 글 카드 — 서버 전용 코드에 의존하지 않아 작성 미리보기에서도 쓴다. */
export function PostCard({ post, loggedIn, variant = "feed", actions }: Props) {
  const { snapshot: s } = post;
  const era = getEra(post.era);
  const badge = ERA_BADGES[s.eraBadge];
  const big = variant === "detail";
  const href = `/p/${encodeURIComponent(post.id)}`;

  return (
    <article className="flex h-full flex-col rounded-xl border border-line bg-surface p-5 transition-colors hover:border-phosphor/40">
      <header className="flex items-center gap-3">
        <Avatar src={s.user.avatarUrl} login={s.user.login} size={big ? 48 : 40} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold">{s.user.name ?? s.user.login}</p>
          <p className="truncate font-mono text-xs text-muted">
            @{s.user.login} ·{" "}
            {variant === "feed" ? (
              <Link href={href} className="hover:text-ink hover:underline">
                {relativeTime(post.createdAt)}
              </Link>
            ) : (
              relativeTime(post.createdAt)
            )}
          </p>
        </div>
        <span className="shrink-0 rounded-full border border-amber/50 px-2.5 py-0.5 font-mono text-xs text-amber">
          {era.label} · {era.title}
        </span>
      </header>

      <p className={`mt-4 font-bold leading-snug ${big ? "text-2xl" : "text-lg"}`}>
        <span aria-hidden className="mr-1 text-phosphor">&gt;</span>
        {phraseText(post.phrase)}
      </p>

      <div className="mt-4 rounded-lg border border-line bg-bg/60 p-4">
        {s.stats ? (
          <>
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-xs text-muted">{heroLabel(post.era)}</p>
                <p className={`glow font-mono font-semibold text-phosphor ${big ? "text-5xl" : "text-3xl"}`}>
                  {formatNumber(s.stats.all)}
                  <span className="ml-1 text-base text-ink-2">회</span>
                </p>
              </div>
              <p className="text-sm text-ink-2">
                <span aria-hidden>{ARCHETYPES[s.stats.archetype].emoji}</span> {ARCHETYPES[s.stats.archetype].title}
              </p>
            </div>
            <dl className="mt-3 grid grid-cols-1 gap-1 text-xs text-ink-2">
              <div className="flex gap-2">
                <dt className="shrink-0 text-muted">언어</dt>
                <dd className="min-w-0 truncate">
                  {s.stats.topLanguages.map((l) => `${l.name} ${l.percent}%`).join(" · ") || "—"}
                </dd>
              </div>
              <div className="flex gap-2">
                <dt className="shrink-0 text-muted">최다 기여일</dt>
                <dd>{s.stats.peakDay ? `${formatDate(s.stats.peakDay.date)} · ${s.stats.peakDay.count}회` : "—"}</dd>
              </div>
            </dl>
          </>
        ) : (
          <p className="text-ink-2">
            <span aria-hidden>{ERA_BADGES.native.emoji}</span> AI와 함께 태어난 신인류(AI Native)
          </p>
        )}
        {post.era === "ba" && (
          <p className="mt-3 text-xs text-amber">
            <span aria-hidden>{badge.emoji}</span> {badge.title}
          </p>
        )}
        {s.oldestCommit && (
          <p className="mt-3 truncate border-t border-line pt-3 font-mono text-xs">
            <span className="text-muted">{formatDate(s.oldestCommit.date)} 첫 커밋 </span>
            <span className="text-phosphor">&quot;{s.oldestCommit.message}&quot;</span>
          </p>
        )}
      </div>

      <footer className="mt-auto flex items-center justify-between gap-2 pt-4">
        <LikeButton
          postId={post.id}
          initialLiked={post.likedByViewer}
          initialCount={post.likeCount}
          loggedIn={loggedIn}
          disabled={variant === "preview"}
        />
        <div className="flex items-center gap-3 text-sm text-muted">
          {actions}
          {variant === "feed" && (
            <Link href={href} className="hover:text-ink">
              글 보기 →
            </Link>
          )}
        </div>
      </footer>
    </article>
  );
}
