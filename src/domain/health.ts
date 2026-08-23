/**
 * Trivial pure function used to prove the Vitest toolchain runs in M1.
 * Real domain logic (SRS, mastery, planner) arrives in later milestones.
 */
export function serviceStatus(): { status: "ok"; service: string } {
  return { status: "ok", service: "learn-mandarin-app" };
}
