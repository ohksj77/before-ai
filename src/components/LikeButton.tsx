"use client";

import { useState } from "react";

interface Props {
  postId: string;
  initialLiked: boolean;
  initialCount: number;
  loggedIn: boolean;
  /** 미리보기 등 동작하지 않아야 할 때 */
  disabled?: boolean;
}

export function LikeButton({ postId, initialLiked, initialCount, loggedIn, disabled }: Props) {
  const [liked, setLiked] = useState(initialLiked);
  const [count, setCount] = useState(initialCount);
  const [pending, setPending] = useState(false);

  const base =
    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors";
  const style = liked
    ? `${base} border-phosphor bg-phosphor/10 text-phosphor`
    : `${base} border-line text-ink-2 hover:border-phosphor hover:text-phosphor`;
  const label = (
    <>
      <span aria-hidden>👏</span> 리스펙 <span className="font-mono">{count.toLocaleString("ko-KR")}</span>
    </>
  );

  if (!loggedIn && !disabled) {
    return (
      <a href="/api/auth/login" className={style} title="GitHub로 로그인하고 리스펙 보내기">
        {label}
      </a>
    );
  }

  async function toggle() {
    if (pending || disabled) return;
    setPending(true);
    // 낙관적 업데이트
    const next = !liked;
    setLiked(next);
    setCount((c) => Math.max(0, c + (next ? 1 : -1)));
    try {
      const res = await fetch(`/api/posts/${encodeURIComponent(postId)}/like`, { method: "POST" });
      if (!res.ok) throw new Error();
      const json = (await res.json()) as { liked: boolean; likeCount: number };
      setLiked(json.liked);
      setCount(json.likeCount);
    } catch {
      setLiked(!next);
      setCount((c) => Math.max(0, c + (next ? -1 : 1)));
    } finally {
      setPending(false);
    }
  }

  return (
    <button type="button" onClick={toggle} aria-pressed={liked} disabled={disabled} className={style}>
      {label}
    </button>
  );
}
