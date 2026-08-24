"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useSession } from "next-auth/react";
import { useSfx } from "@/lib/audio/useSfx";
import { hasFeedback, type GameFeedback } from "@/domain/gamification/events";
import { levelForXp, type LevelInfo } from "@/domain/gamification/xp";

interface Toast {
  id: number;
  kind: "xp" | "achievement" | "goal";
  title: string;
  subtitle?: string;
  icon?: string;
}

interface LevelUp {
  level: number;
  title: string;
  unlocks?: string;
}

interface GameContextValue {
  /** Total XP for the HUD (null until hydrated / for signed-out users). */
  totalXp: number | null;
  level: LevelInfo | null;
  /** Feed a grading response's `feedback` here to celebrate it. */
  report: (feedback: GameFeedback | null | undefined) => void;
  /** Re-hydrate the HUD from the server. */
  refresh: () => void;
}

const GameContext = createContext<GameContextValue | null>(null);

export function GamificationProvider({ children }: { children: React.ReactNode }) {
  const { status } = useSession();
  const sfx = useSfx();
  const [totalXp, setTotalXp] = useState<number | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [levelUp, setLevelUp] = useState<LevelUp | null>(null);
  const idRef = useRef(0);

  const refresh = useCallback(() => {
    if (status !== "authenticated") return;
    fetch("/api/gamification/summary")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && typeof d.xp === "number") setTotalXp(d.xp);
      })
      .catch(() => {});
  }, [status]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const pushToast = useCallback((t: Omit<Toast, "id">) => {
    const id = ++idRef.current;
    setToasts((prev) => [...prev, { ...t, id }]);
    // Auto-dismiss; keep it fast so it never blocks the next interaction.
    const ttl = t.kind === "xp" ? 1100 : 3200;
    setTimeout(() => setToasts((prev) => prev.filter((x) => x.id !== id)), ttl);
  }, []);

  const report = useCallback(
    (feedback: GameFeedback | null | undefined) => {
      if (!feedback || !hasFeedback(feedback)) return;
      setTotalXp(feedback.totalXp);

      if (feedback.xpAwarded > 0) {
        pushToast({ kind: "xp", title: `+${feedback.xpAwarded} XP` });
      }
      for (const g of feedback.goalsCompleted) {
        pushToast({
          kind: "goal",
          title: "Daily goal complete!",
          subtitle: g.label,
          icon: g.icon,
        });
      }
      for (const a of feedback.achievements) {
        pushToast({
          kind: "achievement",
          title: a.name,
          subtitle: a.description,
          icon: a.icon,
        });
      }
      if (feedback.leveledUp) {
        setLevelUp({
          level: feedback.level,
          title: feedback.levelTitle,
          unlocks: feedback.unlocks,
        });
      }

      // One restrained reward sound, sequenced just after the runner's own
      // correct/incorrect blip. Highest-value event wins so we never stack sounds.
      const delay = 190;
      window.setTimeout(() => {
        if (feedback.leveledUp) sfx.levelUp();
        else if (feedback.achievements.length) sfx.achievement();
        else if (feedback.goalsCompleted.length) sfx.goal();
        else if (feedback.xpAwarded > 0) sfx.xp();
      }, delay);
    },
    [pushToast, sfx],
  );

  const level = totalXp !== null ? levelForXp(totalXp) : null;

  return (
    <GameContext.Provider value={{ totalXp, level, report, refresh }}>
      {children}

      {/* Reward toast stack (top-right, below the nav). */}
      <div className="game-toast-stack" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`game-toast game-toast-${t.kind}`}>
            {t.kind === "xp" ? (
              <span className="game-toast-xp">{t.title}</span>
            ) : (
              <>
                <span className="game-toast-icon">{t.icon}</span>
                <span className="game-toast-body">
                  <span className="game-toast-title">{t.title}</span>
                  {t.subtitle && (
                    <span className="game-toast-sub">{t.subtitle}</span>
                  )}
                </span>
              </>
            )}
          </div>
        ))}
      </div>

      {/* Level-up modal. */}
      {levelUp && (
        <div className="game-modal-backdrop" onClick={() => setLevelUp(null)}>
          <div className="game-modal" onClick={(e) => e.stopPropagation()}>
            <div className="game-modal-badge">{levelUp.level}</div>
            <p className="game-modal-kicker">Level up!</p>
            <h2 className="game-modal-title">
              Level {levelUp.level} · {levelUp.title}
            </h2>
            {levelUp.unlocks && (
              <p className="game-modal-unlocks">
                <span className="text-[var(--muted)]">Unlocked: </span>
                {levelUp.unlocks}
              </p>
            )}
            <button className="btn btn-primary mt-4" onClick={() => setLevelUp(null)}>
              Keep going →
            </button>
          </div>
        </div>
      )}
    </GameContext.Provider>
  );
}

export function useGameFeedback(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) {
    return { totalXp: null, level: null, report: () => {}, refresh: () => {} };
  }
  return ctx;
}
