/**
 * 게시글 스냅샷 — 순수 함수 (테스트 대상).
 * 게시판에는 리포트 전체가 아니라 자랑에 필요한 요약만 박제한다.
 */
import { isEraKey, type EraKey } from "../eras";
import { isPhraseFor } from "./phrases";
import type { ArchetypeKey, EraBadgeKey, LanguageShare, Report } from "../report/types";

export interface PostSnapshot {
  user: { login: string; name: string | null; avatarUrl: string };
  eraBadge: EraBadgeKey;
  era: EraKey;
  /** 사용자가 그 시대에 존재하지 않았으면 null (AI Native 자랑) */
  stats: {
    all: number;
    commits: number;
    pullRequests: number;
    longestStreak: number;
    peakDay: { date: string; count: number } | null;
    topLanguages: LanguageShare[];
    archetype: ArchetypeKey;
  } | null;
  /** B.A. 글에서 사용자가 포함을 선택한 경우만 */
  oldestCommit: { message: string; date: string; repo: string } | null;
}

export function buildSnapshot(
  report: Report,
  era: EraKey,
  opts: { includeGenesis: boolean },
): PostSnapshot {
  const s = report.eras[era];
  const commit = report.genesis.oldestCommit;
  return {
    user: { login: report.user.login, name: report.user.name, avatarUrl: report.user.avatarUrl },
    eraBadge: report.eraBadge,
    era,
    stats: s ? {
      all: s.totals.all,
      commits: s.totals.commits,
      pullRequests: s.totals.pullRequests,
      longestStreak: s.longestStreak,
      peakDay: s.peakDay,
      topLanguages: s.topLanguages,
      archetype: s.archetype,
    } : null,
    oldestCommit:
      era === "ba" && opts.includeGenesis && commit
        ? { message: commit.message, date: commit.date, repo: commit.repo }
        : null,
  };
}

export type PostInputResult =
  | { ok: true; era: EraKey; phrase: string; includeGenesis: boolean }
  | { ok: false; error: string };

/** 요청 본문 검증 — 시대와, 그 시대에 허용된 문구 키만 받는다 */
export function parsePostInput(body: unknown): PostInputResult {
  if (!body || typeof body !== "object") return { ok: false, error: "잘못된 요청이에요." };
  const { era, phrase, includeGenesis } = body as Record<string, unknown>;
  if (!isEraKey(era)) return { ok: false, error: "시대를 선택해 주세요." };
  if (!isPhraseFor(era, phrase)) return { ok: false, error: "자랑 문구를 골라 주세요." };
  return { ok: true, era, phrase, includeGenesis: includeGenesis === true };
}
