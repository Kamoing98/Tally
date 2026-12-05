import { prisma } from "../prisma";
import { buildSummary, windowStart, type Scope } from "../lib/stats";

export async function getSummary(userId: string, scope: Scope, weeks: number) {
  const actions = await prisma.action.findMany({
    where: {
      date: { gte: windowStart(weeks) },
      ...(scope === "me" ? { userId } : {}),
    },
    select: { userId: true, title: true, category: true, impactScore: true, date: true },
  });
  return buildSummary(actions, scope, weeks);
}
