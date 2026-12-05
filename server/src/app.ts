import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./env";
import { errorHandler, notFound } from "./middleware/error";
import { actionRoutes } from "./routes/actions.routes";
import { authRoutes } from "./routes/auth.routes";
import { bookmarkRoutes, resourceRoutes } from "./routes/resources.routes";
import { statsRoutes } from "./routes/stats.routes";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  if (env.NODE_ENV === "production") app.set("trust proxy", 1); // correct client IPs behind a host's proxy
  app.use(helmet());
  app.use(cors({ origin: env.CLIENT_ORIGIN.split(",").map((s) => s.trim()) }));
  app.use(express.json({ limit: "10kb" }));

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/auth", authRoutes);
  app.use("/actions", actionRoutes);
  app.use("/resources", resourceRoutes);
  app.use("/bookmarks", bookmarkRoutes);
  app.use("/stats", statsRoutes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
