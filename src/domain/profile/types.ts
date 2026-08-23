import { z } from "zod";

// Enum-like domains stored as String in SQLite, validated here at the app layer.

export const LEARNING_GOALS = [
  "general",
  "supplier_trade",
  "business",
  "travel",
  "media",
] as const;
export type LearningGoal = (typeof LEARNING_GOALS)[number];

export const PINYIN_MODES = ["always", "on_request", "never"] as const;
export type PinyinMode = (typeof PINYIN_MODES)[number];

export const DAILY_MINUTES = [10, 20, 30, 60, 90] as const;
export type DailyMinutes = (typeof DAILY_MINUTES)[number];

// The seven macro skills surfaced across the app (§28, §42).
export const MACRO_SKILLS = [
  { key: "listening", label: "Listening" },
  { key: "speaking", label: "Speaking" },
  { key: "reading", label: "Reading" },
  { key: "writing", label: "Writing" },
  { key: "pronunciation", label: "Pronunciation" },
  { key: "grammar", label: "Grammar" },
  { key: "vocabulary", label: "Vocabulary" },
] as const;

export const signupSchema = z.object({
  email: z.string().email("Enter a valid email address."),
  name: z.string().trim().max(80).optional(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(200),
});
export type SignupInput = z.infer<typeof signupSchema>;

export const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});
