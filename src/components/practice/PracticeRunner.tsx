"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSfx } from "@/lib/audio/useSfx";
import { useHaptics } from "@/lib/audio/useHaptics";
import { useGameFeedback } from "@/components/gamification/GamificationProvider";
import { CountUp } from "@/components/gamification/CountUp";
import { normalize } from "@/domain/exercises/grade";
import {
  DIFFICULTY_META,
  type Difficulty,
} from "@/domain/exercises/difficulty";
import { TONE_INFO } from "@/domain/pinyin/tone";
import { showScaffoldPinyin, pinyinToggleable } from "@/domain/pinyin/scaffold";
import type { PinyinMode } from "@/domain/profile/types";
import type { GameFeedback } from "@/domain/gamification/events";
import { SpeakButton } from "@/components/audio/SpeakButton";
import { useSpeech } from "@/components/audio/useSpeech";

// Client-side exercise shape (answers stripped server-side).
type McqVariant =
  | "meaning"
  | "pinyin_to_char"
  | "char_to_pinyin"
  | "sound_to_char";

interface ClientExercise {
  id: string;
  kind: "mcq" | "fill_blank" | "word_order" | "translate" | "tone_id" | "tone_sequence";
  instruction: string;
  variant?: McqVariant;
  prompt?: string;
  promptPinyin?: string;
  choices?: string[];
  sentence?: string;
  english?: string;
  pinyin?: string;
  tokens?: string[];
  source?: string;
  direction?: "en2zh" | "zh2en";
  // tone_id + sound_to_char
  hanzi?: string;
  pinyinPlain?: string;
  audioText?: string;
  // tone_sequence (the `tones` answer is stripped server-side)
  chars?: string[];
}

// Kinds whose correct answer is Chinese worth hearing after answering (§16).
const HEARABLE_ANSWER = new Set(["fill_blank", "word_order", "translate"]);
function feedbackAudioText(ex: ClientExercise, expected: string): string | null {
  if (HEARABLE_ANSWER.has(ex.kind)) return expected;
  // pinyin→char / sound→char: the expected answer is a character.
  if (ex.kind === "mcq" && (ex.variant === "pinyin_to_char" || ex.variant === "sound_to_char"))
    return expected;
  return null;
}

/** Choices are Chinese characters for these directions (render in hanzi font). */
function choicesAreHanzi(ex: ClientExercise): boolean {
  return (
    ex.kind === "mcq" &&
    (ex.variant === "pinyin_to_char" || ex.variant === "sound_to_char")
  );
}

type Feedback = { correct: boolean; expected: string } | null;

const KIND_LABEL: Record<ClientExercise["kind"], string> = {
  mcq: "Choose",
  fill_blank: "Fill the blank",
  word_order: "Build the sentence",
  translate: "Translate",
  tone_id: "Tone",
  tone_sequence: "Tone sequence",
};

export function PracticeRunner({
  slug,
  exercises,
  difficulty = "core",
  pinyinMode = "always",
  gradeUrl = "/api/practice/grade",
  nextHref,
  nextTitle,
}: {
  slug: string;
  exercises: ClientExercise[];
  difficulty?: Difficulty;
  pinyinMode?: PinyinMode;
  /** Grading endpoint. Defaults to lesson practice; tone practice overrides it. */
  gradeUrl?: string;
  nextHref?: string;
  nextTitle?: string;
}) {
  const [index, setIndex] = useState(0);
  const [response, setResponse] = useState("");
  const [order, setOrder] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [attemptsThisQ, setAttemptsThisQ] = useState(0);
  const [totals, setTotals] = useState({ firstTryCorrect: 0, answered: 0 });
  const [streak, setStreak] = useState(0);
  const [sessionXp, setSessionXp] = useState(0);
  const [flash, setFlash] = useState<string | null>(null);
  // Per-question pinyin reveal (on_request mode only).
  const [pinyinRevealed, setPinyinRevealed] = useState(false);
  // Per-syllable tone picks for tone_sequence, sized to the current question.
  const [toneSeq, setToneSeq] = useState<(number | null)[]>(() =>
    exercises[0]?.chars ? new Array(exercises[0].chars.length).fill(null) : [],
  );
  const showPinyin = showScaffoldPinyin(pinyinMode, pinyinRevealed);

  const sfx = useSfx();
  const haptics = useHaptics();
  const { report } = useGameFeedback();
  const { speak, supported: ttsSupported } = useSpeech();

  const ex = exercises[index];
  const finished = !ex;

  useEffect(() => {
    if (finished) {
      sfx.complete();
      haptics.success();
    }
  }, [finished, sfx, haptics]);

  // Tone ID is ear-training: play the syllable automatically when it appears so
  // the learner hears before choosing. Practice always starts after a click, so
  // the browser's autoplay gate is already satisfied.
  useEffect(() => {
    const audioFirst =
      ex?.kind === "tone_id" ||
      ex?.kind === "tone_sequence" ||
      (ex?.kind === "mcq" && ex.variant === "sound_to_char");
    if (audioFirst && ex?.audioText && ttsSupported) {
      speak(ex.audioText, "normal");
    }
    // Only re-fire when the question changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ex?.id]);

  const remainingTokens = useMemo(() => {
    if (!ex?.tokens) return [];
    const used = [...order];
    return ex.tokens.filter((tk) => {
      const i = used.indexOf(tk);
      if (i >= 0) {
        used.splice(i, 1);
        return false;
      }
      return true;
    });
  }, [ex, order]);

  if (finished) {
    const accuracy =
      totals.answered > 0
        ? Math.round((totals.firstTryCorrect / totals.answered) * 100)
        : 0;
    return (
      <div className="card text-center py-8 enter-up">
        <div className="completion-emoji">🎉</div>
        <p className="text-xl font-bold mt-2">Practice complete!</p>
        <p className="text-[var(--muted)]">{slug.replace(/-/g, " ")}</p>

        <div className="grid grid-cols-3 gap-2 mt-5">
          <div className="stat-tile">
            <p className="text-2xl font-bold text-[var(--success)]">
              +<CountUp value={sessionXp} />
            </p>
            <p className="text-xs text-[var(--muted)]">XP earned</p>
          </div>
          <div className="stat-tile">
            <p className="text-2xl font-bold">
              <CountUp value={accuracy} />%
            </p>
            <p className="text-xs text-[var(--muted)]">first-try accuracy</p>
          </div>
          <div className="stat-tile">
            <p className="text-2xl font-bold">{totals.answered}</p>
            <p className="text-xs text-[var(--muted)]">questions</p>
          </div>
        </div>

        <p className="text-sm text-[var(--muted)] mt-4">
          Anything you missed is in your review deck — spaced repetition will bring
          it back.
        </p>

        <div className="mt-5 flex flex-col sm:flex-row justify-center gap-3">
          {nextHref ? (
            <Link href={nextHref} className="btn btn-primary">
              Next: {nextTitle} →
            </Link>
          ) : (
            <Link href="/review" className="btn btn-primary">
              Go to Review →
            </Link>
          )}
          <Link href="/learn" className="btn">
            Back to lessons
          </Link>
        </div>
      </div>
    );
  }

  async function submit(value: string, choiceIdx?: number) {
    if (submitting || feedback) return;
    setSubmitting(true);
    if (choiceIdx !== undefined) {
      setSelected(choiceIdx);
      haptics.select();
    }
    const res = await fetch(gradeUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug, exerciseId: ex.id, response: value, difficulty }),
    });
    const data: { correct: boolean; expected: string; feedback?: GameFeedback } =
      await res.json();
    setSubmitting(false);
    setFeedback({ correct: data.correct, expected: data.expected });

    const firstTry = attemptsThisQ === 0;
    setAttemptsThisQ((a) => a + 1);
    if (firstTry) {
      setTotals((t) => ({
        firstTryCorrect: t.firstTryCorrect + (data.correct ? 1 : 0),
        answered: t.answered + 1,
      }));
    }

    if (data.correct) {
      sfx.correct();
      haptics.correct();
      const newStreak = streak + 1;
      setStreak(newStreak);
      // Escalating feedback: gentle by default, a flourish on a hot streak (§6).
      if (newStreak === 3) setFlash("🔥 3 in a row!");
      else if (newStreak >= 5 && newStreak % 5 === 0) setFlash(`⚡ ${newStreak} streak!`);
      const gained = data.feedback?.xpAwarded ?? 0;
      if (gained > 0) setSessionXp((x) => x + gained);
    } else {
      sfx.wrong();
      haptics.wrong();
      setStreak(0);
      setFlash(null);
    }
    report(data.feedback);
  }

  function next() {
    const nextEx = exercises[index + 1];
    setIndex((i) => i + 1);
    setResponse("");
    setOrder([]);
    setFeedback(null);
    setSelected(null);
    setAttemptsThisQ(0);
    setFlash(null);
    // Reset per-question scaffolding state for the upcoming question.
    setPinyinRevealed(false);
    setToneSeq(nextEx?.chars ? new Array(nextEx.chars.length).fill(null) : []);
  }

  function retry() {
    setFeedback(null);
    setSelected(null);
    setResponse("");
    setOrder([]);
    setFlash(null);
    setToneSeq(ex?.chars ? new Array(ex.chars.length).fill(null) : []);
  }

  const progressPct = Math.round((index / exercises.length) * 100);

  return (
    <div>
      {/* In-session progress + streak */}
      <div className="mb-3">
        <div className="flex justify-between text-sm text-[var(--muted)] mb-1">
          <span>
            Question {index + 1} / {exercises.length}
          </span>
          <span className="flex items-center gap-2">
            {streak >= 2 && <span className="text-[var(--warning)]">🔥 {streak}</span>}
            <span className="pill">{KIND_LABEL[ex.kind]}</span>
          </span>
        </div>
        <div className="bar-track">
          <div className="bar-fill" style={{ width: `${Math.max(2, progressPct)}%` }} />
        </div>
        {difficulty !== "core" && (
          <p
            className="text-xs text-[var(--muted)] mt-1"
            title={DIFFICULTY_META[difficulty].blurb}
          >
            🎚️ Adaptive: <span className="font-semibold">{DIFFICULTY_META[difficulty].label}</span>{" "}
            — {DIFFICULTY_META[difficulty].blurb}
          </p>
        )}
      </div>

      <div className="card space-y-4 enter-up" key={ex.id}>
        <p className="text-sm text-[var(--muted)]">{ex.instruction}</p>

        {/* MCQ prompt — styled by direction (§5,§8) */}
        {ex.kind === "mcq" && (
          <div className="text-center">
            {ex.variant === "sound_to_char" ? (
              <div className="space-y-1">
                <p className="text-4xl" aria-hidden>🔊</p>
                <div className="flex justify-center">
                  {ex.audioText && <SpeakButton text={ex.audioText} />}
                </div>
              </div>
            ) : ex.variant === "pinyin_to_char" ? (
              <p className="text-3xl font-semibold text-[var(--accent)]">
                {ex.prompt}
              </p>
            ) : (
              <>
                {/* meaning + char_to_pinyin both show the hanzi prompt */}
                <p className="hanzi text-3xl font-semibold">{ex.prompt}</p>
                {/* Pinyin here is a scaffold (not the answer being asked for), so
                    it fades with the learner's pinyin mode (§7). */}
                {ex.variant !== "char_to_pinyin" &&
                  ex.promptPinyin &&
                  (showPinyin ? (
                    <p className="text-[var(--accent)]">{ex.promptPinyin}</p>
                  ) : pinyinToggleable(pinyinMode) ? (
                    <button
                      type="button"
                      className="text-xs text-[var(--muted)] underline"
                      onClick={() => setPinyinRevealed(true)}
                    >
                      show pinyin
                    </button>
                  ) : null)}
                {/* Hearing the word doesn't reveal its meaning — reinforcement. */}
                {ex.variant === "meaning" && ex.prompt && (
                  <div className="flex justify-center mt-1">
                    <SpeakButton text={ex.prompt} />
                  </div>
                )}
              </>
            )}
          </div>
        )}
        {ex.kind === "fill_blank" && (
          <div>
            <p className="hanzi text-2xl">{ex.sentence}</p>
            {/* Pinyin scaffolding fades with the learner's mode (§7); supported
                difficulty leans on it, but "never" still suppresses it (§20). */}
            {ex.pinyin &&
              (showPinyin ||
                (difficulty === "supported" && pinyinMode !== "never")) && (
                <p className="text-[var(--accent)] text-sm mt-1">{ex.pinyin}</p>
              )}
            {ex.pinyin &&
              !showPinyin &&
              difficulty !== "supported" &&
              pinyinToggleable(pinyinMode) && (
                <button
                  type="button"
                  className="text-xs text-[var(--muted)] underline mt-1"
                  onClick={() => setPinyinRevealed(true)}
                >
                  show pinyin
                </button>
              )}
            <p className="text-sm text-[var(--muted)] mt-1">{ex.english}</p>
          </div>
        )}
        {ex.kind === "translate" && <p className="text-lg">{ex.source}</p>}
        {ex.kind === "word_order" && (
          <p className="text-sm text-[var(--muted)]">{ex.english}</p>
        )}
        {ex.kind === "tone_id" && (
          <div className="text-center space-y-2">
            <p className="hanzi text-5xl font-semibold">{ex.hanzi}</p>
            {ex.pinyinPlain && (
              <p className="text-[var(--muted)] text-sm">
                {ex.pinyinPlain}
                <span className="opacity-60"> — which tone?</span>
              </p>
            )}
            <div className="flex justify-center">
              {ex.audioText && <SpeakButton text={ex.audioText} />}
            </div>
          </div>
        )}
        {ex.kind === "tone_sequence" && (
          <div className="text-center space-y-2">
            <p className="hanzi text-5xl font-semibold">{ex.hanzi}</p>
            {ex.pinyinPlain && (
              <p className="text-[var(--muted)] text-sm">
                {ex.pinyinPlain}
                <span className="opacity-60"> — tone of each syllable?</span>
              </p>
            )}
            <div className="flex justify-center">
              {ex.audioText && <SpeakButton text={ex.audioText} />}
            </div>
          </div>
        )}

        {/* Tone sequence — one tone picker per syllable (§12) */}
        {ex.kind === "tone_sequence" && ex.chars && (
          <div className="space-y-2">
            {ex.chars.map((ch, si) => (
              <div key={si} className="flex items-center gap-2">
                <span className="hanzi text-2xl w-8 text-center">{ch}</span>
                <div className="grid grid-cols-5 gap-1 flex-1">
                  {["1", "2", "3", "4", "0"].map((t) => {
                    const tn = Number(t);
                    const picked = toneSeq[si] === tn;
                    const info = TONE_INFO[tn];
                    return (
                      <button
                        key={t}
                        type="button"
                        disabled={!!feedback || submitting}
                        className={`btn py-1 text-sm ${picked ? "btn-accent" : ""}`}
                        title={info?.label}
                        onClick={() =>
                          setToneSeq((s) =>
                            s.map((v, i) => (i === si ? tn : v)),
                          )
                        }
                      >
                        <span aria-hidden>{info?.contour}</span>{" "}
                        {t === "0" ? "·" : t}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            <button
              className="btn btn-primary w-full"
              disabled={
                !!feedback ||
                toneSeq.length === 0 ||
                toneSeq.some((t) => t === null) ||
                submitting
              }
              onClick={() => submit(toneSeq.map((t) => t ?? 0).join(","))}
            >
              Check
            </button>
          </div>
        )}

        {/* MCQ — mini-game choices with correct/wrong reveal */}
        {ex.kind === "mcq" && ex.choices && (
          <div className="grid gap-2">
            {ex.choices.map((c, i) => {
              let cls = "choice";
              let mark = "";
              if (feedback) {
                const isCorrect = normalize(c) === normalize(feedback.expected);
                const isSelected = i === selected;
                if (isCorrect) {
                  cls = "choice choice-correct";
                  mark = "✓";
                } else if (isSelected) {
                  cls = "choice choice-wrong";
                  mark = "✗";
                } else {
                  cls = "choice choice-muted";
                }
              }
              return (
                <button
                  key={i}
                  disabled={!!feedback || submitting}
                  className={cls}
                  onClick={() => submit(String(i), i)}
                >
                  <span className={choicesAreHanzi(ex) ? "hanzi text-xl" : ""}>
                    {c}
                  </span>
                  {mark && <span className="choice-mark">{mark}</span>}
                </button>
              );
            })}
          </div>
        )}

        {/* Tone ID — pick the tone with its contour + hint */}
        {ex.kind === "tone_id" && ex.choices && (
          <div className="grid grid-cols-2 gap-2">
            {ex.choices.map((c, i) => {
              const info = TONE_INFO[Number(c)] ?? {
                label: c,
                contour: "",
                hint: "",
              };
              let cls = "choice";
              let mark = "";
              if (feedback) {
                const isCorrect = normalize(c) === normalize(feedback.expected);
                const isSelected = i === selected;
                if (isCorrect) {
                  cls = "choice choice-correct";
                  mark = "✓";
                } else if (isSelected) {
                  cls = "choice choice-wrong";
                  mark = "✗";
                } else {
                  cls = "choice choice-muted";
                }
              }
              return (
                <button
                  key={i}
                  disabled={!!feedback || submitting}
                  className={cls}
                  onClick={() => submit(c, i)}
                >
                  <span>
                    <span className="text-xl mr-2" aria-hidden>
                      {info.contour}
                    </span>
                    {info.label}{" "}
                    <span className="text-[var(--muted)] text-xs">
                      ({info.hint})
                    </span>
                  </span>
                  {mark && <span className="choice-mark">{mark}</span>}
                </button>
              );
            })}
          </div>
        )}

        {(ex.kind === "fill_blank" || ex.kind === "translate") && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit(response);
            }}
            className="flex gap-2"
          >
            <input
              className="input"
              value={response}
              onChange={(e) => setResponse(e.target.value)}
              placeholder={ex.kind === "translate" ? "输入中文…" : "填空…"}
              disabled={!!feedback}
              autoFocus
            />
            <button
              className="btn btn-primary"
              disabled={!!feedback || !response || submitting}
            >
              Check
            </button>
          </form>
        )}

        {ex.kind === "word_order" && (
          <div className="space-y-3">
            <div className="min-h-[3rem] rounded-lg border border-[var(--border)] p-2 flex flex-wrap gap-2">
              {order.map((tk, i) => (
                <button
                  key={i}
                  disabled={!!feedback}
                  className="btn token"
                  onClick={() => setOrder((o) => o.filter((_, idx) => idx !== i))}
                >
                  {tk}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              {remainingTokens.map((tk, i) => (
                <button
                  key={i}
                  disabled={!!feedback}
                  className="btn btn-accent"
                  onClick={() => {
                    haptics.select();
                    setOrder((o) => [...o, tk]);
                  }}
                >
                  {tk}
                </button>
              ))}
            </div>
            <button
              className="btn btn-primary w-full"
              disabled={!!feedback || order.length === 0 || submitting}
              onClick={() => submit(order.join(""))}
            >
              Check
            </button>
          </div>
        )}

        {/* Streak flourish */}
        {flash && feedback?.correct && (
          <p className="text-center font-bold text-[var(--warning)] enter-up">
            {flash}
          </p>
        )}

        {/* Feedback */}
        {feedback && (
          <div
            className={`rounded-lg p-3 text-sm ${
              feedback.correct
                ? "bg-[var(--success)]/15 text-[var(--success)] answer-correct"
                : "bg-[var(--danger)]/15 text-[var(--danger)] answer-wrong"
            }`}
          >
            {feedback.correct ? (
              <p className="font-semibold">✓ Correct!</p>
            ) : (
              <>
                <p className="font-semibold">Not quite.</p>
                <p className="mt-1">
                  Correct answer:{" "}
                  {ex.kind === "tone_id" ? (
                    <span className="font-semibold">
                      {(TONE_INFO[Number(feedback.expected)]?.label ??
                        feedback.expected) + " tone"}{" "}
                      <span aria-hidden>
                        {TONE_INFO[Number(feedback.expected)]?.contour}
                      </span>
                    </span>
                  ) : ex.kind === "tone_sequence" ? (
                    <span className="font-semibold">
                      {feedback.expected
                        .split(",")
                        .map((t) => TONE_INFO[Number(t)]?.label ?? t)
                        .join(" → ")}
                    </span>
                  ) : (
                    <span className="hanzi font-semibold">
                      {feedback.expected}
                    </span>
                  )}
                </p>
                {/* Hear the correct Chinese answer (§16, §26). */}
                {feedbackAudioText(ex, feedback.expected) && (
                  <div className="mt-2">
                    <SpeakButton text={feedbackAudioText(ex, feedback.expected)!} />
                  </div>
                )}
                <p className="text-[var(--muted)] mt-1">
                  Saved to your review deck — you&apos;ll see it again. Give it
                  another try now to lock it in.
                </p>
              </>
            )}
            <div className="mt-3 flex gap-2">
              {!feedback.correct && (
                <button className="btn" onClick={retry}>
                  ↻ Try again
                </button>
              )}
              <button
                className={`btn ${feedback.correct ? "btn-primary" : ""}`}
                onClick={next}
              >
                {index + 1 >= exercises.length ? "Finish" : "Continue"} →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
