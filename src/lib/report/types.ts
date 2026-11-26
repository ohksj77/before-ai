import type { EraKey } from "../eras";

/**
 * DB(reports.payload)에 저장되는 분석 결과.
 * 카피(문구)는 저장하지 않고 렌더링 시점에 만든다 → 문구를 고쳐도 재분석이 필요 없다.
 * 구조를 바꾸면 REPORT_VERSION 을 올린다.
 */
export const REPORT_VERSION = 1;

export interface Report {
  version: number;
  generatedAt: string;
  user: {
    githubId: number;
    login: string;
    name: string | null;
    avatarUrl: string;
    createdAt: string;
  };
  /** 가입 연도 기반 시대 칭호 */
  eraBadge: EraBadgeKey;
  genesis: Genesis;
  /**
   * null      = 그 시대에 계정이 없었음
   * undefined = 아직 분석하지 않은 시대 (시대 추가 전에 만든 리포트). 재분석하면 채워진다.
   */
  eras: Partial<Record<EraKey, EraStats | null>>;
}

export type EraBadgeKey = "ancient" | "artisan" | "romantic" | "native";

export interface Genesis {
  firstRepo: {
    name: string;
    description: string | null;
    createdAt: string;
    url: string;
    language: string | null;
  } | null;
  oldestCommit: {
    message: string;
    date: string;
    repo: string;
    url: string | null;
  } | null;
}

export interface Totals {
  commits: number;
  pullRequests: number;
  issues: number;
  reviews: number;
  /** 비공개 저장소 기여 (익명 집계) */
  restricted: number;
  /** 위 다섯 항목의 합 */
  all: number;
}

export interface LanguageShare {
  name: string;
  color: string | null;
  percent: number;
}

export interface RepoStat {
  name: string;
  url: string | null;
  commits: number;
  stars: number;
  language: string | null;
  isPrivate: boolean;
}

export type ArchetypeKey =
  | "dark-matter"
  | "oss-citizen"
  | "streak-master"
  | "berserker"
  | "initial-collector"
  | "one-well"
  | "steady";

export interface EraStats {
  key: EraKey;
  from: string;
  to: string;
  totals: Totals;
  activeDays: number;
  longestStreak: number;
  peakDay: { date: string; count: number } | null;
  topLanguages: LanguageShare[];
  topRepos: RepoStat[];
  repoCount: number;
  oss: { repos: number; pullRequests: number; top: RepoStat[] };
  /** 연도별 기여 합계 (타임라인) */
  yearly: { year: number; contributions: number }[];
  archetype: ArchetypeKey;
}
