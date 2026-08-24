# Architecture

Five layers, each replaceable, so content / AI / SRS can be swapped without a
rewrite (brief §37).

```
src/
  app/            Next.js routes (pages + /api). UI + HTTP only — no learning logic.
  components/     React components (UI only).
  domain/         Pure TypeScript. No I/O. Fully unit-tested. THE PEDAGOGY.
    srs/          FSRS wrapper (ts-fsrs)
    mastery/      multi-dimensional mastery model
    review/       unified review queue + overload protection
    exercises/    exercise generation + grading
    planner/      adaptive daily plan
    progress/     fluency stages + streak
    profile/      enum-like types, skill defaults
    audio/        AudioProvider interface + voice selection
    speaking/     transcript scoring
    content/      JSON helpers + content repository
  ai/             IAITutor interface + AnthropicTutor + MockTutor
  services/       DB-facing orchestration (Prisma). Bridges domain <-> routes.
  db/             Prisma client singleton
  content/seed/   Typed curriculum data (not hard-coded in UI)
  config/         nav config
prisma/           schema + migrations + seed loader
```

## Dependency direction

`app` → `services` → (`domain` + `db` + `ai`). `domain` depends on nothing in the
app (only `ts-fsrs`), which is why it's cheap to test and safe to trust.

- **Routes** parse/authorize (Auth.js + zod) and call a **service**.
- **Services** own Prisma access and compose **domain** functions. They are the
  only place that mixes I/O with logic.
- **Domain** is pure: given inputs, returns outputs. Every pedagogically
  important decision (scheduling, mastery, queue caps, plan weighting, grading)
  lives here and has tests.

## Key decisions

- **SQLite has no enums or scalar lists.** Enum-like fields are `String`
  validated by TS unions + zod; list/nested fields are JSON-encoded `String`
  columns parsed via `src/domain/content/json.ts`. The same schema runs on
  Postgres by swapping the datasource.
- **AI behind an interface.** `getTutor()` returns `AnthropicTutor` when
  `ANTHROPIC_API_KEY` is set, else `MockTutor`. Nothing else in the app knows
  which provider is live. See [AI.md](AI.md).
- **Audio behind an interface.** `AudioProvider` / `useSpeech` wrap the browser
  Web Speech API; a file/cloud audio provider can replace it without touching
  call sites.
- **Content is data, not code.** The curriculum lives in `src/content/seed/*`
  and is loaded by `prisma/seed.ts`; the UI renders whatever the DB holds.

## Testing strategy

- **Domain** (Vitest, pure): highest coverage — SRS, mastery, queue/overload,
  planner, exercise grading, fluency/streak, transcript scoring.
- **AI**: `MockTutor` for logic; `AnthropicTutor` tested against a mocked SDK
  create-fn for refusal / empty / malformed / missing-field / transport errors —
  never a live paid call.
- **Content**: pure seed-integrity tests (examples present, tone/char counts,
  listening answers ∈ choices, curriculum references resolve).
- **Flows**: verified by driving the running app (auth → lesson → practice →
  review; conversation → correction → review).
