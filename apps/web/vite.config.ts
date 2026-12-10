import path from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

/** Dev resolves workspace packages to src — avoids stale dist after edits. */
const workspaceSrc = {
  "@back-life/agents": path.join(repoRoot, "packages/agents/src/index.ts"),
  "@back-life/fmg-import": path.join(repoRoot, "packages/fmg-import/src/index.ts"),
  "@back-life/shared": path.join(repoRoot, "packages/shared/src/index.ts"),
  "@back-life/sim-core": path.join(repoRoot, "packages/sim-core/src/index.ts"),
} as const;

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: workspaceSrc,
  },
  server: {
    fs: {
      allow: ["../.."],
    },
  },
  publicDir: "public",
});
