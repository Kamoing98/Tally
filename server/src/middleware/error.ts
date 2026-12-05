import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError } from "zod";
import { HttpError } from "../lib/errors";

export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ message: "Not found." });
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({ message: err.message, fields: err.fields });
    return;
  }
  if (err instanceof ZodError) {
    const fields: Record<string, string> = {};
    for (const issue of err.issues) {
      const key = issue.path[0];
      if (typeof key === "string" && !fields[key]) fields[key] = issue.message;
    }
    res.status(400).json({ message: "Check the highlighted fields and try again.", fields });
    return;
  }
  if (err instanceof SyntaxError && "body" in err) {
    res.status(400).json({ message: "The request body isn't valid JSON." });
    return;
  }
  console.error(err);
  res.status(500).json({ message: "Something went wrong on our side. Try again." });
};
