# Database

Prisma + SQLite (dev). Schema: `prisma/schema.prisma`. **SQLite has no enums or
scalar lists** — enum-like fields are `String` (validated at the app layer);
list/nested fields are JSON-encoded `String` columns (parsed via
`src/domain/content/json.ts`). The same schema runs on Postgres by changing the
datasource provider.

## Auth + user

- **User** — email, `passwordHash` (bcrypt), relations. Auth.js adapter tables
  (`Account`, `Session`, `VerificationToken`) are present for future OAuth.
- **Profile** — one per user: onboarding (`startedFromZero`, `learningGoal`,
  `dailyMinutes`, `pinyinMode`), per-skill levels, counters (vocabularySize,
  charactersKnown, conversationMins, listeningMins, studyStreak, lastStudiedOn).
- **Skill** — per-user rolling score per skill key (macro: listening, speaking,
  reading, writing, pronunciation, grammar, vocabulary; plus micro skills).

## Content (shared, seeded)

`Course → Level → Lesson → LessonItem` (ordered, typed nullable FKs to the item
it references). Items: **Vocabulary** (pinyin, tonePattern, definition, POS,
frequency, HSK, tags/collocations/synonyms/antonyms/characterList as JSON),
**Character** (radical, components, strokeCount, commonWords), **GrammarPoint**
(markdown explanation, structure, example Sentences), **Sentence**, **Dialogue** +
**DialogueLine**, **Reading**, **ListeningExercise** (level 1–6, type, choices,
answer), **ConversationScenario** (track, systemBrief for the AI, goals, starter).

Seed content (`pnpm db:seed`, idempotent): ~45 characters, ~65 vocab with example
sentences, 10 grammar points, 12 listening items (incl. tone minimal pairs), a
pinyin foundation explainer, and 3 scenarios including a business supplier
negotiation — assembled into 9 lessons across Stage 0 (Foundations), Stage 1
(Everyday), and Stage 2 (Work & Trade).

## Learning state (per user)

- **ReviewCard** — one per (item, dimension). Holds FSRS state
  (due/stability/difficulty/elapsed/scheduled/reps/lapses/learningSteps/state/
  lastReview). Unique on `(userId, itemType, itemId, dimension)`.
- **ReviewHistory** — one row per graded review (rating, pre-state, resulting
  stability, timestamps).
- **Mistake** — persistent log (type, pattern, frequency, severity, source,
  example wrong/right, resolved). Unique on `(userId, type, pattern)`; repeats
  bump frequency + severity.
- **StudySession** — session records for streaks/analytics.

## Migrations

`prisma/migrations/` — `init`, `auth_profile`, `content_model`, `learning_state`.
Use `pnpm db:migrate` to apply, `pnpm db:reset` to rebuild the dev DB.
