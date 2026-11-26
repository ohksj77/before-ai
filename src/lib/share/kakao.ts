"use client";

/**
 * 카카오톡 공유.
 * - NEXT_PUBLIC_KAKAO_JS_KEY 가 있으면 Kakao SDK(버전 고정 + SRI)로 피드 메시지 공유
 * - 없거나 SDK 로드 실패 시: 모바일 기본 공유창(navigator.share, 카카오톡 포함) → 링크 복사
 *
 * 카카오 디벨로퍼스 > 내 애플리케이션 > 플랫폼 > Web 에 사이트 도메인을 등록해야 동작한다.
 * 카카오가 imageUrl 을 직접 가져가므로 썸네일은 공개 도메인에서만 보인다 (localhost X).
 */

const SDK_SRC = "https://t1.kakaocdn.net/kakao_js_sdk/2.8.4/kakao.min.js";
const SDK_INTEGRITY = "sha384-BGX7Wb16GmRFagri4bLJV2DgipVZaU2AI812GZtHtHzzDQJnfHasDXN5houxv45w";

interface KakaoLink {
  mobileWebUrl: string;
  webUrl: string;
}

interface KakaoSdk {
  init(key: string): void;
  isInitialized(): boolean;
  Share: {
    sendDefault(settings: {
      objectType: "feed";
      content: {
        title: string;
        description: string;
        imageUrl: string;
        imageWidth?: number;
        imageHeight?: number;
        link: KakaoLink;
      };
      buttons?: { title: string; link: KakaoLink }[];
    }): void;
  };
}

declare global {
  interface Window {
    Kakao?: KakaoSdk;
  }
}

const KEY = process.env.NEXT_PUBLIC_KAKAO_JS_KEY;
let loading: Promise<KakaoSdk | null> | null = null;

/** SDK 를 미리 불러둔다 (클릭 시점에 팝업이 막히지 않도록) */
export function preloadKakao(): Promise<KakaoSdk | null> {
  if (!KEY || typeof window === "undefined") return Promise.resolve(null);
  if (window.Kakao?.isInitialized()) return Promise.resolve(window.Kakao);
  loading ??= new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = SDK_SRC;
    script.integrity = SDK_INTEGRITY;
    script.crossOrigin = "anonymous";
    script.async = true;
    script.onload = () => {
      try {
        if (window.Kakao && !window.Kakao.isInitialized()) window.Kakao.init(KEY);
        resolve(window.Kakao ?? null);
      } catch {
        resolve(null);
      }
    };
    script.onerror = () => {
      loading = null; // 다음 시도에 재시도
      resolve(null);
    };
    document.head.appendChild(script);
  });
  return loading;
}

export interface ShareContent {
  title: string;
  description: string;
  /** 절대 URL (1200x630 OG 이미지) */
  imageUrl: string;
  /** 절대 URL */
  url: string;
  buttonTitle: string;
}

export type ShareResult = "kakao" | "native" | "copied" | "cancelled";

export async function shareToKakao(c: ShareContent): Promise<ShareResult> {
  const kakao = await preloadKakao();
  if (kakao) {
    try {
      const link = { mobileWebUrl: c.url, webUrl: c.url };
      const home = { mobileWebUrl: window.location.origin, webUrl: window.location.origin };
      kakao.Share.sendDefault({
        objectType: "feed",
        content: {
          title: c.title,
          description: c.description,
          imageUrl: c.imageUrl,
          imageWidth: 1200,
          imageHeight: 630,
          link,
        },
        buttons: [
          { title: c.buttonTitle, link },
          { title: "나도 인증하기", link: home },
        ],
      });
      return "kakao";
    } catch {
      // 도메인 미등록 등 → 아래 대체 경로
    }
  }

  if (typeof navigator.share === "function") {
    try {
      await navigator.share({ title: c.title, text: c.description, url: c.url });
      return "native";
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return "cancelled";
    }
  }

  await navigator.clipboard.writeText(c.url);
  return "copied";
}
