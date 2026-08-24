"use client";

import { useSoundSettings } from "@/lib/audio/SoundProvider";
import { useSfx } from "@/lib/audio/useSfx";
import { useSpeech } from "@/components/audio/useSpeech";

function Toggle({
  checked,
  onChange,
  label,
  hint,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hint?: string;
  disabled?: boolean;
}) {
  return (
    <label
      className={`flex items-start justify-between gap-3 ${disabled ? "opacity-50" : ""}`}
    >
      <span>
        <span className="font-medium text-sm">{label}</span>
        {hint && <span className="block text-xs text-[var(--muted)]">{hint}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className="shrink-0 mt-0.5"
        style={{
          width: "2.6rem",
          height: "1.5rem",
          borderRadius: "999px",
          background: checked ? "var(--success)" : "var(--surface-2)",
          border: "1px solid var(--border)",
          position: "relative",
          transition: "background 0.15s ease",
          cursor: disabled ? "not-allowed" : "pointer",
        }}
      >
        <span
          style={{
            position: "absolute",
            top: "2px",
            left: checked ? "1.2rem" : "2px",
            width: "1.1rem",
            height: "1.1rem",
            borderRadius: "999px",
            background: "#fff",
            transition: "left 0.15s ease",
          }}
        />
      </button>
    </label>
  );
}

export function SoundSettingsForm() {
  const { settings, update } = useSoundSettings();
  const sfx = useSfx();
  const { speak, supported, hasChineseVoice } = useSpeech();

  const master = settings.master;

  return (
    <div className="card space-y-5">
      <Toggle
        label="Master sound"
        hint="Turn off to silence everything — speech and effects."
        checked={settings.master}
        onChange={(v) => update({ master: v })}
      />

      <div className="border-t border-[var(--border)] pt-4 space-y-4">
        <Toggle
          label="Learning audio (pronunciation)"
          hint="Play Mandarin pronunciation for words, sentences and listening."
          checked={settings.speech}
          disabled={!master}
          onChange={(v) => update({ speech: v })}
        />
        <Toggle
          label="Sound effects"
          hint="Short correct / incorrect / reward sounds. Restrained by design."
          checked={settings.sfx}
          disabled={!master}
          onChange={(v) => update({ sfx: v })}
        />

        <div className={!master ? "opacity-50" : ""}>
          <label className="label" htmlFor="vol">
            Volume — {Math.round(settings.volume * 100)}%
          </label>
          <input
            id="vol"
            type="range"
            min={0}
            max={100}
            value={Math.round(settings.volume * 100)}
            disabled={!master}
            onChange={(e) => update({ volume: Number(e.target.value) / 100 })}
            style={{ width: "100%" }}
          />
        </div>
      </div>

      <div className="border-t border-[var(--border)] pt-4 flex flex-wrap gap-2">
        <button
          type="button"
          className="btn"
          onClick={() => sfx.correct()}
          disabled={!master || !settings.sfx}
        >
          Test effect
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => speak("你好", "normal")}
          disabled={!master || !settings.speech || !supported}
        >
          Test pronunciation (你好)
        </button>
        {supported && !hasChineseVoice && (
          <span className="text-xs text-[var(--warning)] self-center">
            No Chinese voice found — pronunciation may be inaccurate.
          </span>
        )}
        {!supported && (
          <span className="text-xs text-[var(--muted)] self-center">
            This browser has no speech synthesis.
          </span>
        )}
      </div>

      <p className="text-xs text-[var(--muted)]">
        Preferences are saved on this device and applied everywhere in the app.
      </p>
    </div>
  );
}
