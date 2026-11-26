import { REPORT_VERSION, type EraStats, type Report } from "./types";

/** 랜딩 미리보기 · 기본 OG 이미지 · 로컬 UI 확인용 가상 개발자. */
export const DEMO_LOGIN = "~demo";

const ba: EraStats = {
  key: "ba",
  from: "2014-03-02T00:00:00.000Z",
  to: "2022-11-30T00:00:00.000Z",
  totals: { commits: 2418, pullRequests: 186, issues: 94, reviews: 211, restricted: 1302, all: 4211 },
  activeDays: 1187,
  longestStreak: 41,
  peakDay: { date: "2021-05-14", count: 47 },
  topLanguages: [
    { name: "Java", color: "#b07219", percent: 62 },
    { name: "JavaScript", color: "#f1e05a", percent: 24 },
    { name: "Python", color: "#3572A5", percent: 14 },
  ],
  topRepos: [
    { name: "demo-dev/spring-shop", url: null, commits: 812, stars: 37, language: "Java", isPrivate: false },
    { name: "demo-dev/jquery-todo", url: null, commits: 344, stars: 5, language: "JavaScript", isPrivate: false },
    { name: "demo-dev/algorithm-study", url: null, commits: 301, stars: 12, language: "Python", isPrivate: false },
    { name: "demo-dev/dotfiles", url: null, commits: 158, stars: 2, language: "Shell", isPrivate: false },
    { name: "demo-dev/blog", url: null, commits: 97, stars: 1, language: "HTML", isPrivate: false },
  ],
  repoCount: 38,
  oss: {
    repos: 7,
    pullRequests: 23,
    top: [
      { name: "spring-projects/spring-boot", url: null, commits: 6, stars: 0, language: "Java", isPrivate: false },
      { name: "naver/fixture-monkey", url: null, commits: 4, stars: 0, language: "Java", isPrivate: false },
    ],
  },
  yearly: [
    { year: 2014, contributions: 121 },
    { year: 2015, contributions: 288 },
    { year: 2016, contributions: 402 },
    { year: 2017, contributions: 515 },
    { year: 2018, contributions: 633 },
    { year: 2019, contributions: 701 },
    { year: 2020, contributions: 588 },
    { year: 2021, contributions: 612 },
    { year: 2022, contributions: 351 },
  ],
  archetype: "berserker",
};

export const DEMO_REPORT: Report = {
  version: REPORT_VERSION,
  generatedAt: "2026-11-26T00:00:00.000Z",
  user: {
    githubId: 0,
    login: "demo-dev",
    name: "수공업 개발자",
    avatarUrl: "",
    createdAt: "2014-03-02T00:00:00.000Z",
  },
  eraBadge: "ancient",
  genesis: {
    firstRepo: {
      name: "demo-dev/hello-world",
      description: "나의 첫 번째 저장소",
      createdAt: "2014-03-02T09:12:00.000Z",
      url: "https://github.com",
      language: "Java",
    },
    oldestCommit: {
      message: "진짜최종_v2_final",
      date: "2014-03-02T15:41:00.000Z",
      repo: "demo-dev/hello-world",
      url: null,
    },
  },
  eras: {
    ba,
    "2023": {
      ...ba,
      key: "2023",
      from: "2022-11-30T00:00:00.000Z",
      to: "2024-01-01T00:00:00.000Z",
      totals: { commits: 702, pullRequests: 64, issues: 12, reviews: 88, restricted: 420, all: 1286 },
      activeDays: 201,
      longestStreak: 12,
      peakDay: { date: "2023-03-15", count: 29 },
      topLanguages: [
        { name: "Kotlin", color: "#A97BFF", percent: 55 },
        { name: "TypeScript", color: "#3178c6", percent: 35 },
        { name: "Java", color: "#b07219", percent: 10 },
      ],
      yearly: [
        { year: 2022, contributions: 96 },
        { year: 2023, contributions: 1190 },
      ],
      archetype: "steady",
    },
    "2024": {
      ...ba,
      key: "2024",
      from: "2024-01-01T00:00:00.000Z",
      to: "2025-01-01T00:00:00.000Z",
      totals: { commits: 951, pullRequests: 97, issues: 20, reviews: 140, restricted: 610, all: 1818 },
      activeDays: 244,
      longestStreak: 19,
      peakDay: { date: "2024-09-02", count: 33 },
      topLanguages: [
        { name: "TypeScript", color: "#3178c6", percent: 58 },
        { name: "Kotlin", color: "#A97BFF", percent: 30 },
        { name: "Python", color: "#3572A5", percent: 12 },
      ],
      yearly: [{ year: 2024, contributions: 1818 }],
      archetype: "steady",
    },
  },
};
