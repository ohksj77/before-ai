import { describe, expect, it } from "vitest";
import { DEMO_REPORT } from "../report/demo";
import type { Report } from "../report/types";
import { compareReports, vsHeadline } from "../vs";

const weaker: Report = {
  ...DEMO_REPORT,
  user: { ...DEMO_REPORT.user, githubId: 2, login: "junior", createdAt: "2020-05-01T00:00:00Z" },
  eraBadge: "romantic",
  eras: {
    ...DEMO_REPORT.eras,
    ba: {
      ...DEMO_REPORT.eras.ba!,
      totals: { ...DEMO_REPORT.eras.ba!.totals, all: 10, commits: 5 },
      longestStreak: 99,
    },
  },
};

describe("compareReports", () => {
  it("scores numeric rows and the GitHub senior row", () => {
    const r = compareReports(DEMO_REPORT, weaker, "ba");
    const row = (k: string) => r.rows.find((x) => x.key === k)!;
    expect(row("all").winner).toBe("a");
    expect(row("streak").winner).toBe("b");
    expect(row("senior").winner).toBe("a");
    expect(row("prs").winner).toBe("tie");
    expect(row("badge").winner).toBeNull();
    expect(r.score).toEqual({ a: 3, b: 1 });
    expect(r.winner).toBe("a");
  });

  it("gives the point to the side that has a record when the other does not", () => {
    const native: Report = { ...weaker, eras: { ...weaker.eras, ba: null } };
    const r = compareReports(DEMO_REPORT, native, "ba");
    expect(r.rows.find((x) => x.key === "all")).toMatchObject({ b: "—", winner: "a" });
  });

  it("does not score the senior row outside B.A.", () => {
    const r = compareReports(DEMO_REPORT, weaker, "2024");
    expect(r.rows.some((x) => x.key === "senior")).toBe(false);
    expect(r.winner).toBe("tie");
    expect(vsHeadline("demo-dev", "junior", r)).toContain("막상막하");
  });
});
