"use client";

import { useEffect, useState } from "react";
import type { EraKey } from "@/lib/eras";
import { track } from "@/lib/events/client";
import { badgePath } from "@/lib/badge-path";
import { preloadKakao, shareToKakao } from "@/lib/share/kakao";
import { KakaoButtonLabel, kakaoButtonClass } from "./KakaoButton";

type BadgeStyle = "card" | "flat";

interface Props {
  /** 공유할 페이지 경로 (예: /u/octocat) */
  basePath: string;
  /** OG/PNG 이미지를 가져올 login 키 */
  imageKey: string;
  era: EraKey;
  /** 카카오톡 메시지 제목 */
  title: string;
  text: string;
  isOwner: boolean;
  initialPublic: boolean;
  /** 데모처럼 공개 전환이 필요 없는 페이지 */
  alwaysPublic?: boolean;
  /** 본인 리포트일 때 README 배지 섹션을 보여준다 */
  badgeLogin?: string;
}

export function SharePanel({ basePath, imageKey, era, title, text, isOwner, initialPublic, alwaysPublic, badgeLogin }: Props) {
  const [isPublic, setIsPublic] = useState(initialPublic || Boolean(alwaysPublic));
  const [status, setStatus] = useState<string | null>(null);
  const [badgeStyle, setBadgeStyle] = useState<BadgeStyle>("card");

  useEffect(() => {
    void preloadKakao();
  }, []);

  const path = `${basePath}${era === "ba" ? "" : `?era=${era}`}`;
  const imageUrl = `/api/og/${encodeURIComponent(imageKey)}?era=${era}&download=1`;

  /** 공유 링크는 기본 비공개 → 공유 버튼을 누르는 순간 공개로 전환 */
  async function ensurePublic(): Promise<boolean> {
    if (isPublic || !isOwner) return true;
    const res = await fetch("/api/me/visibility", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPublic: true }),
    });
    if (!res.ok) {
      setStatus("공개 전환에 실패했어요. 잠시 후 다시 시도해 주세요.");
      return false;
    }
    setIsPublic(true);
    return true;
  }

  async function kakao() {
    track("share_click", { kind: "cert", target: "kakao", era, owner: isOwner });
    if (!(await ensurePublic())) return;
    const origin = window.location.origin;
    const result = await shareToKakao({
      title,
      description: text,
      imageUrl: `${origin}/api/og/${encodeURIComponent(imageKey)}?era=${era}`,
      url: `${origin}${path}`,
      buttonTitle: "인증서 보기",
    });
    if (result === "copied") setStatus("카카오톡 공유를 열 수 없어 링크를 복사했어요. 채팅방에 붙여넣어 주세요.");
  }

  async function share(target: "linkedin" | "copy") {
    track("share_click", { kind: "cert", target, era, owner: isOwner });
    // 팝업 차단을 피하려고 클릭 직후 창을 먼저 연다
    const win = target === "copy" ? null : window.open("about:blank", "_blank");
    if (!(await ensurePublic())) {
      win?.close();
      return;
    }
    const url = `${window.location.origin}${path}`;
    if (target === "copy") {
      await navigator.clipboard.writeText(url);
      setStatus("링크를 복사했어요.");
      return;
    }
    const shareUrl = `https://www.linkedin.com/sharing/share-offsite/?${new URLSearchParams({ url })}`;
    if (win) win.location.href = shareUrl;
    else window.location.href = shareUrl;
  }

  async function copyBadge() {
    if (!badgeLogin || !(await ensurePublic())) return;
    const origin = window.location.origin;
    const login = encodeURIComponent(badgeLogin);
    const src = `${origin}${badgePath(badgeLogin, badgeStyle)}`;
    await navigator.clipboard.writeText(`[![Before AI](${src})](${origin}/u/${login})`);
    track("badge_copy", { style: badgeStyle });
    setStatus("배지 마크다운을 복사했어요. GitHub 프로필 README에 붙여넣으세요.");
  }

  async function toggle() {
    const next = !isPublic;
    const res = await fetch("/api/me/visibility", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPublic: next }),
    });
    if (res.ok) {
      setIsPublic(next);
      setStatus(next ? "이제 링크가 있는 누구나 볼 수 있어요." : "비공개로 전환했어요. 공유 링크가 더 이상 열리지 않아요.");
    }
  }

  const btn =
    "flex-1 min-w-[8rem] rounded-md border border-line bg-surface-2 px-4 py-3 text-sm font-semibold hover:border-phosphor hover:text-phosphor transition-colors";

  return (
    <section aria-label="공유" className="rounded-xl border border-line bg-surface p-5">
      <h2 className="font-bold">인증서 공유하기</h2>
      <p className="mt-1 text-sm text-ink-2">링크를 보내면 이 시대의 카드가 썸네일로 나옵니다.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className={kakaoButtonClass} onClick={kakao}>
          <KakaoButtonLabel />
        </button>
        <button type="button" className={btn} onClick={() => share("linkedin")}>
          LinkedIn에 공유
        </button>
        <button type="button" className={btn} onClick={() => share("copy")}>
          링크 복사
        </button>
        <a
          className={`${btn} text-center`}
          href={imageUrl}
          download
          onClick={() => track("share_click", { kind: "cert", target: "png", era, owner: isOwner })}
        >
          PNG 저장
        </a>
      </div>

      {badgeLogin && (
        <div className="mt-5 border-t border-line pt-5">
          <p className="text-sm font-bold">GitHub README 배지</p>
          <p className="mt-1 text-xs text-ink-2">프로필 README에 붙이면 방문자 누구나 볼 수 있어요. 숫자는 재분석하면 갱신돼요.</p>
          <div role="radiogroup" aria-label="배지 스타일" className="mt-3 flex gap-2 text-xs">
            {(["card", "flat"] as const).map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={badgeStyle === s}
                onClick={() => setBadgeStyle(s)}
                className={`rounded-full border px-3 py-1 ${badgeStyle === s ? "border-phosphor bg-phosphor/10 text-phosphor" : "border-line text-ink-2"}`}
              >
                {s === "card" ? "카드형" : "작은 배지"}
              </button>
            ))}
          </div>
          <div className="mt-3 overflow-x-auto rounded-lg border border-line bg-bg p-4">
            {/* eslint-disable-next-line @next/next/no-img-element -- 동적 SVG 배지 */}
            <img
              src={badgePath(badgeLogin, badgeStyle)}
              alt="Before AI 배지 미리보기"
              className="max-w-none"
            />
          </div>
          <button
            type="button"
            onClick={copyBadge}
            className="mt-3 rounded-md border border-line bg-surface-2 px-3 py-1.5 text-xs font-semibold hover:border-phosphor hover:text-phosphor"
          >
            마크다운 복사
          </button>
        </div>
      )}

      {isOwner && !alwaysPublic && (
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-4 text-sm">
          <span className="text-ink-2">
            공유 링크: <strong className={isPublic ? "text-phosphor" : "text-muted"}>{isPublic ? "공개" : "비공개"}</strong>
          </span>
          <button type="button" onClick={toggle} className="text-muted underline underline-offset-4 hover:text-ink">
            {isPublic ? "비공개로 전환" : "공개로 전환"}
          </button>
        </div>
      )}
      <p className="mt-3 min-h-5 text-sm text-amber" role="status">
        {status}
      </p>
    </section>
  );
}
