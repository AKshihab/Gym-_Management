import { defineConfig } from "vitest/config";
import path from "node:path";

// Database tests: run against the local Supabase started with `npx supabase start`.
export default defineConfig({
  resolve: {
    alias: { "@": path.resolve(__dirname, "src") },
  },
  test: {
    environment: "node",
    include: ["tests/db/**/*.test.ts"],
    fileParallelism: false,
    globalSetup: ["tests/db/global-setup.ts"],
    testTimeout: 20_000,
  },
});
