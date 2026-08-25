/**
 * Standalone content validator (Phase 3 readiness). Runs the pure seed checks in
 * src/content/validate.ts without booting the database, so authoring hundreds of
 * words gives fast feedback:  `pnpm content:check`.
 *
 * Exits non-zero on any error, so it can gate CI or a pre-commit hook. Warnings
 * (tracked debt) are printed but do not fail.
 */
import { checkContent } from "../src/content/validate";

const { errors, warnings } = checkContent();

for (const w of warnings) console.warn(`⚠︎  ${w}`);

if (errors.length === 0) {
  console.log(`✓ Content OK — no errors${warnings.length ? ` (${warnings.length} warning(s))` : ""}.`);
  process.exit(0);
}

console.error(`\n✗ ${errors.length} content error(s):`);
for (const e of errors) console.error(`  - ${e}`);
process.exit(1);
