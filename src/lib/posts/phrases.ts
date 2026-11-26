/**
 * 자랑 게시판 문구 — 자유 입력 대신 미리 정한 문구에서 고른다.
 * 사용자 텍스트가 없으니 신고·검토가 필요 없고, 문구 톤도 서비스가 관리한다.
 *
 * 키 규칙: "<era|any>.<slug>". 저장은 키로만 하므로 문구를 다듬어도 기존 글에 그대로 반영된다.
 * 키를 지우면 기존 글이 깨지므로, 빼고 싶으면 `retired: true` 로 선택지에서만 숨긴다.
 */
import type { EraKey } from "../eras";

interface Phrase {
  text: string;
  retired?: boolean;
}

const PHRASES: Record<string, Phrase> = {
  // B.A.
  "ba.stackoverflow": { text: "스택오버플로우가 나의 Copilot이었다" },
  "ba.ctrlc": { text: "Ctrl+C, Ctrl+V도 손으로 했습니다" },
  "ba.3am": { text: "새벽 3시의 커밋은 거짓말을 하지 않는다" },
  "ba.final": { text: "진짜최종_v2_final 세대입니다" },
  "ba.google": { text: "에러 메시지를 한 글자씩 구글에 검색하던 시절" },
  "ba.docs": { text: "공식 문서를 처음부터 끝까지 읽던 사람" },
  // 2023
  "2023.first-paste": { text: "처음 ChatGPT에 에러 로그를 붙여넣은 해" },
  "2023.thanks": { text: "AI에게 처음 '고마워'라고 말했다" },
  "2023.still-me": { text: "AI가 와도 커밋은 내가 한다" },
  // 2024
  "2024.tab": { text: "Tab 키가 제일 바빠진 해" },
  "2024.reviewer": { text: "이제 코드 리뷰가 내 주업무" },
  "2024.pair": { text: "AI와 페어 프로그래밍 1년 차" },
  // 2025
  "2025.agent-pr": { text: "에이전트가 올린 PR을 리뷰했다" },
  "2025.prompt": { text: "프롬프트도 코드다" },
  "2025.manager": { text: "개발자에서 에이전트 매니저로 전직" },
  // 2026
  "2026.ongoing": { text: "올해의 커밋은 아직 진행 중" },
  "2026.handmade": { text: "그래도 마지막 한 줄은 내가 쓴다" },
  // 공통
  "any.handmade": { text: "한 줄 한 줄 손으로 쌓았습니다 🔨" },
  "any.respect": { text: "리스펙 부탁드립니다 🙇" },
  "any.proud": { text: "이 숫자, 자랑해도 되겠죠?" },
};

export const DEFAULT_PHRASE = "any.handmade";

/** 이 시대에 고를 수 있는 문구 (시대 전용 먼저, 공통 뒤) */
export function phrasesFor(era: EraKey): { key: string; text: string }[] {
  const entries = Object.entries(PHRASES).filter(([, p]) => !p.retired);
  const own = entries.filter(([k]) => k.startsWith(`${era}.`));
  const any = entries.filter(([k]) => k.startsWith("any."));
  return [...own, ...any].map(([key, p]) => ({ key, text: p.text }));
}

export function isPhraseFor(era: EraKey, key: unknown): key is string {
  return typeof key === "string" && phrasesFor(era).some((p) => p.key === key);
}

/** 표시용 문구. 알 수 없는 키(삭제된 키 등)는 기본 문구로 */
export function phraseText(key: string): string {
  return (PHRASES[key] ?? PHRASES[DEFAULT_PHRASE]).text;
}
