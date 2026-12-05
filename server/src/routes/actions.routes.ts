import { Router } from "express";
import { asyncHandler, userId } from "../lib/async";
import { requireAuth } from "../middleware/auth";
import { actionInputSchema, actionListQuery } from "../schemas";
import * as actions from "../services/actions.service";

export const actionRoutes = Router();
actionRoutes.use(requireAuth);

actionRoutes.get("/", asyncHandler(async (req, res) => {
  const q = actionListQuery.parse(req.query);
  res.json(await actions.list(userId(res), q));
}));

actionRoutes.post("/", asyncHandler(async (req, res) => {
  const input = actionInputSchema.parse(req.body);
  res.status(201).json(await actions.create(userId(res), input));
}));

actionRoutes.put("/:id", asyncHandler(async (req, res) => {
  const input = actionInputSchema.parse(req.body);
  res.json(await actions.update(userId(res), req.params.id, input));
}));

actionRoutes.delete("/:id", asyncHandler(async (req, res) => {
  await actions.remove(userId(res), req.params.id);
  res.status(204).end();
}));
