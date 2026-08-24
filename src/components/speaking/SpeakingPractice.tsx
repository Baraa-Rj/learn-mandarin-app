"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useSpeech } from "@/components/audio/useSpeech";
import { useSpeechRecognition } from "./useSpeechRecognition";
import { compareTranscript } from "@/domain/speaking/score";

export interface SpeakTarget {
  hanzi: string;
  pinyin: string;
  english: string;
}

const RATING_TEXT: Record<string, string> = {
  great: "✓ Great — the recognizer matched your speech to the target.",
  close: "≈ Close — most of it came through.",
  keep_practicing: "↻ Keep practicing — the recognizer heard something different.",
  none: "No speech detected. Try again, a bit louder.",
};

export function SpeakingPractice({ targets }: { targets: SpeakTarget[] }) {
  const { supported: ttsOk, speak } = useSpeech();
  const asr = useSpeechRecognition();
  const [index, setIndex] = useState(0);

  const [recording, setRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const target = targets[index];

  async function startRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => chunksRef.current.push(e.data);
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
      };
      mediaRef.current = mr;
      mr.start();
      setRecording(true);
    } catch {
      setRecording(false);
    }
  }

  function stopRecording() {
    mediaRef.current?.stop();
    setRecording(false);
  }

  function next() {
    setIndex((i) => i + 1);
    setAudioUrl(null);
    asr.stop();
  }

  function logAttempt(similarity: number) {
    void fetch("/api/speak/attempt", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ correct: similarity >= 0.6, phrase: target?.hanzi }),
    });
  }

  if (!target) {
    return (
      <div className="card text-center py-10">
        <p className="text-lg font-semibold">Nice speaking practice 🗣️</p>
        <Link href="/learn" className="btn btn-primary mt-4 inline-block">
          Keep learning
        </Link>
      </div>
    );
  }

  const comparison = asr.transcript
    ? compareTranscript(target.hanzi, asr.transcript)
    : null;

  return (
    <div>
      <div className="flex justify-between text-sm text-[var(--muted)] mb-3">
        <span>
          {index + 1} / {targets.length}
        </span>
        <span className="pill">Speaking</span>
      </div>

      <div className="card space-y-4">
        <div className="text-center">
          <p className="hanzi text-4xl font-semibold">{target.hanzi}</p>
          <p className="text-[var(--accent)] mt-1">{target.pinyin}</p>
          <p className="text-[var(--muted)] text-sm">{target.english}</p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2">
          {ttsOk && (
            <>
              <button className="btn" onClick={() => speak(target.hanzi, "normal")}>
                🔊 Hear native
              </button>
              <button className="btn" onClick={() => speak(target.hanzi, "slow")}>
                🐢 Slow
              </button>
            </>
          )}
          {!recording ? (
            <button className="btn btn-primary" onClick={startRecording}>
              ● Record
            </button>
          ) : (
            <button className="btn btn-danger" onClick={stopRecording} style={{ background: "var(--danger)", color: "#fff" }}>
              ■ Stop
            </button>
          )}
        </div>

        {audioUrl && (
          <div className="text-center">
            <p className="text-xs text-[var(--muted)] mb-1">Your recording:</p>
            <audio controls src={audioUrl} className="mx-auto" />
          </div>
        )}

        {/* Automated feedback (clearly labeled) */}
        <div className="border-t border-[var(--border)] pt-3">
          {asr.supported ? (
            <div className="space-y-2">
              <button
                className="btn btn-accent w-full"
                onClick={asr.start}
                disabled={asr.listening}
              >
                {asr.listening ? "Listening…" : "🎙️ Check pronunciation (automated)"}
              </button>
              {comparison && (
                <div className="rounded-lg bg-[var(--surface-2)] p-3 text-sm">
                  <p>
                    Recognized:{" "}
                    <span className="hanzi">{asr.transcript || "—"}</span>
                  </p>
                  <p className="mt-1">{RATING_TEXT[comparison.rating]}</p>
                  <p className="mt-1 text-[var(--muted)]">
                    Similarity: {(comparison.similarity * 100).toFixed(0)}%
                    {comparison.missing.length > 0 &&
                      ` · missed: ${comparison.missing.join(" ")}`}
                  </p>
                  <p className="mt-2 text-xs text-[var(--muted)]">
                    Note: this compares speech-recognition text to the target — it
                    is not a tone/phonetic analysis. For real feedback, practice
                    with a native speaker.
                  </p>
                  <button
                    className="btn mt-2"
                    onClick={() => logAttempt(comparison.similarity)}
                  >
                    Save attempt
                  </button>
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
          Next →
        </button>
      </div>
    </div>
  );
}
