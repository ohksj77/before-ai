import type { Chunk } from "../eras";

/** GitHub API 원본 응답 중 우리가 쓰는 부분만 정의한 타입. */

export interface GhViewer {
  databaseId: number;
  login: string;
  name: string | null;
  avatarUrl: string;
  createdAt: string;
  contributionsCollection: { contributionYears: number[] };
  repositories: { nodes: GhFirstRepo[] };
}

export interface GhFirstRepo {
  nameWithOwner: string;
  description: string | null;
  createdAt: string;
  url: string;
  primaryLanguage: GhLanguage | null;
}

export interface GhLanguage {
  name: string;
  color: string | null;
}

export interface GhRepoRef {
  nameWithOwner: string;
  url: string;
  isPrivate: boolean;
  isFork: boolean;
  stargazerCount: number;
  createdAt: string;
  owner: { login: string };
  primaryLanguage: GhLanguage | null;
}

export interface GhContributionsCollection {
  totalCommitContributions: number;
  totalIssueContributions: number;
  totalPullRequestContributions: number;
  totalPullRequestReviewContributions: number;
  restrictedContributionsCount: number;
  totalRepositoriesWithContributedCommits: number;
  contributionCalendar: {
    weeks: { contributionDays: { date: string; contributionCount: number }[] }[];
  };
  commitContributionsByRepository: {
    contributions: { totalCount: number };
    repository: GhRepoRef;
  }[];
  pullRequestContributionsByRepository: {
    contributions: { totalCount: number };
    repository: GhRepoRef;
  }[];
}

/** REST /search/commits 결과 중 첫 커밋 정보 */
export interface GhOldestCommit {
  message: string;
  date: string;
  repo: string;
  repoIsPrivate: boolean;
  url: string;
}

export interface ChunkResult {
  chunk: Chunk;
  data: GhContributionsCollection;
}

/** 수집기 출력 = 분석기 입력 */
export interface RawCollection {
  viewer: GhViewer;
  accountStart: string;
  chunks: ChunkResult[];
  oldestCommit: GhOldestCommit | null;
  collectedAt: string;
}
