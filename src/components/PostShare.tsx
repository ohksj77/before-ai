"use client";

import { useEffect, useState } from "react";
import { track } from "@/lib/events/client";
import { preloadKakao, shareToKakao } from "@/lib/share/kakao";
import { KakaoButtonLabel, kakaoButtonClass } from "./KakaoButton";

interface Props {
  /** 공유할 페이지 경로 */
  path: string;
  /** 카카오톡 메시지 제목 */
  title: string;
  text: string;
  /** 썸네일 이미지 경로 (같은 도메인, 1200x630) */
  imagePath: string;
  buttonTitle?: string;
  kind?: "post" | "vs";
}

export function PostShare({ path, title, text, imagePath, buttonTitle = "자세히 보기", kind = "post" }: Props) {
  const [status, setStatus] = useState<string | null>(null);
  const btn =
    "flex-1 min-w-[7rem] rounded-md border border-line bg-surface-2 px-4 py-3 text-sm font-semibold hover:border-phosphor hover:text-phosphor transition-colors";

  useEffect(() => {
    void preloadKakao();
  }, []);

  async function kakao() {
    track("share_click", { kind, target: "kakao" });
    const origin = window.location.origin;
    const result = await shareToKakao({
      title,
      description: text,
      imageUrl: `${origin}${imagePath}`,
      url: `${origin}${path}`,
      buttonTitle,
    });
    if (result === "copied") setStatus("카카오톡 공유를 열 수 없어 링크를 복사했어요. 채팅방에 붙여넣어 주세요.");
  }

  function linkedin() {
    track("share_click", { kind, target: "linkedin" });
    const url = `${window.location.origin}${path}`;
    window.open(`https://www.linkedin.com/sharing/share-offsite/?${new URLSearchParams({ url })}`, "_blank", "noopener,noreferrer");
  }

  async function copy() {
    track("share_click", { kind, target: "copy" });
    await navigator.clipboard.writeText(`${window.location.origin}${path}`);
    setStatus("링크를 복사했어요.");
    setTimeout(() => setStatus(null), 2000);
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={kakaoButtonClass} onClick={kakao}>
          <KakaoButtonLabel />
        </button>
        <button type="button" className={btn} onClick={linkedin}>
          LinkedIn에 공유
        </button>
        <button type="button" className={btn} onClick={copy}>
          링크 복사
        </button>
      </div>
      <p className="mt-2 min-h-5 text-sm text-amber" role="status">
        {status}
      </p>
    </div>
  );
}
