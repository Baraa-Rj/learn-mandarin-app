import { execSync } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import { TEST_DB_PATH, TEST_DATABASE_URL } from "./src/test/dbPath";

// Provision a fresh SQLite schema for integration tests once, before any test
// runs. Uses `prisma db push` so the DB always matches the current schema (no
// migration ordering to worry about). Torn down afterwards.
function removeDbFiles() {
  for (const suffix of ["", "-journal", "-wal", "-shm"]) {
    const p = `${TEST_DB_PATH}${suffix}`;
    if (existsSync(p)) rmSync(p);
  }
}

export default function setup() {
  // Delete any stale test DB first, so a plain `db push` (no destructive
  // --force-reset) creates a fresh schema from scratch.
  removeDbFiles();
  execSync("pnpm exec prisma db push --skip-generate", {
    env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
    stdio: "ignore",
  });
  return () => {
    removeDbFiles();
  };
}
