/**
 * In-browser stand-in for the API, used only by the demo build (VITE_DEMO=true).
 * Same contract as the real server; data lives in memory and resets on reload.
 */
import { tokenStore } from "../lib/api";
import { ApiError } from "../lib/errors";
import type { Action, ActionCategory, ActionInput, Resource, Scope, User } from "../lib/types";
import { ACTION_CATEGORIES } from "./categories";
import { buildSummary } from "./stats";

type U = User & { password: string };
type A = Action & { userId: string };
interface Db {
  users: U[];
  actions: A[];
  resources: Omit<Resource, "bookmarked">[];
  bookmarks: { userId: string; resourceId: string }[];
}

const TEMPLATES: Record<ActionCategory, [string, number, number][]> = {
  TRANSPORT: [["Cycled to work", 1.5, 4], ["Took the bus instead of driving", 2, 5], ["Carpooled with colleagues", 1, 3.5], ["Walked to the market", 0.5, 1.5]],
  FOOD: [["Plant-based lunch", 1, 3], ["Meatless day", 2, 5], ["Bought local produce", 0.5, 2], ["Cooked at home, no food waste", 0.8, 2.5]],
  ENERGY: [["Switched to LED bulbs", 0.5, 2], ["Line-dried laundry", 1, 2.5], ["Unplugged idle devices", 0.3, 1.2], ["Took a shorter shower", 0.4, 1.5]],
  WASTE: [["Composted kitchen scraps", 0.5, 1.8], ["Recycled plastics and paper", 0.4, 1.5], ["Used a reusable bottle", 0.1, 0.5], ["Repaired instead of replacing", 2, 6]],
  SHOPPING: [["Bought second-hand clothes", 3, 8], ["Brought reusable shopping bag", 0.1, 0.4], ["Skipped an unnecessary purchase", 1, 4], ["Borrowed instead of buying", 1.5, 5]],
};
const WEIGHTED: ActionCategory[] = ["TRANSPORT", "TRANSPORT", "TRANSPORT", "FOOD", "FOOD", "FOOD", "ENERGY", "ENERGY", "WASTE", "WASTE", "SHOPPING"];

const RESOURCES: [string, string, string, Resource["category"]][] = [
  ["IPCC Sixth Assessment Synthesis Report", "https://www.ipcc.ch/report/ar6/syr/", "The scientific consensus on climate change, impacts and mitigation.", "ARTICLES"],
  ["Carbon Brief: Explainers", "https://www.carbonbrief.org/explainers/", "Clear, sourced explainers on climate science and policy.", "ARTICLES"],
  ["Project Drawdown Solutions", "https://drawdown.org/solutions", "Ranked list of climate solutions and their projected impact.", "ARTICLES"],
  ["Our World in Data: CO2 and Greenhouse Gas Emissions", "https://ourworldindata.org/co2-and-greenhouse-gas-emissions", "Data-driven overview of where emissions come from.", "ARTICLES"],
  ["Climate change explainer videos", "https://www.youtube.com/results?search_query=climate+change+explained", "Short explainers on how climate change works.", "VIDEOS"],
  ["Low-carbon living tips", "https://www.youtube.com/results?search_query=low+carbon+lifestyle+tips", "Practical everyday changes that reduce your footprint.", "VIDEOS"],
  ["Home composting how-to", "https://www.youtube.com/results?search_query=home+composting+beginners", "Getting started with composting at home.", "VIDEOS"],
  ["Drawdown (Paul Hawken)", "https://www.goodreads.com/search?q=drawdown+paul+hawken", "The most comprehensive plan proposed to reverse global warming.", "BOOKS"],
  ["How Bad Are Bananas? (Mike Berners-Lee)", "https://www.goodreads.com/search?q=how+bad+are+bananas", "The carbon footprint of everyday things.", "BOOKS"],
  ["Not the End of the World (Hannah Ritchie)", "https://www.goodreads.com/search?q=not+the+end+of+the+world+hannah+ritchie", "A data-led, hopeful look at environmental problems.", "BOOKS"],
  ["Climate podcasts", "https://open.spotify.com/search/climate%20podcast", "Conversations on climate solutions and action.", "PODCASTS"],
  ["Sustainable living podcasts", "https://open.spotify.com/search/sustainable%20living%20podcast", "Everyday habits for a lower-impact life.", "PODCASTS"],
];

let db: Db | null = null;

function init(): Db {
  let seed = 42;
  const rand = () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const names = ["Amina Wanjiru", "Brian Otieno", "Chloe Mutua", "Dev Patel", "Esther Kamau"];
  const users: U[] = names.map((name, i) => ({
    id: `u${i + 1}`, name, email: `${name.split(" ")[0].toLowerCase()}@example.com`, password: "Password123!", avatar: null,
  }));
  const day = 86400000;
  const today = new Date(); today.setUTCHours(0, 0, 0, 0);
  const actions: A[] = [];
  for (let i = 0; i < 90; i++) {
    const category = WEIGHTED[Math.floor(rand() * WEIGHTED.length)];
    const [title, min, max] = TEMPLATES[category][Math.floor(rand() * 4)];
    const date = new Date(today.getTime() - Math.floor(Math.pow(rand(), 1.4) * 60) * day).toISOString();
    actions.push({
      id: `a${i + 1}`, userId: users[i % 5].id, title, category, date, createdAt: date,
      impactScore: Math.round((min + rand() * (max - min)) * 10) / 10,
    });
  }
  const resources = RESOURCES.map(([title, url, description, category], i) => ({ id: `r${i + 1}`, title, url, description, category }));
  const bookmarks = users.flatMap((u, i) => [0, 1, 2].map((k) => ({ userId: u.id, resourceId: `r${((i * 3 + k * 4) % 12) + 1}` })));
  return { users, actions, resources, bookmarks };
}

const store = () => (db ??= init());
const wait = () => new Promise<void>((r) => setTimeout(r, 120));
const publicUser = ({ password: _p, ...u }: U): User => u;

function me(): U {
  const u = store().users.find((x) => x.id === tokenStore.get());
  if (!u) throw new ApiError("Your session has expired. Log in again.", 401);
  return u;
}

function check(input: ActionInput) {
  const fields: Record<string, string> = {};
  const title = input.title.trim();
  if (!title) fields.title = "Describe what you did.";
  else if (title.length > 120) fields.title = "Keep it under 120 characters.";
  if (!(input.impactScore >= 0)) fields.impactScore = "Enter a number of 0 or more.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) fields.date = "Choose a valid date.";
  if (Object.keys(fields).length) throw new ApiError("Check the highlighted fields and try again.", 400, fields);
}

const withMark = (r: Omit<Resource, "bookmarked">, userId: string): Resource => ({
  ...r, bookmarked: store().bookmarks.some((b) => b.userId === userId && b.resourceId === r.id),
});

export const mockApi = {
  auth: {
    login: async (email: string, password: string) => {
      await wait();
      const u = store().users.find((x) => x.email === email.trim().toLowerCase());
      if (!u || u.password !== password) throw new ApiError("That email and password don't match.", 401);
      return { token: u.id, user: publicUser(u) };
    },
    register: async (name: string, email: string, password: string) => {
      await wait();
      const d = store();
      const e = email.trim().toLowerCase();
      if (d.users.some((x) => x.email === e)) throw new ApiError("An account with this email already exists.", 409);
      const u: U = { id: `u${d.users.length + 1}`, name, email: e, password, avatar: null };
      d.users.push(u);
      return { token: u.id, user: publicUser(u) };
    },
    me: async () => { await wait(); return publicUser(me()); },
  },
  actions: {
    list: async (p: { page: number; pageSize: number; category?: string }) => {
      await wait();
      const u = me();
      const all = store().actions
        .filter((a) => a.userId === u.id && (!p.category || a.category === p.category))
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
      const items = all.slice((p.page - 1) * p.pageSize, p.page * p.pageSize).map(({ userId: _u, ...a }) => a);
      return { items, total: all.length, page: p.page, pageSize: p.pageSize };
    },
    create: async (input: ActionInput) => {
      await wait();
      const u = me(); check(input);
      const d = store();
      const now = new Date().toISOString();
      const a: A = { id: `a${d.actions.length + 1}-${Date.now()}`, userId: u.id, title: input.title.trim(), category: input.category, impactScore: input.impactScore, date: `${input.date}T00:00:00.000Z`, createdAt: now };
      d.actions.push(a);
      const { userId: _u, ...rest } = a;
      return rest;
    },
    update: async (id: string, input: ActionInput) => {
      await wait();
      const u = me(); check(input);
      const a = store().actions.find((x) => x.id === id && x.userId === u.id);
      if (!a) throw new ApiError("Action not found.", 404);
      Object.assign(a, { title: input.title.trim(), category: input.category, impactScore: input.impactScore, date: `${input.date}T00:00:00.000Z` });
      const { userId: _u, ...rest } = a;
      return rest;
    },
    remove: async (id: string) => {
      await wait();
      const u = me(); const d = store();
      const i = d.actions.findIndex((x) => x.id === id && x.userId === u.id);
      if (i < 0) throw new ApiError("Action not found.", 404);
      d.actions.splice(i, 1);
    },
  },
  resources: {
    list: async (p: { category?: string; q?: string }) => {
      await wait();
      const u = me();
      const q = p.q?.toLowerCase();
      return store().resources
        .filter((r) => (!p.category || r.category === p.category) && (!q || r.title.toLowerCase().includes(q) || r.description.toLowerCase().includes(q)))
        .map((r) => withMark(r, u.id));
    },
  },
  bookmarks: {
    list: async () => {
      await wait();
      const u = me(); const d = store();
      return d.bookmarks.filter((b) => b.userId === u.id).map((b) => withMark(d.resources.find((r) => r.id === b.resourceId)!, u.id));
    },
    add: async (resourceId: string) => {
      await wait();
      const u = me(); const d = store();
      if (!d.resources.some((r) => r.id === resourceId)) throw new ApiError("Resource not found.", 404);
      if (!d.bookmarks.some((b) => b.userId === u.id && b.resourceId === resourceId)) d.bookmarks.push({ userId: u.id, resourceId });
    },
    remove: async (resourceId: string) => {
      await wait();
      const u = me(); const d = store();
      d.bookmarks = d.bookmarks.filter((b) => !(b.userId === u.id && b.resourceId === resourceId));
    },
  },
  stats: {
    summary: async (scope: Scope, weeks = 8) => {
      await wait();
      const u = me();
      const list = store().actions.filter((a) => scope === "community" || a.userId === u.id)
        .map((a) => ({ userId: a.userId, title: a.title, category: a.category as (typeof ACTION_CATEGORIES)[number], impactScore: a.impactScore, date: new Date(a.date) }));
      return buildSummary(list, scope, weeks);
    },
  },
};
