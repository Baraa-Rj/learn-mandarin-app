import { fileURLToPath } from "node:url";

// A dedicated SQLite file for integration tests, isolated from prisma/dev.db so
// running the suite never touches real learner data. Provisioned in
// vitest.globalSetup.ts; every test scopes its rows to a freshly-created user.
export const TEST_DB_PATH = fileURLToPath(
  new URL("../../prisma/test.db", import.meta.url),
);
export const TEST_DATABASE_URL = `file:${TEST_DB_PATH}`;
