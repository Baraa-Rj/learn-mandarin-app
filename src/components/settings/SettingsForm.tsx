"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  DAILY_MINUTES,
  LEARNING_GOALS,
  PINYIN_MODES,
} from "@/domain/profile/types";

const GOAL_LABELS: Record<string, string> = {
  general: "General everyday Mandarin",
  supplier_trade: "Buying from Chinese suppliers / trade",
  business: "Professional & business Mandarin",
  travel: "Travel in China",
  media: "Understand Chinese media",
};

const PINYIN_LABELS: Record<string, string> = {
  always: "Always show pinyin",
  on_request: "Show pinyin on request (recommended)",
  never: "Never show pinyin",
};

export function SettingsForm({
  initial,
}: {
  initial: {
    pinyinMode: (typeof PINYIN_MODES)[number];
    dailyMinutes: number;
    learningGoal: string;
  };
}) {
  const router = useRouter();
  const [pinyinMode, setPinyinMode] = useState(initial.pinyinMode);
  const [dailyMinutes, setDailyMinutes] = useState(initial.dailyMinutes);
  const [learningGoal, setLearningGoal] = useState(initial.learningGoal);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    setSaved(false);
    const res = await fetch("/api/profile/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pinyinMode, dailyMinutes, learningGoal }),
    });
    setSaving(false);
    if (res.ok) {
      setSaved(true);
      router.refresh();
    }
  }

  return (
    <div className="card space-y-5">
      <div>
        <label className="label">Pinyin display (§7)</label>
        <div className="grid gap-2">
          {PINYIN_MODES.map((m) => (
            <label key={m} className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                name="pinyin"
                checked={pinyinMode === m}
                onChange={() => setPinyinMode(m)}
              />
              {PINYIN_LABELS[m]}
            </label>
          ))}
        </div>
      </div>

      <div>
        <label className="label">Daily session length</label>
        <div className="flex flex-wrap gap-2">
          {DAILY_MINUTES.map((m) => (
            <button
              key={m}
              type="button"
              className={`btn ${dailyMinutes === m ? "btn-primary" : ""}`}
              onClick={() => setDailyMinutes(m)}
            >
              {m} min
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="label" htmlFor="goal">
          Learning goal (§54)
        </label>
        <select
          id="goal"
          className="input"
          value={learningGoal}
          onChange={(e) => setLearningGoal(e.target.value)}
        >
          {LEARNING_GOALS.map((g) => (
            <option key={g} value={g}>
              {GOAL_LABELS[g]}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center gap-3">
        <button className="btn btn-primary" onClick={save} disabled={saving}>
          {saving ? "Saving…" : "Save settings"}
        </button>
        {saved && <span className="text-sm text-[var(--success)]">Saved ✓</span>}
      </div>
    </div>
  );
}
