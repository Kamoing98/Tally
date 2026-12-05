import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";

// In dev, /api/* is proxied to the backend (default http://localhost:4000)
// with the "/api" prefix stripped. In production set VITE_API_URL instead.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "");
  return {
    // Demo build inlines everything into one HTML file (see README)
    plugins: mode === "demo" ? [react(), viteSingleFile()] : [react()],
    server: {
      port: 5173,
      proxy: {
        "/api": {
          target: env.VITE_API_PROXY || "http://localhost:4000",
          changeOrigin: true,
          rewrite: (p: string) => p.replace(/^\/api/, ""),
        },
      },
    },
  };
});
