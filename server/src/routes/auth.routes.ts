import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { env } from "../env";
import { asyncHandler, userId } from "../lib/async";
import { requireAuth } from "../middleware/auth";
import { loginSchema, registerSchema } from "../schemas";
import * as auth from "../services/auth.service";

export const authRoutes = Router();

// Slows down password guessing and signup spam (off in tests)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.NODE_ENV === "test",
  message: { message: "Too many attempts. Wait a few minutes and try again." },
});

authRoutes.post("/register", limiter, asyncHandler(async (req, res) => {
  const input = registerSchema.parse(req.body);
  res.status(201).json(await auth.register(input));
}));

authRoutes.post("/login", limiter, asyncHandler(async (req, res) => {
  const input = loginSchema.parse(req.body);
  res.json(await auth.login(input));
}));

authRoutes.get("/me", requireAuth, asyncHandler(async (_req, res) => {
  res.json(await auth.me(userId(res)));
}));
