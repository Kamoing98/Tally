import type { RequestHandler } from "express";
import { HttpError } from "../lib/errors";
import { verifyToken } from "../services/auth.service";

export const requireAuth: RequestHandler = (req, res, next) => {
  const header = req.headers.authorization ?? "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) {
    next(new HttpError(401, "Log in to continue."));
    return;
  }
  const id = verifyToken(token);
  if (!id) {
    next(new HttpError(401, "Your session has expired. Log in again."));
    return;
  }
  res.locals.userId = id;
  next();
};
