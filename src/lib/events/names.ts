/** 이벤트 이름 · 속성 검증 — 순수 함수 (클라이언트·서버 공용, 테스트 대상) */

/** 브라우저에서 보낼 수 있는 이벤트 */
export const CLIENT_EVENTS = [
  "page_view", // { page }
  "report_end_reached", // 리포트 끝(공유 영역)까지 봄 — 완주율 { era, owner }
  "share_click", // { kind: cert|post|vs, target: x|linkedin|copy|png, era? }
  "badge_copy", // README 배지 복사
] as const;

/** 서버에서만 기록하는 이벤트 */
export const SERVER_EVENTS = [
  "login_start",
  "login_success",
  "analysis_complete", // { isNew, cached, ms }
  "analysis_failed", // { reason }
  "post_create", // { era, updated }
  "post_like", // { liked }
] as const;

export type ClientEvent = (typeof CLIENT_EVENTS)[number];
export type ServerEvent = (typeof SERVER_EVENTS)[number];
export type EventName = ClientEvent | ServerEvent;
export type EventProps = Record<string, string | number | boolean>;

const MAX_KEYS = 8;
const MAX_STR = 64;

export function isClientEvent(v: unknown): v is ClientEvent {
  return typeof v === "string" && (CLIENT_EVENTS as readonly string[]).includes(v);
}

/** 얕은 객체 · 원시값만 · 키/길이 제한. 나머지는 버린다. */
export function sanitizeProps(raw: unknown): EventProps {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: EventProps = {};
  for (const [k, v] of Object.entries(raw).slice(0, MAX_KEYS)) {
    if (!/^[a-zA-Z][a-zA-Z0-9_]{0,31}$/.test(k)) continue;
    if (typeof v === "string") out[k] = v.slice(0, MAX_STR);
    else if (typeof v === "number" && Number.isFinite(v)) out[k] = v;
    else if (typeof v === "boolean") out[k] = v;
  }
  return out;
}

const BOT_UA = /bot|crawl|spider|slurp|facebookexternalhit|embedly|preview|headless|lighthouse/i;

export function isBot(userAgent: string | null): boolean {
  return !userAgent || BOT_UA.test(userAgent);
}
