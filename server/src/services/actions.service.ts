import { HttpError } from "../lib/errors";
import type { ActionCategory } from "../lib/categories";
import { prisma } from "../prisma";
import type { ActionInput } from "../schemas";

const select = {
  id: true,
  title: true,
  category: true,
  impactScore: true,
  date: true,
  createdAt: true,
} as const;

export async function list(
  userId: string,
  q: { page: number; pageSize: number; category?: ActionCategory }
) {
  const where = { userId, ...(q.category ? { category: q.category } : {}) };
  const [items, total] = await prisma.$transaction([
    prisma.action.findMany({
      where,
      select,
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      skip: (q.page - 1) * q.pageSize,
      take: q.pageSize,
    }),
    prisma.action.count({ where }),
  ]);
  return { items, total, page: q.page, pageSize: q.pageSize };
}

export function create(userId: string, input: ActionInput) {
  return prisma.action.create({ data: { ...input, userId }, select });
}

// updateMany/deleteMany with userId in the filter makes the ownership check atomic.
// Another user's action id returns 404, same as one that doesn't exist.
export async function update(userId: string, id: string, input: ActionInput) {
  const res = await prisma.action.updateMany({ where: { id, userId }, data: input });
  if (res.count === 0) throw new HttpError(404, "Action not found.");
  return prisma.action.findUniqueOrThrow({ where: { id }, select });
}

export async function remove(userId: string, id: string) {
  const res = await prisma.action.deleteMany({ where: { id, userId } });
  if (res.count === 0) throw new HttpError(404, "Action not found.");
}
