# Learning System

The pedagogy lives in `src/domain/`. This documents the methodology and where
each piece is.

## Spaced repetition — FSRS (§2)

`src/domain/srs/scheduler.ts` wraps **ts-fsrs** (FSRS-5), `request_retention 0.9`,
fuzz off for determinism. We store the full card state (stability, difficulty,
elapsed/scheduled days, reps, lapses, state, last review) on `ReviewCard`. There is
**no hand-rolled "correct → tomorrow" logic** — all scheduling goes through
`review()`.

Observed progression for repeated "good" answers: intervals expand
0 → 2 → 11 → 46 days as stability grows.

## Multi-dimensional mastery (§35)

`src/domain/mastery/mastery.ts`. A word is a set of cards across **dimensions**
(recognition, recall, listening, production, usage). An item reaches `mastered`
only with **breadth** (≥3 dimensions known) *and* **depth** (≥2 strong). One
correct answer is never mastery.

## Unified review queue + overload protection (§32, §64)

`src/domain/review/queue.ts`. Due cards are prioritized (lapsed first, then lowest
retrievability), capped per session, and **new-item introduction is throttled as
the backlog grows** — so a learner returning after a break never sees "600 due".

## Exercise engine (§14)

`src/domain/exercises/`. Deterministic (seeded PRNG) generation of MCQ,
fill-blank, word-order, and translation from lesson content; a pure grader with
answer normalization. Grading is authoritative server-side (answers withheld from
the client).

## Adaptive daily plan (§29, §31, §63)

`src/domain/planner/planner.ts`. Given the learner's session length (10/20/30/60/90
min), skill scores, review backlog, and goal, it produces a plan whose proportions
shift toward weak skills, protects review load, and (for trade/business goals)
emphasizes speaking + conversation. It only links to built features — no dead
blocks.

## Fluency by ability, not a number (§53)

`src/domain/progress/fluency.ts`. The overall 0–100 is always presented as a
capability stage ("Can maintain everyday conversations"), never as a bare score.

## The loop (§57)

Everything connects:

```
Learn → Practice/Speak/Converse → get it wrong / get corrected
      → Mistake logged (severity escalates on repeats, §33)
      → item ensured in the SRS deck
      → Review schedules it
      → repeated success → mastery across dimensions
```

`services/practice.ts`, `services/listening.ts`, and `services/conversation.ts`
all funnel failures into `services/mistakes.ts` + the review deck. The weakness
dashboard (§34) and planner read skill scores updated by `services/skills.ts`.

## Principles honored

Active recall, spaced repetition (established FSRS, not invented), comprehensible
input (leveled content), production (speaking/conversation/translation), pinyin as
fading scaffolding (§7), interleaving in the daily plan. No fabricated fluency
score; no permanently-attached pinyin.
