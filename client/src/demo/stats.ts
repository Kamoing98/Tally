import { ACTION_CATEGORIES, type ActionCategory } from "./categories";

export type Scope = "community" | "me";

export interface StatAction {
  userId: string;
  title: string;
  category: ActionCategory;
  impactScore: number;
  date: Date;
}

export type WeekRow = { weekStart: string } & Record<ActionCategory, number>;

export interface Summary {
  totalImpact: number;
  actionCount: number;
  activeUsers: number;
  byCategory: { category: ActionCategory; total: number; count: number }[];
  byWeek: WeekRow[];
  topActions: { title: string; count: number; total: number }[];
}

const DAY = 24 * 60 * 60 * 1000;
const r1 = (n: number) => Math.round(n * 10) / 10;
export const isoDay = (d: Date) => d.toISOString().slice(0, 10);

/** Monday 00:00 UTC of the week containing d */
export function weekStartUTC(d: Date): Date {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const sinceMonday = (x.getUTCDay() + 6) % 7;
  return new Date(x.getTime() - sinceMonday * DAY);
}

/** First Monday of the window that ends with the current week */
export function windowStart(weeks: number, now = new Date()): Date {
  return new Date(weekStartUTC(now).getTime() - (weeks - 1) * 7 * DAY);
}

const TOP_N = 5;
// Community view only ranks titles used by at least this many different people,
// so one person's free-text title is never exposed to everyone.
const COMMUNITY_MIN_USERS = 2;

export function buildSummary(
  actions: StatAction[],
  scope: Scope,
  weeks: number,
  now = new Date()
): Summary {
  const start = windowStart(weeks, now);

  const rows = new Map<string, WeekRow>();
  for (let i = 0; i < weeks; i++) {
    const key = isoDay(new Date(start.getTime() + i * 7 * DAY));
    rows.set(key, {
      weekStart: key,
      TRANSPORT: 0, FOOD: 0, ENERGY: 0, WASTE: 0, SHOPPING: 0,
    });
  }

  const cat = new Map<ActionCategory, { total: number; count: number }>(
    ACTION_CATEGORIES.map((c) => [c, { total: 0, count: 0 }])
  );
  const titles = new Map<string, { title: string; count: number; total: number; users: Set<string> }>();
  const users = new Set<string>();
  let totalImpact = 0;
  let actionCount = 0;

  for (const a of actions) {
    const row = rows.get(isoDay(weekStartUTC(a.date)));
    if (!row) continue; // outside the window
    row[a.category] += a.impactScore;
    const c = cat.get(a.category)!;
    c.total += a.impactScore;
    c.count += 1;
    totalImpact += a.impactScore;
    actionCount += 1;
    users.add(a.userId);

    const key = a.title.trim().toLowerCase();
    const t = titles.get(key) ?? { title: a.title.trim(), count: 0, total: 0, users: new Set<string>() };
    t.count += 1;
    t.total += a.impactScore;
    t.users.add(a.userId);
    titles.set(key, t);
  }

  const topActions = [...titles.values()]
    .filter((t) => scope === "me" || t.users.size >= COMMUNITY_MIN_USERS)
    .sort((a, b) => b.count - a.count || b.total - a.total || a.title.localeCompare(b.title))
    .slice(0, TOP_N)
    .map((t) => ({ title: t.title, count: t.count, total: r1(t.total) }));

  return {
    totalImpact: r1(totalImpact),
    actionCount,
    activeUsers: users.size,
    byCategory: ACTION_CATEGORIES.map((c) => ({
      category: c,
      total: r1(cat.get(c)!.total),
      count: cat.get(c)!.count,
    })),
    byWeek: [...rows.values()].map((row) => ({
      ...row,
      TRANSPORT: r1(row.TRANSPORT),
      FOOD: r1(row.FOOD),
      ENERGY: r1(row.ENERGY),
      WASTE: r1(row.WASTE),
      SHOPPING: r1(row.SHOPPING),
    })),
    topActions,
  };
}
