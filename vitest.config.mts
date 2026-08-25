import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

// Dedicated SQLite file for integration tests (mirrors src/test/dbPath.ts, which
// globalSetup + tests import). Inlined here so the config loader doesn't pull in
// a TS module.
const TEST_DATABASE_URL = `file:${fileURLToPath(
  new URL("./prisma/test.db", import.meta.url),
)}`;

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
    // Integration tests use a dedicated SQLite DB (provisioned in globalSetup),
    // so the Prisma singleton must read the test URL, never prisma/dev.db.
    // Test DB, and force the deterministic MockTutor (no live API calls).
    env: { DATABASE_URL: TEST_DATABASE_URL, ANTHROPIC_API_KEY: "" },
    globalSetup: ["./vitest.globalSetup.ts"],
    // Unit/integration tests only. Playwright E2E lives under e2e/ and runs separately.
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
  },
});
