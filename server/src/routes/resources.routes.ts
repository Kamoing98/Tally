import { Router } from "express";
import { asyncHandler, userId } from "../lib/async";
import { requireAuth } from "../middleware/auth";
import { bookmarkBody, resourceListQuery } from "../schemas";
import * as bookmarks from "../services/bookmarks.service";
import * as resources from "../services/resources.service";

export const resourceRoutes = Router();
resourceRoutes.use(requireAuth);
resourceRoutes.get("/", asyncHandler(async (req, res) => {
  res.json(await resources.list(userId(res), resourceListQuery.parse(req.query)));
}));

export const bookmarkRoutes = Router();
bookmarkRoutes.use(requireAuth);

bookmarkRoutes.get("/", asyncHandler(async (_req, res) => {
  res.json(await bookmarks.list(userId(res)));
}));

bookmarkRoutes.post("/", asyncHandler(async (req, res) => {
  const { resourceId } = bookmarkBody.parse(req.body);
  await bookmarks.add(userId(res), resourceId);
  res.status(204).end();
}));

bookmarkRoutes.delete("/:resourceId", asyncHandler(async (req, res) => {
  await bookmarks.remove(userId(res), req.params.resourceId);
  res.status(204).end();
}));
