// Adaptive daily planner (§29, §30, §31, §63, §64). Pure + deterministic.
// Turns available time + weaknesses + review backlog into a concrete plan whose
// proportions shift toward weak skills, with review load protected from
// overload.

export interface SkillScore {
  key: string;
  score: number; // 0..100 (higher = stronger)
}

export interface PlanInput {
  minutes: number; // 10 | 20 | 30 | 60 | 90
  skills: SkillScore[];
  reviewsDue: number;
  goal: string; // learning goal (§54)
}

export interface PlanBlock {
  key: string;
  label: string;
  href: string;
  minutes: number;
  reason: string;
}

export interface DailyPlan {
  blocks: PlanBlock[];
  totalMinutes: number;
}

interface Activity {
  key: string;
  label: string;
  href: string;
  skill: string; // which skill score drives its weighting
  base: number; // base weight
}

// Only activities whose feature is actually built (no dead links, §58).
const ACTIVITIES: Activity[] = [
  { key: "vocabulary", label: "Vocabulary", href: "/learn", skill: "vocabulary", base: 2 },
  { key: "listening", label: "Listening", href: "/listen", skill: "listening", base: 2 },
  { key: "grammar", label: "Grammar", href: "/learn", skill: "grammar", base: 1.5 },
  { key: "speaking", label: "Speaking", href: "/speak", skill: "speaking", base: 1.5 },
  { key: "conversation", label: "Conversation", href: "/conversation", skill: "speaking", base: 1.5 },
];

// Goals that emphasize spoken/business interaction (§55).
const SPEAKING_GOALS = new Set(["supplier_trade", "business", "travel"]);

function scoreFor(skills: SkillScore[], key: string): number {
  return skills.find((s) => s.key === key)?.score ?? 0;
}

/**
 * How many minutes to spend on review, given the backlog. Grows with the
 * backlog but is capped so a big pile never eats the whole session (§64).
 */
export function reviewMinutes(totalMinutes: number, reviewsDue: number): number {
  if (reviewsDue <= 0) return 0;
  // ~0.25 min per card, floored at a small block, capped at 40% of the session.
  const estimate = Math.ceil(reviewsDue * 0.25);
  const cap = Math.max(5, Math.round(totalMinutes * 0.4));
  return Math.min(cap, Math.max(5, estimate));
}

export function buildDailyPlan(input: PlanInput): DailyPlan {
  const { minutes, skills, reviewsDue, goal } = input;
  const blocks: PlanBlock[] = [];

  // 1. Review first (protected allocation).
  const rMin = Math.min(minutes, reviewMinutes(minutes, reviewsDue));
  if (rMin > 0) {
    blocks.push({
      key: "review",
      label: "Review",
      href: "/review",
      minutes: rMin,
      reason:
        reviewsDue > 40
          ? `${reviewsDue} cards due — clearing the most urgent first`
          : `${reviewsDue} card(s) due for spaced review`,
    });
  }

  // 2. Distribute the rest across activities, weighted by weakness + goal.
  const remaining = minutes - rMin;
  if (remaining < 3) {
    return { blocks, totalMinutes: blocks.reduce((a, b) => a + b.minutes, 0) };
  }

  const weighted = ACTIVITIES.map((a) => {
    const score = scoreFor(skills, a.skill);
    // Weakness boost: a 0-score skill gets +1.0, a 100 gets +0.
    let weight = a.base * (1 + (100 - score) / 100);
    if (SPEAKING_GOALS.has(goal) && (a.key === "conversation" || a.key === "speaking")) {
      weight *= 1.4; // emphasize the goal's core skills
    }
    return { activity: a, weight, score };
  });

  const totalWeight = weighted.reduce((sum, w) => sum + w.weight, 0);
  // Weakest skill (for reason text).
  const weakest = [...weighted].sort((a, b) => a.score - b.score)[0];

  for (const w of weighted) {
    const mins = Math.round((w.weight / totalWeight) * remaining);
    if (mins < 3) continue; // skip slivers in short sessions
    const isWeakest = w.activity.key === weakest.activity.key;
    blocks.push({
      key: w.activity.key,
      label: w.activity.label,
      href: w.activity.href,
      minutes: mins,
      reason: isWeakest
        ? `${w.activity.label} is your weakest area — extra focus today`
        : SPEAKING_GOALS.has(goal) && (w.activity.key === "conversation" || w.activity.key === "speaking")
          ? `Prioritized for your goal`
          : `Balanced practice`,
    });
  }

  // 3. Reconcile rounding drift onto the largest non-review block.
  const allotted = blocks.reduce((a, b) => a + b.minutes, 0);
  const drift = minutes - allotted;
  if (drift !== 0) {
    const target = blocks
      .filter((b) => b.key !== "review")
      .sort((a, b) => b.minutes - a.minutes)[0];
    if (target) target.minutes = Math.max(3, target.minutes + drift);
  }

  return {
    blocks,
    totalMinutes: blocks.reduce((a, b) => a + b.minutes, 0),
  };
}
