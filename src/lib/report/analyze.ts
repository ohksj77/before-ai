/**
 * 순수 함수: RawCollection → Report.
 * 네트워크·DB 의존성이 없어 단위 테스트로 검증한다.
 */
import { CHATGPT_CUTOFF, ERAS, type EraKey } from "../eras";
import type { ChunkResult, GhRepoRef, RawCollection } from "../github/types";
import {
  REPORT_VERSION,
  type ArchetypeKey,
  type EraBadgeKey,
  type EraStats,
  type Genesis,
  type LanguageShare,
  type Report,
  type RepoStat,
  type Totals,
} from "./types";

const DAY_MS = 86_400_000;

export function analyze(raw: RawCollection): Report {
  const { viewer } = raw;
  const login = viewer.login.toLowerCase();

  const eras = {} as Record<EraKey, EraStats | null>;
  for (const era of ERAS) {
    const chunks = raw.chunks.filter((c) => c.chunk.era === era.key);
    eras[era.key] = chunks.length ? analyzeEra(era.key, chunks, login) : null;
  }

  return {
    version: REPORT_VERSION,
    generatedAt: raw.collectedAt,
    user: {
      githubId: viewer.databaseId,
      login: viewer.login,
      name: viewer.name,
      avatarUrl: viewer.avatarUrl,
      createdAt: viewer.createdAt,
    },
    eraBadge: eraBadgeFor(viewer.createdAt),
    genesis: buildGenesis(raw),
    eras,
  };
}

export function eraBadgeFor(createdAt: string): EraBadgeKey {
  if (Date.parse(createdAt) >= Date.parse(CHATGPT_CUTOFF)) return "native";
  const year = new Date(createdAt).getUTCFullYear();
  if (year <= 2016) return "ancient";
  if (year <= 2019) return "artisan";
  return "romantic";
}

function buildGenesis(raw: RawCollection): Genesis {
  const repo = raw.viewer.repositories.nodes[0];
  const commit = raw.oldestCommit;
  return {
    firstRepo: repo
      ? {
          name: repo.nameWithOwner,
          description: repo.description,
          createdAt: repo.createdAt,
          url: repo.url,
          language: repo.primaryLanguage?.name ?? null,
        }
      : null,
    oldestCommit: commit
      ? {
          message: firstLine(commit.message),
          date: commit.date,
          repo: commit.repoIsPrivate ? "비공개 저장소" : commit.repo,
          url: commit.repoIsPrivate ? null : commit.url,
        }
      : null,
  };
}

export function firstLine(message: string, max = 120): string {
  const line = message.split("\n")[0].trim();
  return line.length > max ? `${line.slice(0, max - 1)}…` : line;
}

export function analyzeEra(
  key: EraKey,
  chunks: ChunkResult[],
  viewerLogin: string,
): EraStats {
  const totals: Totals = {
    commits: 0,
    pullRequests: 0,
    issues: 0,
    reviews: 0,
    restricted: 0,
    all: 0,
  };
  const days = new Map<string, number>();
  const repos = new Map<string, { ref: GhRepoRef; commits: number }>();
  const ossRepos = new Map<string, { ref: GhRepoRef; prs: number }>();
  const yearly = new Map<number, number>();

  for (const { chunk, data } of chunks) {
    const t: Totals = {
      commits: data.totalCommitContributions,
      pullRequests: data.totalPullRequestContributions,
      issues: data.totalIssueContributions,
      reviews: data.totalPullRequestReviewContributions,
      restricted: data.restrictedContributionsCount,
      all: 0,
    };
    t.all = t.commits + t.pullRequests + t.issues + t.reviews + t.restricted;
    for (const k of Object.keys(totals) as (keyof Totals)[]) totals[k] += t[k];
    yearly.set(chunk.year, (yearly.get(chunk.year) ?? 0) + t.all);

    // 캘린더는 주 단위로 패딩될 수 있으므로 청크 범위 안의 날짜만 사용
    const from = Date.parse(chunk.from);
    const to = Date.parse(chunk.to);
    for (const week of data.contributionCalendar.weeks) {
      for (const d of week.contributionDays) {
        const ts = Date.parse(`${d.date}T00:00:00Z`);
        if (ts < from || ts >= to) continue;
        days.set(d.date, Math.max(days.get(d.date) ?? 0, d.contributionCount));
      }
    }

    for (const { repository, contributions } of data.commitContributionsByRepository) {
      const prev = repos.get(repository.nameWithOwner);
      repos.set(repository.nameWithOwner, {
        ref: repository,
        commits: (prev?.commits ?? 0) + contributions.totalCount,
      });
    }

    for (const { repository, contributions } of data.pullRequestContributionsByRepository) {
      if (repository.isPrivate) continue;
      if (repository.owner.login.toLowerCase() === viewerLogin) continue;
      const prev = ossRepos.get(repository.nameWithOwner);
      ossRepos.set(repository.nameWithOwner, {
        ref: repository,
        prs: (prev?.prs ?? 0) + contributions.totalCount,
      });
    }
  }

  const { activeDays, longestStreak, peakDay } = calendarStats(days);
  const repoList = [...repos.values()].sort((a, b) => b.commits - a.commits);
  const ossList = [...ossRepos.values()].sort((a, b) => b.prs - a.prs);

  const stats: Omit<EraStats, "archetype"> = {
    key,
    from: chunks[0].chunk.from,
    to: chunks[chunks.length - 1].chunk.to,
    totals,
    activeDays,
    longestStreak,
    peakDay,
    topLanguages: languageShares(repoList),
    topRepos: repoList.slice(0, 5).map((r, i) => toRepoStat(r.ref, r.commits, i)),
    repoCount: repoList.length,
    oss: {
      repos: ossList.length,
      pullRequests: ossList.reduce((s, r) => s + r.prs, 0),
      top: ossList.slice(0, 3).map((r, i) => toRepoStat(r.ref, r.prs, i)),
    },
    yearly: [...yearly.entries()]
      .sort(([a], [b]) => a - b)
      .map(([year, contributions]) => ({ year, contributions })),
  };

  return { ...stats, archetype: archetypeFor(stats) };
}

function toRepoStat(ref: GhRepoRef, commits: number, index: number): RepoStat {
  // read:user 스코프에선 보통 비공개 저장소가 오지 않지만, 오더라도 이름을 노출하지 않는다.
  return {
    name: ref.isPrivate ? `private-repo-${index + 1}` : ref.nameWithOwner,
    url: ref.isPrivate ? null : ref.url,
    commits,
    stars: ref.isPrivate ? 0 : ref.stargazerCount,
    language: ref.primaryLanguage?.name ?? null,
    isPrivate: ref.isPrivate,
  };
}

/**
 * 주력 언어: 저장소별 커밋 수 × 저장소 주 언어.
 * repository.languages 는 '현재' 스냅샷이라 과거 시대를 왜곡하므로 쓰지 않는다.
 */
export function languageShares(
  repos: { ref: GhRepoRef; commits: number }[],
  top = 3,
): LanguageShare[] {
  const byLang = new Map<string, { color: string | null; commits: number }>();
  for (const { ref, commits } of repos) {
    const lang = ref.primaryLanguage;
    if (!lang || commits <= 0) continue;
    const prev = byLang.get(lang.name);
    byLang.set(lang.name, { color: lang.color, commits: (prev?.commits ?? 0) + commits });
  }
  const total = [...byLang.values()].reduce((s, l) => s + l.commits, 0);
  if (!total) return [];
  return [...byLang.entries()]
    .sort(([, a], [, b]) => b.commits - a.commits)
    .slice(0, top)
    .map(([name, l]) => ({
      name,
      color: l.color,
      percent: Math.round((l.commits / total) * 100),
    }));
}

export function calendarStats(days: Map<string, number>) {
  const active = [...days.entries()]
    .filter(([, c]) => c > 0)
    .sort(([a], [b]) => (a < b ? -1 : 1));

  let longestStreak = 0;
  let current = 0;
  let prevTs = -Infinity;
  let peakDay: { date: string; count: number } | null = null;

  for (const [date, count] of active) {
    const ts = Date.parse(`${date}T00:00:00Z`);
    current = ts - prevTs === DAY_MS ? current + 1 : 1;
    longestStreak = Math.max(longestStreak, current);
    prevTs = ts;
    if (!peakDay || count > peakDay.count) peakDay = { date, count };
  }

  return { activeDays: active.length, longestStreak, peakDay };
}

/** 우선순위 순으로 첫 번째로 맞는 칭호 하나. */
export function archetypeFor(s: Omit<EraStats, "archetype">): ArchetypeKey {
  const { totals } = s;
  const publicTotal = totals.all - totals.restricted;
  if (totals.all < 10 || (totals.restricted >= 10 && totals.restricted > publicTotal * 2)) {
    return "dark-matter";
  }
  if ((s.peakDay?.count ?? 0) >= 40) return "berserker";
  if (s.oss.pullRequests >= 10) return "oss-citizen";
  if (s.longestStreak >= 30) return "streak-master";
  if (s.repoCount >= 15 && totals.commits / s.repoCount < 10) return "initial-collector";
  const top = s.topRepos[0];
  if (top && totals.commits >= 50 && top.commits / totals.commits >= 0.6) return "one-well";
  return "steady";
}
