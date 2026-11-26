/**
 * VS 모드 비교 — 순수 함수 (테스트 대상).
 * 숫자 지표는 많은 쪽이 1점. 'GitHub 선배'(먼저 가입)는 B.A. 에서만 1점.
 */
import type { EraKey } from "./eras";
import { ARCHETYPES, ERA_BADGES } from "./report/copy";
import type { EraStats, Report } from "./report/types";

export type Side = "a" | "b";
export type Winner = Side | "tie" | null;

export interface VsRow {
  key: string;
  label: string;
  a: string;
  b: string;
  /** null = 점수 없는 정보 행 */
  winner: Winner;
}

export interface VsResult {
  rows: VsRow[];
  score: { a: number; b: number };
  winner: Side | "tie";
}

const NUMERIC: { key: string; label: string; get: (s: EraStats) => number; unit: string }[] = [
  { key: "all", label: "총 기여", get: (s) => s.totals.all, unit: "회" },
  { key: "commits", label: "커밋", get: (s) => s.totals.commits, unit: "" },
  { key: "prs", label: "Pull Request", get: (s) => s.totals.pullRequests, unit: "" },
  { key: "reviews", label: "코드 리뷰", get: (s) => s.totals.reviews, unit: "" },
  { key: "activeDays", label: "잔디 심은 날", get: (s) => s.activeDays, unit: "일" },
  { key: "streak", label: "최장 연속", get: (s) => s.longestStreak, unit: "일" },
  { key: "peak", label: "하루 최다 기여", get: (s) => s.peakDay?.count ?? 0, unit: "회" },
  { key: "oss", label: "오픈소스 PR", get: (s) => s.oss.pullRequests, unit: "" },
];

/** 표 칸이 좁은 모바일에서도 한 줄에 들어가게 "2021.08.16" */
function shortDate(iso: string): string {
  return iso.slice(0, 10).replaceAll("-", ".");
}

function cmp(a: number, b: number): Winner {
  return a > b ? "a" : b > a ? "b" : "tie";
}

const fmt = (n: number, unit: string) => `${n.toLocaleString("ko-KR")}${unit}`;

export function compareReports(a: Report, b: Report, era: EraKey): VsResult {
  const sa = a.eras[era];
  const sb = b.eras[era];
  const rows: VsRow[] = [];

  for (const m of NUMERIC) {
    const va = sa ? m.get(sa) : null;
    const vb = sb ? m.get(sb) : null;
    rows.push({
      key: m.key,
      label: m.label,
      a: va === null ? "—" : fmt(va, m.unit),
      b: vb === null ? "—" : fmt(vb, m.unit),
      // 한쪽만 기록이 있으면 있는 쪽 승
      winner: va === null && vb === null ? null : cmp(va ?? -1, vb ?? -1),
    });
  }

  if (era === "ba") {
    const ta = Date.parse(a.user.createdAt);
    const tb = Date.parse(b.user.createdAt);
    rows.push({
      key: "senior",
      label: "GitHub 선배",
      a: shortDate(a.user.createdAt),
      b: shortDate(b.user.createdAt),
      winner: ta < tb ? "a" : tb < ta ? "b" : "tie",
    });
    rows.push({
      key: "badge",
      label: "시대 칭호",
      a: ERA_BADGES[a.eraBadge].title,
      b: ERA_BADGES[b.eraBadge].title,
      winner: null,
    });
  }

  rows.push({
    key: "lang",
    label: "주력 언어",
    a: sa?.topLanguages[0]?.name ?? "—",
    b: sb?.topLanguages[0]?.name ?? "—",
    winner: null,
  });
  rows.push({
    key: "archetype",
    label: "칭호",
    a: sa ? ARCHETYPES[sa.archetype].title : "—",
    b: sb ? ARCHETYPES[sb.archetype].title : "—",
    winner: null,
  });

  const score = { a: 0, b: 0 };
  for (const r of rows) {
    if (r.winner === "a") score.a++;
    else if (r.winner === "b") score.b++;
  }
  return { rows, score, winner: score.a > score.b ? "a" : score.b > score.a ? "b" : "tie" };
}

export function vsHeadline(aLogin: string, bLogin: string, r: VsResult): string {
  const s = `${r.score.a} : ${r.score.b}`;
  if (r.winner === "tie") return `막상막하! ${s} — 둘 다 진정한 수공업 장인`;
  const [w, l] = r.winner === "a" ? [aLogin, bLogin] : [bLogin, aLogin];
  const gap = Math.abs(r.score.a - r.score.b);
  return gap >= 5 ? `@${w} 압승! ${s} — @${l}, 다음 생에 다시…` : `@${w} 승! ${s} — 아슬아슬한 수공업 대결`;
}
