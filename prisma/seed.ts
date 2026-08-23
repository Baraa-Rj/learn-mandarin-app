/**
 * Database seed entry point.
 *
 * The real Mandarin curriculum (pinyin, tones, vocabulary, characters, grammar,
 * sentences, listening, conversation scenarios) is loaded here starting in
 * Milestone 3. For now this is an intentional no-op so `prisma migrate dev`
 * and `pnpm db:seed` succeed cleanly.
 */
async function main() {
  console.log("[seed] No seed content yet (added in Milestone 3).");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
