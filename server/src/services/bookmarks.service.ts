import { HttpError } from "../lib/errors";
import { prisma } from "../prisma";

export async function list(userId: string) {
  const rows = await prisma.bookmark.findMany({
    where: { userId },
    include: { resource: true },
    orderBy: { createdAt: "desc" },
  });
  return rows.map((b) => ({ ...b.resource, bookmarked: true }));
}

// Idempotent: saving twice never creates a duplicate or an error
export async function add(userId: string, resourceId: string) {
  const resource = await prisma.resource.findUnique({ where: { id: resourceId }, select: { id: true } });
  if (!resource) throw new HttpError(404, "Resource not found.");
  await prisma.bookmark.upsert({
    where: { userId_resourceId: { userId, resourceId } },
    update: {},
    create: { userId, resourceId },
  });
}

export async function remove(userId: string, resourceId: string) {
  await prisma.bookmark.deleteMany({ where: { userId, resourceId } });
}
