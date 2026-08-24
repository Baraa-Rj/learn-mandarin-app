# 学 Mandarin — Fluency Training System

A long-term Mandarin learning system (not a flashcard app) that builds listening,
speaking, pronunciation, pinyin, characters, vocabulary, grammar, reading,
writing, and real conversation — with FSRS spaced repetition and an AI tutor that
adapts to you. It aims at **usable Mandarin** for everyday and business/trade use,
not just passing HSK tests.

> **Status:** Phase 1 MVP. The full product vision (§1–§69 of the brief) is a
> multi-year build; what's implemented is a genuinely working end-to-end learning
> loop with a coherent seed curriculum. See **Known limitations** below and
> `.claude/plans/build-a-complete-nested-tome.md` for the roadmap.

## Stack

- **Next.js 16** (App Router) + **TypeScript** + **React 19** + **Tailwind 4**
- **Prisma 6 + SQLite** (dev; the same schema targets Postgres in prod)
- **ts-fsrs** (FSRS-5 spaced repetition)
- **Auth.js v5** (credentials, JWT sessions)
- **Anthropic API** (`claude-opus-4-8`) for the AI tutor, behind an `IAITutor`
  interface with a deterministic `MockTutor` fallback
- **Web Speech API** for TTS + speech recognition (browser-native, honest fallback)
- **Vitest** (unit/integration), pure-domain-first testing

## Setup

```bash
pnpm install
cp .env.example .env        # then fill in values (see below)
pnpm db:migrate             # create the SQLite schema
pnpm db:seed                # load the Stage 0–2 Mandarin curriculum
pnpm dev                    # http://localhost:3000
```

### Environment (`.env`)

| Var | Purpose |
|---|---|
| `DATABASE_URL` | `file:./dev.db` for local SQLite |
| `AUTH_SECRET` | Auth.js session secret (`openssl rand -base64 32`) |
| `ANTHROPIC_API_KEY` | Optional. If set, the live AI tutor is used; if not, the app falls back to the deterministic `MockTutor` and says so in the UI. |

`.env` is gitignored — never commit it.

## Commands

| Command | What it does |
|---|---|
| `pnpm dev` | Run the app |
| `pnpm test` | Vitest unit/integration suite |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm lint` | ESLint |
| `pnpm db:migrate` | Apply Prisma migrations |
| `pnpm db:seed` | (Re)load the seed curriculum (idempotent) |
| `pnpm db:reset` | Drop + recreate + reseed the dev DB |
| `pnpm db:studio` | Prisma Studio |

## What works today

Home ("Today's Mandarin" adaptive plan) · Learn (course tree, lessons, study) ·
Practice (MCQ / fill-blank / word-order / translate) · Review (FSRS queue with
overload protection) · Listen (audio-first comprehension) · Speak (record + optional
ASR) · Conversation (AI role-play + post-hoc correction, incl. a business supplier
scenario) · Progress (multi-skill + fluency-by-ability) · Dictionary/search · Data
export · Settings (pinyin mode, session length, goal).

The pieces connect: a wrong answer in practice or a correction in conversation is
logged as a **Mistake** and pushed into your **Review** deck (the
Learn→Use→Fail→Correct→Review→Master loop).

## Known limitations (honest)

- Speech "scoring" is ASR-transcript comparison, **not** real tone/phonetic
  analysis — clearly labeled as such.
- Graded reading library, handwriting scoring, shadowing, placement/fluency
  assessments, full Business track depth, advanced adaptive curriculum, and
  offline/PWA sync are **architected-for but not built** in Phase 1.
- Traditional characters, pre-generated native audio: later phases.

## Docs

- [ARCHITECTURE.md](ARCHITECTURE.md) — layers and boundaries
- [LEARNING_SYSTEM.md](LEARNING_SYSTEM.md) — SRS, mastery, planner, the loop
- [DATABASE.md](DATABASE.md) — data model
- [AI.md](AI.md) — the tutor abstraction and providers
