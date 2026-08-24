import {
  createEmptyCard,
  fsrs,
  generatorParameters,
  Rating,
  State,
  type Card,
  type Grade,
} from "ts-fsrs";

export { Rating, State };

// Our normalized card state (camelCase, matches the ReviewCard DB row). Kept
// separate from ts-fsrs's snake_case Card so storage never leaks the library.
export interface SrsCardState {
  due: Date;
  stability: number;
  difficulty: number;
  elapsedDays: number;
  scheduledDays: number;
  reps: number;
  lapses: number;
  learningSteps: number;
  state: number; // State enum value
  lastReview: Date | null;
}

export type ReviewRating = "again" | "hard" | "good" | "easy";

const RATING_MAP: Record<ReviewRating, Grade> = {
  again: Rating.Again,
  hard: Rating.Hard,
  good: Rating.Good,
  easy: Rating.Easy,
};

// Target retention 0.9 (§2). request_retention drives interval length.
const params = generatorParameters({ enable_fuzz: false, request_retention: 0.9 });
const scheduler = fsrs(params);

function toFsrsCard(s: SrsCardState): Card {
  return {
    due: s.due,
    stability: s.stability,
    difficulty: s.difficulty,
    elapsed_days: s.elapsedDays,
    scheduled_days: s.scheduledDays,
    reps: s.reps,
    lapses: s.lapses,
    learning_steps: s.learningSteps,
    state: s.state as State,
    last_review: s.lastReview ?? undefined,
  };
}

function fromFsrsCard(c: Card): SrsCardState {
  return {
    due: c.due,
    stability: c.stability,
    difficulty: c.difficulty,
    elapsedDays: c.elapsed_days,
    scheduledDays: c.scheduled_days,
    reps: c.reps,
    lapses: c.lapses,
    learningSteps: c.learning_steps,
    state: c.state,
    lastReview: c.last_review ?? null,
  };
}

/** A brand-new card, due immediately. */
export function newCardState(now: Date = new Date()): SrsCardState {
  return fromFsrsCard(createEmptyCard(now));
}

export interface ScheduleResult {
  next: SrsCardState;
  rating: ReviewRating;
  /** Whole-day interval until the next review. */
  intervalDays: number;
}

/**
 * Apply a graded review and return the next scheduling state. This is the ONLY
 * place scheduling happens — no hand-rolled "correct → tomorrow" logic (§2,§68).
 */
export function review(
  state: SrsCardState,
  rating: ReviewRating,
  now: Date = new Date(),
): ScheduleResult {
  const { card } = scheduler.next(toFsrsCard(state), now, RATING_MAP[rating]);
  const next = fromFsrsCard(card);
  const intervalDays = Math.max(
    0,
    Math.round((next.due.getTime() - now.getTime()) / 86_400_000),
  );
  return { next, rating, intervalDays };
}

/** Preview the interval (in days) for each rating without committing. */
export function previewIntervals(
  state: SrsCardState,
  now: Date = new Date(),
): Record<ReviewRating, number> {
  const out = {} as Record<ReviewRating, number>;
  for (const r of ["again", "hard", "good", "easy"] as ReviewRating[]) {
    out[r] = review(state, r, now).intervalDays;
  }
  return out;
}

export function isDue(state: SrsCardState, now: Date = new Date()): boolean {
  return state.due.getTime() <= now.getTime();
}

/**
 * Retrievability: estimated probability of recall right now (§2). Uses the
 * library's forgetting curve; 1 for brand-new/unseen states.
 */
export function retrievability(
  state: SrsCardState,
  now: Date = new Date(),
): number {
  if (state.state === State.New || state.stability <= 0) return 1;
  return scheduler.get_retrievability(toFsrsCard(state), now, false) as number;
}
