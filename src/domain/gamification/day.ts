// Local-day helpers. XP daily aggregation and goal resets use the SERVER's local
// calendar day consistently (dayKey for tagging XpEvents, startOfDay for range
// queries). Pure so the midnight/rollover behaviour is unit-testable.

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

/** "YYYY-MM-DD" for the given date's local calendar day. */
export function dayKey(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Midnight (local) at the start of the given date's day. */
export function startOfLocalDay(d: Date = new Date()): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
}
