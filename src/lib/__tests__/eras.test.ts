import { describe, expect, it } from "vitest";
import { buildChunks, CHATGPT_CUTOFF, resolveEraWindow, getEra } from "../eras";

const NOW = "2026-11-26T00:00:00Z";
const YEAR_MS = 366 * 86_400_000;

describe("buildChunks", () => {
  it("splits eras on calendar years and the ChatGPT cutoff", () => {
    const chunks = buildChunks("2020-06-15T10:00:00Z", NOW);
    expect(chunks.map((c) => [c.era, c.from.slice(0, 10), c.to.slice(0, 10)])).toEqual([
      ["ba", "2020-06-15", "2021-01-01"],
      ["ba", "2021-01-01", "2022-01-01"],
      ["ba", "2022-01-01", "2022-11-30"],
      ["2023", "2022-11-30", "2023-01-01"],
      ["2023", "2023-01-01", "2024-01-01"],
      ["2024", "2024-01-01", "2025-01-01"],
      ["2025", "2025-01-01", "2026-01-01"],
      // 진행 중인 2026 은 '지금'까지만 조회
      ["2026", "2026-01-01", "2026-11-26"],
    ]);
  });

  it("keeps every chunk within GitHub's one-year limit and contiguous", () => {
    const chunks = buildChunks("2009-03-01T00:00:00Z", NOW);
    for (const c of chunks) {
      expect(Date.parse(c.to) - Date.parse(c.from)).toBeLessThanOrEqual(YEAR_MS);
    }
    for (let i = 1; i < chunks.length; i++) {
      expect(chunks[i].from).toBe(chunks[i - 1].to);
    }
  });

  it("skips B.A. for accounts created after the cutoff", () => {
    const chunks = buildChunks("2023-05-01T00:00:00Z", NOW);
    expect(chunks.some((c) => c.era === "ba")).toBe(false);
    expect(chunks[0].from.slice(0, 10)).toBe("2023-05-01");
  });

  it("does not query the future", () => {
    expect(resolveEraWindow(getEra("2024"), "2015-01-01T00:00:00Z", "2024-06-01T00:00:00Z"))
      .toEqual({ from: "2024-01-01T00:00:00.000Z", to: "2024-06-01T00:00:00.000Z" });
    expect(resolveEraWindow(getEra("2024"), "2015-01-01T00:00:00Z", "2023-06-01T00:00:00Z"))
      .toBeNull();
  });

  it("marks only the current year as in progress", async () => {
    const { isInProgress } = await import("../eras");
    expect(isInProgress(getEra("2026"), NOW)).toBe(true);
    expect(isInProgress(getEra("2025"), NOW)).toBe(false);
  });

  it("uses the ChatGPT launch date as the B.A. boundary", () => {
    expect(getEra("ba").to).toBe(CHATGPT_CUTOFF);
    expect(getEra("2023").from).toBe(CHATGPT_CUTOFF);
  });
});
