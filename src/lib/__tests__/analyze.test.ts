import { describe, expect, it } from "vitest";
import { buildChunks } from "../eras";
import type {
  ChunkResult,
  GhContributionsCollection,
  GhRepoRef,
  RawCollection,
} from "../github/types";
import {
  analyze,
  archetypeFor,
  calendarStats,
  eraBadgeFor,
  firstLine,
  languageShares,
} from "../report/analyze";

const NOW = "2026-11-26T00:00:00Z";

function repo(name: string, lang: string | null, extra: Partial<GhRepoRef> = {}): GhRepoRef {
  return {
    nameWithOwner: name,
    url: `https://github.com/${name}`,
    isPrivate: false,
    isFork: false,
    stargazerCount: 3,
    createdAt: "2015-01-01T00:00:00Z",
    owner: { login: name.split("/")[0] },
    primaryLanguage: lang ? { name: lang, color: "#000" } : null,
    ...extra,
  };
}

function collection(p: Partial<GhContributionsCollection> = {}): GhContributionsCollection {
  return {
    totalCommitContributions: 0,
    totalIssueContributions: 0,
    totalPullRequestContributions: 0,
    totalPullRequestReviewContributions: 0,
    restrictedContributionsCount: 0,
    totalRepositoriesWithContributedCommits: 0,
    contributionCalendar: { weeks: [] },
    commitContributionsByRepository: [],
    pullRequestContributionsByRepository: [],
    ...p,
  };
}

function days(entries: [string, number][]) {
  return { weeks: [{ contributionDays: entries.map(([date, contributionCount]) => ({ date, contributionCount })) }] };
}

describe("eraBadgeFor", () => {
  it.each([
    ["2012-05-01T00:00:00Z", "ancient"],
    ["2016-12-31T00:00:00Z", "ancient"],
    ["2017-01-01T00:00:00Z", "artisan"],
    ["2019-12-31T00:00:00Z", "artisan"],
    ["2020-01-01T00:00:00Z", "romantic"],
    ["2022-11-29T23:59:59Z", "romantic"],
    ["2022-11-30T00:00:00Z", "native"],
  ])("%s → %s", (createdAt, badge) => {
    expect(eraBadgeFor(createdAt)).toBe(badge);
  });
});

describe("calendarStats", () => {
  it("computes active days, longest streak and the earliest peak day", () => {
    const m = new Map<string, number>([
      ["2021-01-01", 1],
      ["2021-01-02", 5],
      ["2021-01-03", 2],
      ["2021-01-05", 5],
      ["2021-01-06", 0],
    ]);
    expect(calendarStats(m)).toEqual({
      activeDays: 4,
      longestStreak: 3,
      peakDay: { date: "2021-01-02", count: 5 },
    });
  });

  it("handles an empty calendar", () => {
    expect(calendarStats(new Map())).toEqual({ activeDays: 0, longestStreak: 0, peakDay: null });
  });
});

describe("languageShares", () => {
  it("weights by commit count, not by current repo languages", () => {
    const shares = languageShares([
      { ref: repo("a/java", "Java"), commits: 60 },
      { ref: repo("a/js", "JavaScript"), commits: 30 },
      { ref: repo("a/js2", "JavaScript"), commits: 10 },
      { ref: repo("a/none", null), commits: 999 },
    ]);
    expect(shares.map((s) => [s.name, s.percent])).toEqual([
      ["Java", 60],
      ["JavaScript", 40],
    ]);
  });
});

describe("firstLine", () => {
  it("keeps only the subject line and truncates", () => {
    expect(firstLine("Initial commit\n\nbody")).toBe("Initial commit");
    expect(firstLine("x".repeat(200), 10)).toBe(`${"x".repeat(9)}…`);
  });
});

describe("analyze", () => {
  const chunks = buildChunks("2021-06-01T00:00:00Z", NOW);

  function raw(fill: (c: ChunkResult["chunk"]) => GhContributionsCollection): RawCollection {
    return {
      viewer: {
        databaseId: 42,
        login: "Octo",
        name: "Octo Cat",
        avatarUrl: "https://example.com/a.png",
        createdAt: "2021-06-01T00:00:00Z",
        contributionsCollection: { contributionYears: [2021, 2022, 2023, 2024] },
        repositories: { nodes: [] },
      },
      accountStart: "2021-06-01T00:00:00Z",
      chunks: chunks.map((chunk) => ({ chunk, data: fill(chunk) })),
      oldestCommit: {
        message: "asdf\n\nmore",
        date: "2021-06-02T00:00:00Z",
        repo: "octo/secret",
        repoIsPrivate: true,
        url: "https://github.com/octo/secret/commit/1",
      },
      collectedAt: NOW,
    };
  }

  const report = analyze(
    raw((c) =>
      c.era === "ba"
        ? collection({
            totalCommitContributions: 100,
            totalPullRequestContributions: 5,
            restrictedContributionsCount: 3,
            contributionCalendar: days([
              // 2022 청크(~11/30)에 대해 범위 밖 날짜는 무시되어야 한다
              [`${c.year}-06-10`, 7],
              ["2022-12-05", 99],
            ]),
            commitContributionsByRepository: [
              { contributions: { totalCount: 100 }, repository: repo("octo/app", "Kotlin") },
            ],
            pullRequestContributionsByRepository: [
              { contributions: { totalCount: 4 }, repository: repo("facebook/react", "JavaScript") },
              { contributions: { totalCount: 1 }, repository: repo("Octo/app", "Kotlin", { owner: { login: "Octo" } }) },
            ],
          })
        : collection({ totalCommitContributions: 10 }),
    ),
  );

  it("aggregates B.A. across yearly chunks", () => {
    const ba = report.eras.ba!;
    expect(ba.totals).toEqual({ commits: 200, pullRequests: 10, issues: 0, reviews: 0, restricted: 6, all: 216 });
    expect(ba.yearly).toEqual([
      { year: 2021, contributions: 108 },
      { year: 2022, contributions: 108 },
    ]);
    expect(ba.topRepos[0]).toMatchObject({ name: "octo/app", commits: 200 });
    expect(ba.topLanguages).toEqual([{ name: "Kotlin", color: "#000", percent: 100 }]);
  });

  it("ignores calendar days outside the chunk window", () => {
    expect(report.eras.ba!.peakDay).toEqual({ date: "2021-06-10", count: 7 });
    expect(report.eras.ba!.activeDays).toBe(2);
  });

  it("counts only PRs to other people's public repos as OSS", () => {
    expect(report.eras.ba!.oss).toMatchObject({ repos: 1, pullRequests: 8 });
  });

  it("masks private repos in genesis", () => {
    expect(report.genesis.oldestCommit).toEqual({
      message: "asdf",
      date: "2021-06-02T00:00:00Z",
      repo: "비공개 저장소",
      url: null,
    });
  });

  it("fills later eras and the badge", () => {
    expect(report.eraBadge).toBe("romantic");
    expect(report.eras["2023"]!.totals.commits).toBe(20);
    expect(report.eras["2024"]!.totals.commits).toBe(10);
  });
});

describe("archetypeFor", () => {
  const base = {
    key: "ba" as const,
    from: "",
    to: "",
    totals: { commits: 100, pullRequests: 0, issues: 0, reviews: 0, restricted: 0, all: 100 },
    activeDays: 50,
    longestStreak: 3,
    peakDay: { date: "2020-01-01", count: 5 },
    topLanguages: [],
    topRepos: [],
    repoCount: 5,
    oss: { repos: 0, pullRequests: 0, top: [] },
    yearly: [],
  };

  it("treats mostly-private developers as dark matter", () => {
    expect(archetypeFor({ ...base, totals: { ...base.totals, restricted: 500, all: 600 } })).toBe("dark-matter");
    expect(archetypeFor({ ...base, totals: { ...base.totals, commits: 3, all: 3 } })).toBe("dark-matter");
  });

  it("falls back to steady", () => {
    expect(archetypeFor(base)).toBe("steady");
  });

  it("detects the berserker", () => {
    expect(archetypeFor({ ...base, peakDay: { date: "2020-01-01", count: 47 } })).toBe("berserker");
  });
});

describe("formatDate", () => {
  it("keeps the author's local date instead of shifting to UTC", async () => {
    const { formatDate } = await import("../report/copy");
    expect(formatDate("2021-10-28T01:48:04.000+09:00")).toBe("2021년 10월 28일");
    expect(formatDate("2022-07-30")).toBe("2022년 7월 30일");
  });
});
