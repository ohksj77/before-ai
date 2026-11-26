/** OAuth state 보관·소비 — 순수 함수 (테스트 대상) */

interface WithStates {
  oauthStates?: { s: string; t: number }[];
}

const STATE_TTL_MS = 10 * 60 * 1000;
const MAX_PENDING_STATES = 5;

/** 새 state 를 추가하고 만료된 것을 정리한다 */
export function pushOAuthState(session: WithStates, state: string, now = Date.now()): void {
  const alive = (session.oauthStates ?? []).filter((x) => now - x.t < STATE_TTL_MS);
  session.oauthStates = [...alive, { s: state, t: now }].slice(-MAX_PENDING_STATES);
}

/** 일치하는 state 를 한 번만 소비한다 (재사용 불가) */
export function consumeOAuthState(session: WithStates, state: string, now = Date.now()): boolean {
  const list = session.oauthStates ?? [];
  const hit = list.find((x) => x.s === state && now - x.t < STATE_TTL_MS);
  session.oauthStates = list.filter((x) => x.s !== state && now - x.t < STATE_TTL_MS);
  return Boolean(hit);
}
