"use client";

import Link from "next/link";
import { useGameFeedback } from "./GamificationProvider";

/**
 * Compact level/XP HUD for the nav. Reads live state from the gamification
 * context so it updates the moment XP is awarded, without a page reload.
 */
export function XpBadge() {
  const { level } = useGameFeedback();
  if (!level) return null;
  const pct = Math.round(level.progress * 100);

  return (
    <Link
      href="/progress"
      className="xp-badge text-[var(--muted)] hover:text-[var(--foreground)]"
      title={`Level ${level.level} · ${level.title} — ${level.xpIntoLevel}/${level.xpForLevel} XP to next`}
    >
      <span
        className="xp-badge-ring"
        style={{ "--p": pct } as React.CSSProperties}
        aria-hidden
      >
        <span>{level.level}</span>
      </span>
      <span>{level.totalXp} XP</span>
    </Link>
  );
}
