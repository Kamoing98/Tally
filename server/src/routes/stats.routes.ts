import { Router } from "express";
import { asyncHandler, userId } from "../lib/async";
import { requireAuth } from "../middleware/auth";
import { statsQuery } from "../schemas";
import { getSummary } from "../services/stats.service";

export const statsRoutes = Router();
statsRoutes.use(requireAuth);

statsRoutes.get("/summary", asyncHandler(async (req, res) => {
  const { scope, weeks } = statsQuery.parse(req.query);
  res.json(await getSummary(userId(res), scope, weeks));
}));
