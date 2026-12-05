/**
 * Seed script: 5 demo users, 12 resources, ~90 actions over the last 60 days.
 * Idempotent: safe to run repeatedly (npx prisma db seed).
 * Demo login: any seed email below, password "Password123!"
 *
 * package.json:
 *   "prisma": { "seed": "tsx prisma/seed.ts" }
 */
import { PrismaClient, ActionCategory, ResourceCategory } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

// Deterministic PRNG (mulberry32) so charts look the same every run
function makeRng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = makeRng(42);
const pick = <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];
const between = (min: number, max: number) =>
  Math.round((min + rand() * (max - min)) * 10) / 10;

const USERS = [
  { email: "amina@example.com", name: "Amina Wanjiru" },
  { email: "brian@example.com", name: "Brian Otieno" },
  { email: "chloe@example.com", name: "Chloe Mutua" },
  { email: "dev@example.com", name: "Dev Patel" },
  { email: "esther@example.com", name: "Esther Kamau" },
];

// kg CO2e saved per action (rough, illustrative ranges)
const TEMPLATES: Record<ActionCategory, { title: string; min: number; max: number }[]> = {
  TRANSPORT: [
    { title: "Cycled to work", min: 1.5, max: 4.0 },
    { title: "Took the bus instead of driving", min: 2.0, max: 5.0 },
    { title: "Carpooled with colleagues", min: 1.0, max: 3.5 },
    { title: "Walked to the market", min: 0.5, max: 1.5 },
  ],
  FOOD: [
    { title: "Plant-based lunch", min: 1.0, max: 3.0 },
    { title: "Meatless day", min: 2.0, max: 5.0 },
    { title: "Bought local produce", min: 0.5, max: 2.0 },
    { title: "Cooked at home, no food waste", min: 0.8, max: 2.5 },
  ],
  ENERGY: [
    { title: "Switched to LED bulbs", min: 0.5, max: 2.0 },
    { title: "Line-dried laundry", min: 1.0, max: 2.5 },
    { title: "Unplugged idle devices", min: 0.3, max: 1.2 },
    { title: "Took a shorter shower", min: 0.4, max: 1.5 },
  ],
  WASTE: [
    { title: "Composted kitchen scraps", min: 0.5, max: 1.8 },
    { title: "Recycled plastics and paper", min: 0.4, max: 1.5 },
    { title: "Used a reusable bottle", min: 0.1, max: 0.5 },
    { title: "Repaired instead of replacing", min: 2.0, max: 6.0 },
  ],
  SHOPPING: [
    { title: "Bought second-hand clothes", min: 3.0, max: 8.0 },
    { title: "Brought reusable shopping bag", min: 0.1, max: 0.4 },
    { title: "Skipped an unnecessary purchase", min: 1.0, max: 4.0 },
    { title: "Borrowed instead of buying", min: 1.5, max: 5.0 },
  ],
};

// Weighted so the community chart shows a visible mix, not a flat split
const CATEGORY_WEIGHTS: ActionCategory[] = [
  "TRANSPORT", "TRANSPORT", "TRANSPORT",
  "FOOD", "FOOD", "FOOD",
  "ENERGY", "ENERGY",
  "WASTE", "WASTE",
  "SHOPPING",
];

// NOTE: replace with curated links before the demo. Search URLs are used so
// nothing points to a page that might not exist.
const RESOURCES = [
  { title: "IPCC Sixth Assessment Synthesis Report", url: "https://www.ipcc.ch/report/ar6/syr/", description: "The scientific consensus on climate change, impacts and mitigation.", category: ResourceCategory.ARTICLES },
  { title: "Carbon Brief: Explainers", url: "https://www.carbonbrief.org/explainers/", description: "Clear, sourced explainers on climate science and policy.", category: ResourceCategory.ARTICLES },
  { title: "Project Drawdown Solutions", url: "https://drawdown.org/solutions", description: "Ranked list of climate solutions and their projected impact.", category: ResourceCategory.ARTICLES },
  { title: "Our World in Data: CO2 and Greenhouse Gas Emissions", url: "https://ourworldindata.org/co2-and-greenhouse-gas-emissions", description: "Data-driven overview of where emissions come from.", category: ResourceCategory.ARTICLES },
  { title: "Climate change explainer videos", url: "https://www.youtube.com/results?search_query=climate+change+explained", description: "Short explainers on how climate change works.", category: ResourceCategory.VIDEOS },
  { title: "Low-carbon living tips", url: "https://www.youtube.com/results?search_query=low+carbon+lifestyle+tips", description: "Practical everyday changes that reduce your footprint.", category: ResourceCategory.VIDEOS },
  { title: "Home composting how-to", url: "https://www.youtube.com/results?search_query=home+composting+beginners", description: "Getting started with composting at home.", category: ResourceCategory.VIDEOS },
  { title: "Drawdown (Paul Hawken)", url: "https://www.goodreads.com/search?q=drawdown+paul+hawken", description: "The most comprehensive plan proposed to reverse global warming.", category: ResourceCategory.BOOKS },
  { title: "How Bad Are Bananas? (Mike Berners-Lee)", url: "https://www.goodreads.com/search?q=how+bad+are+bananas", description: "The carbon footprint of everyday things.", category: ResourceCategory.BOOKS },
  { title: "Not the End of the World (Hannah Ritchie)", url: "https://www.goodreads.com/search?q=not+the+end+of+the+world+hannah+ritchie", description: "A data-led, hopeful look at environmental problems.", category: ResourceCategory.BOOKS },
  { title: "Climate podcasts", url: "https://open.spotify.com/search/climate%20podcast", description: "Conversations on climate solutions and action.", category: ResourceCategory.PODCASTS },
  { title: "Sustainable living podcasts", url: "https://open.spotify.com/search/sustainable%20living%20podcast", description: "Everyday habits for a lower-impact life.", category: ResourceCategory.PODCASTS },
];

async function main() {
  const passwordHash = await bcrypt.hash("Password123!", 10);

  const users = [];
  for (const u of USERS) {
    users.push(
      await prisma.user.upsert({
        where: { email: u.email },
        update: {},
        create: { ...u, password: passwordHash },
      })
    );
  }

  const resources = [];
  for (const r of RESOURCES) {
    resources.push(
      await prisma.resource.upsert({ where: { url: r.url }, update: {}, create: r })
    );
  }

  // Reset seed users' actions so re-running doesn't duplicate
  await prisma.action.deleteMany({ where: { userId: { in: users.map((u) => u.id) } } });

  const now = Date.now();
  const DAY = 24 * 60 * 60 * 1000;
  const actions = [];
  for (let i = 0; i < 90; i++) {
    const category = pick(CATEGORY_WEIGHTS);
    const t = pick(TEMPLATES[category]);
    const user = users[i % users.length];
    // Skew toward recent days so the trend line rises a little
    const daysAgo = Math.floor(Math.pow(rand(), 1.4) * 60);
    actions.push({
      userId: user.id,
      title: t.title,
      category,
      impactScore: between(t.min, t.max),
      date: new Date(now - daysAgo * DAY),
    });
  }
  await prisma.action.createMany({ data: actions });

  // A few bookmarks per user
  for (const user of users) {
    const picks = [...resources].sort(() => rand() - 0.5).slice(0, 3);
    for (const r of picks) {
      await prisma.bookmark.upsert({
        where: { userId_resourceId: { userId: user.id, resourceId: r.id } },
        update: {},
        create: { userId: user.id, resourceId: r.id },
      });
    }
  }

  console.log(`Seeded ${users.length} users, ${resources.length} resources, ${actions.length} actions.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
