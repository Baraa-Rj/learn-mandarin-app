"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSpeech } from "@/components/audio/useSpeech";
import { useSfx } from "@/lib/audio/useSfx";
import { useHaptics } from "@/lib/audio/useHaptics";
import { useGameFeedback } from "@/components/gamification/GamificationProvider";
import { useSpeechRecognition } from "./useSpeechRecognition";
import { compareTranscript } from "@/domain/speaking/score";
import type { GameFeedback } from "@/domain/gamification/events";

export interface SpeakTarget {
  hanzi: string;
  pinyin: string;
  english: string;
  /** The content row this phrase comes from, so a miss can re-enter review. */
  itemType?: "vocabulary" | "sentence";
  itemId?: string;
}

const RATING_TEXT: Record<string, string> = {
  great: "Great — the recognizer matched your speech to the target.",
  close: "Close — most of it came through.",
  keep_practicing: "Keep practicing — the recognizer heard something different.",
  none: "No speech detected. Try again, a bit louder.",
};
const RATING_COLOR: Record<string, string> = {
  great: "var(--success)",
  close: "var(--warning)",
  keep_practicing: "var(--danger)",
  none: "var(--muted)",
};

const BAR_COUNT = 28;

export function SpeakingPractice({ targets }: { targets: SpeakTarget[] }) {
  const { supported: ttsOk, speak } = useSpeech();
  const asr = useSpeechRecognition();
  const sfx = useSfx();
  const haptics = useHaptics();
  const { report } = useGameFeedback();
  const [index, setIndex] = useState(0);

  const [recording, setRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [bars, setBars] = useState<number[]>(() => new Array(BAR_COUNT).fill(4));
  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const loggedRef = useRef<number>(-1);

  const target = targets[index];

  const cleanupWave = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    audioCtxRef.current?.close().catch(() => {});
    audioCtxRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setBars(new Array(BAR_COUNT).fill(4));
  }, []);

  // Stop mic + animation if the component unmounts (no orphaned mic).
  useEffect(() => cleanupWave, [cleanupWave]);

  async function startRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      haptics.select();

      // Live waveform from the mic via an AnalyserNode.
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (Ctor) {
        const ctx = new Ctor();
        audioCtxRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        source.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);
        const tick = () => {
          analyser.getByteFrequencyData(data);
          const next: number[] = [];
          const step = Math.floor(data.length / BAR_COUNT) || 1;
          for (let i = 0; i < BAR_COUNT; i++) {
            const v = data[i * step] ?? 0;
            next.push(4 + (v / 255) * 44); // px height 4..48
          }
          setBars(next);
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      }

      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => chunksRef.current.push(e.data);
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        setAudioUrl(URL.createObjectURL(blob));
        cleanupWave();
      };
      mediaRef.current = mr;
      mr.start();
      setRecording(true);
    } catch {
      setRecording(false);
      cleanupWave();
    }
  }

  function stopRecording() {
    mediaRef.current?.stop();
    setRecording(false);
  }

  function next() {
    setIndex((i) => i + 1);
    setAudioUrl(null);
    loggedRef.current = -1;
    asr.stop();
    cleanupWave();
  }

  const comparison = asr.transcript
    ? compareTranscript(target?.hanzi ?? "", asr.transcript)
    : null;

  // Auto-score once per phrase when the recognizer returns a result: play
  // feedback, and log the attempt (server is idempotent per phrase/day, so XP
  // can't be farmed by re-checking). Honest: this is ASR match, not tone analysis.
  useEffect(() => {
    if (!comparison || !target) return;
    if (loggedRef.current === index) return;
    loggedRef.current = index;
    const correct = comparison.similarity >= 0.6;
    if (correct) {
      sfx.correct();
      haptics.correct();
    } else {
      sfx.wrong();
      haptics.wrong();
    }
    fetch("/api/speak/attempt", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        correct,
        phrase: target.hanzi,
        itemType: target.itemType,
        itemId: target.itemId,
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { feedback?: GameFeedback } | null) => report(d?.feedback))
      .catch(() => {});
  }, [comparison, target, index, sfx, haptics, report]);

  if (!target) {
    return (
      <div className="card text-center py-10 enter-up">
        <div className="completion-emoji">🗣️</div>
        <p className="text-lg font-semibold mt-2">Nice speaking practice!</p>
        <p className="text-sm text-[var(--muted)] mt-1">
          Speaking and pronunciation skills updated.
        </p>
        <Link href="/learn" className="btn btn-primary mt-4 inline-block">
          Keep learning
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between text-sm text-[var(--muted)] mb-3">
        <span>
          {index + 1} / {targets.length}
        </span>
        <span className="pill">Speaking</span>
      </div>

      <div className="card space-y-4 enter-up" key={index}>
        <div className="text-center">
          <p className="hanzi text-4xl font-semibold">{target.hanzi}</p>
          <p className="text-[var(--accent)] mt-1">{target.pinyin}</p>
          <p className="text-[var(--muted)] text-sm">{target.english}</p>
        </div>

        {ttsOk && (
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button className="btn" onClick={() => speak(target.hanzi, "normal")}>
              🔊 Hear native
            </button>
            <button className="btn" onClick={() => speak(target.hanzi, "slow")}>
              🐢 Slow
            </button>
          </div>
        )}

        {/* Record + live waveform */}
        <div className="flex flex-col items-center gap-3">
          <button
            className={`audio-orb ${recording ? "rec-pulse" : ""}`}
            style={recording ? { background: "var(--danger)" } : undefined}
            onClick={recording ? stopRecording : startRecording}
            aria-label={recording ? "Stop recording" : "Start recording"}
          >
            {recording ? "■" : "●"}
          </button>
          <p className="text-xs text-[var(--muted)]">
            {recording ? "Recording… tap to stop" : "Tap to record yourself"}
          </p>

          {recording && (
            <div className="wave" aria-hidden>
              {bars.map((h, i) => (
                <span key={i} style={{ height: `${h}px` }} />
              ))}
            </div>
          )}
        </div>

        {audioUrl && !recording && (
          <div className="text-center">
            <p className="text-xs text-[var(--muted)] mb-1">Your recording:</p>
            <audio controls src={audioUrl} className="mx-auto" />
          </div>
        )}

        {/* Automated pronunciation check (clearly labeled as ASR, not tone analysis) */}
        <div className="border-t border-[var(--border)] pt-3">
          {asr.supported ? (
            <div className="space-y-2">
              <button
                className="btn btn-accent w-full"
                onClick={asr.start}
                disabled={asr.listening}
              >
                {asr.listening ? (
                  <span className="dots">
                    Listening<span>.</span>
                    <span>.</span>
                    <span>.</span>
                  </span>
                ) : (
                  "🎙️ Check pronunciation"
                )}
              </button>

              {comparison && (
                <div className="rounded-lg bg-[var(--surface-2)] p-3 text-sm text-center">
                  {/* Score dial */}
                  <p
                    className="text-4xl font-extrabold"
                    style={{ color: RATING_COLOR[comparison.rating] }}
                  >
                    {(comparison.similarity * 100).toFixed(0)}%
                  </p>
                  <div className="bar-track my-2" style={{ height: "0.5rem" }}>
                    <div
                      className="bar-fill"
                      style={{
                        width: `${Math.max(2, Math.round(comparison.similarity * 100))}%`,
                        background: RATING_COLOR[comparison.rating],
                      }}
                    />
                  </div>
                  <p className="font-semibold" style={{ color: RATING_COLOR[comparison.rating] }}>
                    {RATING_TEXT[comparison.rating]}
                  </p>
                  <p className="mt-1 text-[var(--muted)]">
                    Recognized: <span className="hanzi">{asr.transcript || "—"}</span>
                    {comparison.missing.length > 0 &&
                      ` · missed: ${comparison.missing.join(" ")}`}
                  </p>
                  <p className="mt-2 text-xs text-[var(--muted)]">
                    Note: this compares speech-recognition text to the target — not
                    a tone/phonetic analysis. For real feedback, practice with a
                    native speaker.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-[var(--warning)]">
              Automated pronunciation checking isn&apos;t available in this
              browser. You can still record and compare yourself to the native
              audio above. (Chromium browsers support automated checking.)
            </p>
          )}
        </div>

        <button className="btn w-full" onClick={next}>
          {index + 1 >= targets.length ? "Finish" : "Next"} →
        </button>
      </div>
    </div>
  );
}
