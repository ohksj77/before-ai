/**
 * 시대(Era) 정의.
 *
 * 설계 원칙: "수집 단위는 연도, 표시 단위는 시대".
 * 각 시대는 [from, to) 반열린 구간(UTC)으로 정의되고, 수집기는 이 경계와
 * 달력 연도 경계를 합쳐 1년 이하의 청크로 쪼개 GitHub에 질의한다.
 */

/** ChatGPT 출시일. B.A.(Before AI)는 이 시각 이전. */
export const CHATGPT_CUTOFF = "2022-11-30T00:00:00Z";

/** GitHub 서비스 시작 — 이보다 이전 날짜(조작된 커밋 등)는 무시. */
export const GITHUB_EPOCH = "2008-01-01T00:00:00Z";

export type EraKey = "ba" | "2023" | "2024" | "2025" | "2026";

export interface EraDefinition {
  key: EraKey;
  /** 탭 라벨 */
  label: string;
  /** 시대 이름 */
  title: string;
  /** 시대 카피 */
  tagline: string;
  /** 포함 시작 (ISO, UTC). null 이면 계정 생성 시점부터. */
  from: string | null;
  /** 미포함 끝 (ISO, UTC) */
  to: string;
}

export const ERAS: readonly EraDefinition[] = [
  {
    key: "ba",
    label: "B.A.",
    title: "수공업 시대",
    tagline: "오직 스택오버플로우와 내 손가락으로 버텨낸 시절",
    from: null,
    to: CHATGPT_CUTOFF,
  },
  {
    key: "2023",
    label: "2023",
    title: "AI 원년",
    tagline: "ChatGPT에 처음 에러 로그를 붙여넣은 해",
    // 2022년 12월 공백을 막기 위해 기준일부터 포함
    from: CHATGPT_CUTOFF,
    to: "2024-01-01T00:00:00Z",
  },
  {
    key: "2024",
    label: "2024",
    title: "공존의 시대",
    tagline: "Copilot이 Tab 키를 점령한 해",
    from: "2024-01-01T00:00:00Z",
    to: "2025-01-01T00:00:00Z",
  },
  {
    key: "2025",
    label: "2025",
    title: "에이전트의 시대",
    tagline: "AI가 PR을 올리고 리뷰까지 하기 시작한 해",
    from: "2025-01-01T00:00:00Z",
    to: "2026-01-01T00:00:00Z",
  },
  {
    key: "2026",
    label: "2026",
    title: "현재 진행형",
    tagline: "아직 쓰이고 있는 역사",
    from: "2026-01-01T00:00:00Z",
    to: "2027-01-01T00:00:00Z",
  },
] as const;

export const ERA_KEYS = ERAS.map((e) => e.key);

export function isEraKey(v: unknown): v is EraKey {
  return typeof v === "string" && (ERA_KEYS as string[]).includes(v);
}

/** 기준 시각에 아직 끝나지 않은 시대인가 (진행 중인 연도) */
export function isInProgress(era: EraDefinition, at: string = new Date().toISOString()): boolean {
  return Date.parse(era.to) > Date.parse(at);
}

export function getEra(key: EraKey): EraDefinition {
  const era = ERAS.find((e) => e.key === key);
  if (!era) throw new Error(`unknown era: ${key}`);
  return era;
}

export interface Window {
  from: string;
  to: string;
}

export interface Chunk extends Window {
  /** 청크가 속한 시대 */
  era: EraKey;
  /** 청크 시작 시점의 달력 연도 (UTC) */
  year: number;
}

/** 시대 구간을 계정 시작 시점으로 잘라 실제 조회 범위를 만든다. 범위가 비면 null. */
export function resolveEraWindow(
  era: EraDefinition,
  accountStart: string,
  now: string = new Date().toISOString(),
): Window | null {
  const from = maxIso(era.from ?? accountStart, accountStart, GITHUB_EPOCH);
  const to = minIso(era.to, now);
  return Date.parse(from) < Date.parse(to) ? { from, to } : null;
}

/**
 * 모든 시대를 달력 연도 경계로 쪼갠 청크 목록.
 * contributionsCollection 은 from~to 가 최대 1년이어야 하므로 각 청크는 1년 이하가 된다.
 */
export function buildChunks(
  accountStart: string,
  now: string = new Date().toISOString(),
): Chunk[] {
  const chunks: Chunk[] = [];
  for (const era of ERAS) {
    const w = resolveEraWindow(era, accountStart, now);
    if (!w) continue;
    let cursor = w.from;
    while (Date.parse(cursor) < Date.parse(w.to)) {
      const year = new Date(cursor).getUTCFullYear();
      const nextYear = `${year + 1}-01-01T00:00:00Z`;
      const end = minIso(nextYear, w.to);
      chunks.push({ era: era.key, year, from: cursor, to: end });
      cursor = end;
    }
  }
  return chunks;
}

function maxIso(...xs: string[]): string {
  return new Date(Math.max(...xs.map((x) => Date.parse(x)))).toISOString();
}

function minIso(...xs: string[]): string {
  return new Date(Math.min(...xs.map((x) => Date.parse(x)))).toISOString();
}
