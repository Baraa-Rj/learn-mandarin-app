# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A long-term Mandarin **learning system** (Phase 1 MVP) — see [README.md](README.md).
Not a flashcard app: the pieces connect into a Learn→Practice→Fail→Correct→Review→Master
loop. Read [ARCHITECTURE.md](ARCHITECTURE.md) and [LEARNING_SYSTEM.md](LEARNING_SYSTEM.md)
before non-trivial changes.

## Commands

- `pnpm dev` · `pnpm test` · `pnpm typecheck` · `pnpm lint`
- DB: `pnpm db:migrate` · `pnpm db:seed` (idempotent) · `pnpm db:reset` · `pnpm db:studio`
- Run a single test: `pnpm exec vitest run src/domain/srs`

## Architecture rules (do not violate)

- **Pedagogy lives in `src/domain/` and is pure** (no I/O, no Prisma). Every
  scheduling/mastery/grading/planning decision goes here with a Vitest test. Do
  not put learning logic in routes or components.
- **`services/` is the only layer that touches Prisma.** Routes call services;
  services compose domain functions.
- **SRS = ts-fsrs only.** Never hand-roll interval logic; go through
  `src/domain/srs/scheduler.ts`.
- **AI only through `IAITutor`** (`src/ai`). Don't import `@anthropic-ai/sdk`
  anywhere except `src/ai/anthropic.ts`. When touching AI code, consult the
  `claude-api` skill for current model IDs/params — the model is `claude-opus-4-8`.
- **Content is data.** Add curriculum in `src/content/seed/*` (typed) and load via
  `prisma/seed.ts`; never hard-code lessons in components.

## SQLite constraints

No enums, no scalar-list columns. Enum-like fields are `String` (validate with TS
unions + zod); lists/nested data are JSON-encoded `String` columns parsed via
`src/domain/content/json.ts`. Keep the schema Postgres-portable.

## Conventions

- Server-authoritative grading: never trust client-submitted correctness; the
  server rebuilds/looks up the answer.
- Wrong answers / corrections must record a `Mistake` and ensure the item is in
  the review deck (the §57 loop) — see `services/practice.ts`,
  `services/listening.ts`, `services/conversation.ts`.
- Nav (`src/config/nav.ts`) only links to built features — no dead links.
- Be honest in UI copy about limitations (esp. speech "scoring" is ASR
  comparison, not phonetic analysis).

## Secrets

`.env` is gitignored and holds a real `ANTHROPIC_API_KEY`. Never commit it; never
print it. Without a key the app falls back to `MockTutor`.
