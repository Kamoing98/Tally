import type { ResourceCategory } from "../lib/categories";
import { prisma } from "../prisma";

export async function list(userId: string, q: { category?: ResourceCategory; q?: string }) {
  const rows = await prisma.resource.findMany({
    where: {
      ...(q.category ? { category: q.category } : {}),
      ...(q.q
        ? {
            OR: [
              { title: { contains: q.q, mode: "insensitive" as const } },
              { description: { contains: q.q, mode: "insensitive" as const } },
            ],
          }
        : {}),
    },
    include: { bookmarks: { where: { userId }, select: { id: true } } },
    orderBy: [{ category: "asc" }, { title: "asc" }],
  });
  return rows.map(({ bookmarks, ...r }) => ({ ...r, bookmarked: bookmarks.length > 0 }));
}
