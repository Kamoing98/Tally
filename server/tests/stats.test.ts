import { describe, expect, it } from "vitest";
import { buildSummary, isoDay, weekStartUTC, windowStart, type StatAction } from "../src/lib/stats";

// Wednesday 2026-12-02
const NOW = new Date("2026-12-02T10:00:00Z");
const a = (userId: string, title: string, category: StatAction["category"], impactScore: number, date: string): StatAction => ({
  userId, title, category, impactScore, date: new Date(`${date}T00:00:00Z`),
});

describe("week helpers", () => {
  it("snaps any day to the Monday of its week (UTC)", () => {
    expect(isoDay(weekStartUTC(new Date("2026-12-02T23:59:00Z")))).toBe("2026-11-30"); // Wed
    expect(isoDay(weekStartUTC(new Date("2026-11-30T00:00:00Z")))).toBe("2026-11-30"); // Mon
    expect(isoDay(weekStartUTC(new Date("2026-12-06T12:00:00Z")))).toBe("2026-11-30"); // Sun
  });
  it("window covers the requested number of weeks ending this week", () => {
    expect(isoDay(windowStart(8, NOW))).toBe("2026-10-12");
    expect(isoDay(windowStart(1, NOW))).toBe("2026-11-30");
  });
});

describe("buildSummary", () => {
  const data = [
    a("u1", "Cycled to work", "TRANSPORT", 2.0, "2026-12-01"),
    a("u2", "cycled to work ", "TRANSPORT", 3.0, "2026-11-25"),
    a("u1", "Meatless day", "FOOD", 4.0, "2026-11-25"),
    a("u1", "Secret personal note", "WASTE", 1.0, "2026-10-14"),
    a("u3", "Old action", "ENERGY", 9.0, "2026-01-01"), // outside window
  ];

  it("returns one zero-filled row per week with every category", () => {
    const s = buildSummary(data, "community", 8, NOW);
    expect(s.byWeek).toHaveLength(8);
    expect(s.byWeek[0].weekStart).toBe("2026-10-12");
    expect(s.byWeek[7].weekStart).toBe("2026-11-30");
    expect(s.byWeek[3]).toEqual({ weekStart: "2026-11-02", TRANSPORT: 0, FOOD: 0, ENERGY: 0, WASTE: 0, SHOPPING: 0 });
  });

  it("totals match the underlying actions and ignore out-of-window ones", () => {
    const s = buildSummary(data, "community", 8, NOW);
    expect(s.totalImpact).toBe(10);
    expect(s.actionCount).toBe(4);
    expect(s.activeUsers).toBe(2);
    const sumWeeks = s.byWeek.reduce((n, w) => n + w.TRANSPORT + w.FOOD + w.ENERGY + w.WASTE + w.SHOPPING, 0);
    expect(sumWeeks).toBe(s.totalImpact);
    expect(s.byCategory.find((c) => c.category === "TRANSPORT")).toEqual({ category: "TRANSPORT", total: 5, count: 2 });
    expect(s.byCategory.find((c) => c.category === "ENERGY")?.total).toBe(0);
  });

  it("community top actions only include titles shared by 2+ people (case/space-insensitive)", () => {
    const s = buildSummary(data, "community", 8, NOW);
    expect(s.topActions).toEqual([{ title: "Cycled to work", count: 2, total: 5 }]);
  });

  it("personal scope ranks all of the user's own titles", () => {
    const mine = data.filter((x) => x.userId === "u1");
    const s = buildSummary(mine, "me", 8, NOW);
    expect(s.topActions.map((t) => t.title)).toContain("Secret personal note");
  });

  it("handles no data", () => {
    const s = buildSummary([], "community", 8, NOW);
    expect(s.actionCount).toBe(0);
    expect(s.totalImpact).toBe(0);
    expect(s.topActions).toEqual([]);
    expect(s.byWeek).toHaveLength(8);
  });
});
