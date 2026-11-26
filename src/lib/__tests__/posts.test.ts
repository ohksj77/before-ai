import { describe, expect, it } from "vitest";
import { buildSnapshot, parsePostInput } from "../posts/snapshot";
import { DEMO_REPORT } from "../report/demo";

describe("parsePostInput", () => {
  it("accepts a phrase that belongs to the era or is common", () => {
    expect(parsePostInput({ era: "ba", phrase: "ba.stackoverflow", includeGenesis: true })).toEqual({
      ok: true,
      era: "ba",
      phrase: "ba.stackoverflow",
      includeGenesis: true,
    });
    expect(parsePostInput({ era: "2024", phrase: "any.respect" }).ok).toBe(true);
  });

  it("rejects free text, other eras' phrases and unknown eras", () => {
    expect(parsePostInput({ era: "ba", phrase: "아무 말이나 써 볼게요" }).ok).toBe(false);
    expect(parsePostInput({ era: "ba", phrase: "2024.tab" }).ok).toBe(false);
    expect(parsePostInput({ era: "1999", phrase: "any.respect" }).ok).toBe(false);
    expect(parsePostInput({ era: "ba" }).ok).toBe(false);
    expect(parsePostInput(null).ok).toBe(false);
  });

  it("treats includeGenesis as opt-in", () => {
    const r = parsePostInput({ era: "ba", phrase: "any.respect", includeGenesis: "yes" });
    expect(r.ok && r.includeGenesis).toBe(false);
  });
});

describe("phrases", () => {
  it("lists era phrases first, then common ones, and falls back for unknown keys", async () => {
    const { phrasesFor, phraseText, DEFAULT_PHRASE } = await import("../posts/phrases");
    const keys = phrasesFor("2026").map((p) => p.key);
    expect(keys[0].startsWith("2026.")).toBe(true);
    expect(keys.some((k) => k.startsWith("ba."))).toBe(false);
    expect(keys.at(-1)!.startsWith("any.")).toBe(true);
    expect(phraseText("deleted.key")).toBe(phraseText(DEFAULT_PHRASE));
  });
});

describe("buildSnapshot", () => {
  it("includes the oldest commit only for B.A. posts that opt in", () => {
    expect(buildSnapshot(DEMO_REPORT, "ba", { includeGenesis: true }).oldestCommit?.message).toBe("진짜최종_v2_final");
    expect(buildSnapshot(DEMO_REPORT, "ba", { includeGenesis: false }).oldestCommit).toBeNull();
    expect(buildSnapshot(DEMO_REPORT, "2023", { includeGenesis: true }).oldestCommit).toBeNull();
  });

  it("keeps only summary stats", () => {
    const s = buildSnapshot(DEMO_REPORT, "2024", { includeGenesis: false });
    expect(s.stats).toMatchObject({ all: 1818, commits: 951, archetype: "steady" });
    expect(Object.keys(s.stats!)).not.toContain("topRepos");
  });

  it("represents eras the user did not exist in as null stats", () => {
    const report = { ...DEMO_REPORT, eras: { ...DEMO_REPORT.eras, ba: null } };
    expect(buildSnapshot(report, "ba", { includeGenesis: true }).stats).toBeNull();
  });
});

describe("renderBadge", () => {
  it("escapes text and keeps the label/value widths consistent", async () => {
    const { renderBadge, textWidth } = await import("../badge");
    const svg = renderBadge({ label: "Before AI", value: "<script>&", color: "#1a7f4b" });
    expect(svg).not.toContain("<script>");
    expect(svg).toContain("&lt;script&gt;&amp;");
    const w = textWidth("Before AI") + 12 + textWidth("<script>&") + 12;
    expect(svg).toContain(`width="${w}"`);
  });
});

describe("cohortCopy", () => {
  it("hides ranks for small cohorts", async () => {
    const { cohortCopy } = await import("../report/copy");
    expect(cohortCopy({ year: 2021, size: 10, above: 0 }, 30)).toBeNull();
  });

  it("shows top percentages only for the upper half", async () => {
    const { cohortCopy } = await import("../report/copy");
    expect(cohortCopy({ year: 2021, size: 100, above: 0 }, 30)?.text).toBe("2021년 가입 동기 100명 중 1위");
    expect(cohortCopy({ year: 2021, size: 100, above: 11 }, 30)?.text).toBe("2021년 가입 동기 100명 중 상위 12%");
    expect(cohortCopy({ year: 2021, size: 100, above: 49 }, 30)?.text).toBe("2021년 가입 동기 100명 중 상위 50%");
    expect(cohortCopy({ year: 2021, size: 100, above: 50 }, 30)?.text).toBe("2021년 가입 동기 100명과 함께 쌓아 올린 기록");
  });
});

describe("OAuth state", () => {
  it("keeps several pending states so parallel logins do not break each other", async () => {
    const { pushOAuthState, consumeOAuthState } = await import("../auth/oauth-state");
    const s: { oauthStates?: { s: string; t: number }[] } = {};
    pushOAuthState(s, "tab1", 1000);
    pushOAuthState(s, "tab2", 2000);
    expect(consumeOAuthState(s, "tab1", 3000)).toBe(true);
    expect(consumeOAuthState(s, "tab1", 3000)).toBe(false); // 재사용 불가
    expect(consumeOAuthState(s, "tab2", 3000)).toBe(true);
  });

  it("rejects expired and unknown states", async () => {
    const { pushOAuthState, consumeOAuthState } = await import("../auth/oauth-state");
    const s: { oauthStates?: { s: string; t: number }[] } = {};
    pushOAuthState(s, "old", 0);
    expect(consumeOAuthState(s, "old", 11 * 60 * 1000)).toBe(false);
    expect(consumeOAuthState(s, "nope", 0)).toBe(false);
    for (let i = 0; i < 9; i++) pushOAuthState(s, `s${i}`, 100);
    expect(s.oauthStates).toHaveLength(5);
  });
});

describe("renderCardBadge", () => {
  it("renders the total, a sparkline bar per active year and the era badge", async () => {
    const { renderCardBadge } = await import("../badge");
    const svg = renderCardBadge({
      total: 4211,
      sinceYear: 2014,
      eraBadge: "ancient",
      yearly: [
        { year: 2014, contributions: 10 },
        { year: 2015, contributions: 0 },
        { year: 2016, contributions: 30 },
      ],
    });
    expect(svg).toContain(">4,211<");
    expect(svg).toContain("ANCIENT PIONEER");
    expect(svg).toContain("since 2014");
    expect(svg.match(/<path /g)).toHaveLength(2); // 0인 해는 막대 없음
    expect(svg).toContain("'14");
  });

  it("handles AI natives and escapes the host on unverified cards", async () => {
    const { renderCardBadge, renderUnverifiedCard } = await import("../badge");
    expect(renderCardBadge({ total: null, sinceYear: 2024, eraBadge: "native", yearly: [] })).toContain("AI NATIVE");
    expect(renderUnverifiedCard("<evil>")).not.toContain("<evil>");
  });
});
