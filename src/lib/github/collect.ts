import "server-only";

import { CHATGPT_CUTOFF, GITHUB_EPOCH, buildChunks, type Chunk } from "../eras";
import { graphql, rest } from "./client";
import type {
  ChunkResult,
  GhContributionsCollection,
  GhOldestCommit,
  GhViewer,
  RawCollection,
} from "./types";

/** 한 GraphQL 요청에 alias 로 묶을 청크 수. 캘린더·저장소 목록이 커서 3개 정도가 안전하다. */
const CHUNKS_PER_QUERY = 3;
const MAX_PARALLEL_QUERIES = 4;

const VIEWER_QUERY = /* GraphQL */ `
  query Viewer {
    viewer {
      databaseId
      login
      name
      avatarUrl(size: 256)
      createdAt
      contributionsCollection { contributionYears }
      repositories(
        first: 1
        privacy: PUBLIC
        ownerAffiliations: OWNER
        orderBy: { field: CREATED_AT, direction: ASC }
      ) {
        nodes {
          nameWithOwner
          description
          createdAt
          url
          primaryLanguage { name color }
        }
      }
    }
  }
`;

const REPO_FIELDS = /* GraphQL */ `
  nameWithOwner
  url
  isPrivate
  isFork
  stargazerCount
  createdAt
  owner { login }
  primaryLanguage { name color }
`;

const COLLECTION_FIELDS = /* GraphQL */ `
  totalCommitContributions
  totalIssueContributions
  totalPullRequestContributions
  totalPullRequestReviewContributions
  restrictedContributionsCount
  totalRepositoriesWithContributedCommits
  contributionCalendar {
    weeks { contributionDays { date contributionCount } }
  }
  commitContributionsByRepository(maxRepositories: 100) {
    contributions { totalCount }
    repository { ${REPO_FIELDS} }
  }
  pullRequestContributionsByRepository(maxRepositories: 100) {
    contributions { totalCount }
    repository { ${REPO_FIELDS} }
  }
`;

/** 분석에 필요한 GitHub 원본 데이터를 전부 모은다. Phase 1 기준 ~15회 호출. */
export async function collect(token: string): Promise<RawCollection> {
  const collectedAt = new Date().toISOString();
  const { viewer } = await graphql<{ viewer: GhViewer }>(token, VIEWER_QUERY);

  const accountStart = computeAccountStart(viewer);
  const chunks = buildChunks(accountStart, collectedAt);

  const [chunkResults, oldestCommit] = await Promise.all([
    fetchChunks(token, chunks),
    fetchOldestCommit(token, viewer.login).catch(() => null),
  ]);

  return { viewer, accountStart, chunks: chunkResults, oldestCommit, collectedAt };
}

/**
 * 계정 생성일보다 이전 연도에 기여가 잡혀 있을 수 있다 (과거 날짜 커밋을 나중에 push 한 경우).
 * 이 기록도 '추억'이므로 포함하되, GitHub 서비스 시작 이전은 버린다.
 */
function computeAccountStart(viewer: GhViewer): string {
  const created = Date.parse(viewer.createdAt);
  const years = viewer.contributionsCollection.contributionYears;
  const minYear = years.length ? Math.min(...years) : Infinity;
  const fromYears = Number.isFinite(minYear)
    ? Date.parse(`${minYear}-01-01T00:00:00Z`)
    : Infinity;
  const start = Math.max(Math.min(created, fromYears), Date.parse(GITHUB_EPOCH));
  return new Date(start).toISOString();
}

async function fetchChunks(token: string, chunks: Chunk[]): Promise<ChunkResult[]> {
  const groups: Chunk[][] = [];
  for (let i = 0; i < chunks.length; i += CHUNKS_PER_QUERY) {
    groups.push(chunks.slice(i, i + CHUNKS_PER_QUERY));
  }

  const results: ChunkResult[][] = [];
  for (let i = 0; i < groups.length; i += MAX_PARALLEL_QUERIES) {
    const batch = groups.slice(i, i + MAX_PARALLEL_QUERIES);
    results.push(...(await Promise.all(batch.map((g) => fetchGroup(token, g)))));
  }
  return results.flat();
}

async function fetchGroup(token: string, group: Chunk[]): Promise<ChunkResult[]> {
  const vars: Record<string, string> = {};
  const decls: string[] = [];
  const fields: string[] = [];

  group.forEach((chunk, i) => {
    vars[`f${i}`] = chunk.from;
    // GitHub 은 to 를 포함 구간으로 취급하므로 1초 당겨 다음 청크와 겹치지 않게 한다.
    vars[`t${i}`] = new Date(Date.parse(chunk.to) - 1000).toISOString();
    decls.push(`$f${i}: DateTime!`, `$t${i}: DateTime!`);
    fields.push(
      `c${i}: contributionsCollection(from: $f${i}, to: $t${i}) { ${COLLECTION_FIELDS} }`,
    );
  });

  const query = `query Chunks(${decls.join(", ")}) { viewer { ${fields.join("\n")} } }`;
  const data = await graphql<{ viewer: Record<string, GhContributionsCollection> }>(
    token,
    query,
    vars,
  );

  return group.map((chunk, i) => ({ chunk, data: data.viewer[`c${i}`] }));
}

interface SearchCommitsResponse {
  items: {
    html_url: string;
    commit: { message: string; author: { date: string } | null };
    repository: { full_name: string; private: boolean };
  }[];
}

/** B.A. 기간 중 가장 오래된 (기본 브랜치에 인덱싱된) 커밋. */
async function fetchOldestCommit(
  token: string,
  login: string,
): Promise<GhOldestCommit | null> {
  const cutoffDay = new Date(Date.parse(CHATGPT_CUTOFF) - 1).toISOString().slice(0, 10);
  const q = `author:${login} author-date:${GITHUB_EPOCH.slice(0, 10)}..${cutoffDay}`;
  const params = new URLSearchParams({
    q,
    sort: "author-date",
    order: "asc",
    per_page: "1",
  });
  const res = await rest<SearchCommitsResponse>(token, `/search/commits?${params}`);
  const item = res.items[0];
  if (!item?.commit.author) return null;
  return {
    message: item.commit.message,
    date: item.commit.author.date,
    repo: item.repository.full_name,
    repoIsPrivate: item.repository.private,
    url: item.html_url,
  };
}
