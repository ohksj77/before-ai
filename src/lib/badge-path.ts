/** 배지 URL — 클라이언트에서도 쓰므로 렌더링 코드와 분리 */

/**
 * 배지 디자인 버전. 디자인을 바꾸면 올린다 → 배지 URL 이 바뀌어
 * 브라우저·GitHub(camo)에 남은 예전 이미지 캐시를 우회한다.
 */
export const BADGE_VERSION = "2";

export function badgePath(login: string, style: "card" | "flat"): string {
  const q = new URLSearchParams({ ...(style === "flat" ? { style: "flat" } : {}), v: BADGE_VERSION });
  return `/badge/${encodeURIComponent(login)}?${q}`;
}
