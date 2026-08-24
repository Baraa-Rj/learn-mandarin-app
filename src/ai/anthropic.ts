import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import {
  AITutorRefusalError,
  AITutorResponseError,
  type ConversationContext,
  type ConversationFeedback,
  type Difficulty,
  type GrammarExplanation,
  type IAITutor,
  type TutorReply,
} from "./types";

// Live tutor backed by the Anthropic API (§38). Model + params follow the
// claude-api guidance: claude-opus-4-8, structured outputs via
// output_config.format, adaptive thinking for the analytical calls.
const MODEL = "claude-opus-4-8";

// Minimal shapes so the provider can be unit-tested with a mocked create fn,
// without depending on the SDK's full param/response types (§60).
export interface RawContentBlock {
  type: string;
  text?: string;
}
export interface RawMessage {
  stop_reason: string | null;
  content: RawContentBlock[];
}
export interface CreateParams {
  model: string;
  max_tokens: number;
  system: string;
  messages: { role: "user" | "assistant"; content: string }[];
  thinking?: { type: "adaptive" };
  output_config?: { format: { type: "json_schema"; schema: unknown } };
}
export type CreateFn = (params: CreateParams) => Promise<RawMessage>;

// ---- JSON schemas for structured outputs (additionalProperties:false + required) ----

const replySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    reply: { type: "string" },
    pinyin: { type: "string" },
    english: { type: "string" },
    hint: { type: "string" },
  },
  required: ["reply", "pinyin", "english", "hint"],
} as const;

const feedbackSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    corrections: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          original: { type: "string" },
          improved: { type: "string" },
          explanation: { type: "string" },
          type: { type: "string" },
        },
        required: ["original", "improved", "explanation", "type"],
      },
    },
    newVocabulary: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          word: { type: "string" },
          pinyin: { type: "string" },
          meaning: { type: "string" },
        },
        required: ["word", "pinyin", "meaning"],
      },
    },
    usefulPhrases: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          chinese: { type: "string" },
          pinyin: { type: "string" },
          english: { type: "string" },
        },
        required: ["chinese", "pinyin", "english"],
      },
    },
    overallComment: { type: "string" },
  },
  required: ["corrections", "newVocabulary", "usefulPhrases", "overallComment"],
} as const;

const grammarSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    title: { type: "string" },
    explanation: { type: "string" },
    examples: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          chinese: { type: "string" },
          pinyin: { type: "string" },
          english: { type: "string" },
        },
        required: ["chinese", "pinyin", "english"],
      },
    },
  },
  required: ["title", "explanation", "examples"],
} as const;

// ---- zod validators (defensive; structured outputs should already conform) ----

const replyZod = z.object({
  reply: z.string(),
  pinyin: z.string(),
  english: z.string(),
  hint: z.string(),
});
const feedbackZod = z.object({
  corrections: z.array(
    z.object({
      original: z.string(),
      improved: z.string(),
      explanation: z.string(),
      type: z.string(),
    }),
  ),
  newVocabulary: z.array(
    z.object({ word: z.string(), pinyin: z.string(), meaning: z.string() }),
  ),
  usefulPhrases: z.array(
    z.object({ chinese: z.string(), pinyin: z.string(), english: z.string() }),
  ),
  overallComment: z.string(),
});
const grammarZod = z.object({
  title: z.string(),
  explanation: z.string(),
  examples: z.array(
    z.object({ chinese: z.string(), pinyin: z.string(), english: z.string() }),
  ),
});

/** Extract + validate the JSON payload from a structured-output response (§60). */
function parseJson<T>(res: RawMessage, validator: z.ZodType<T>): T {
  if (res.stop_reason === "refusal") throw new AITutorRefusalError();
  const text = res.content.find((b) => b.type === "text" && b.text)?.text;
  if (!text) throw new AITutorResponseError("Empty response");
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new AITutorResponseError("Malformed JSON");
  }
  const parsed = validator.safeParse(raw);
  if (!parsed.success) throw new AITutorResponseError("Response failed validation");
  return parsed.data;
}

let sharedClient: Anthropic | null = null;
const defaultCreate: CreateFn = async (params) => {
  sharedClient ??= new Anthropic();
  const res = await sharedClient.messages.create(
    params as unknown as Anthropic.MessageCreateParamsNonStreaming,
  );
  return res as unknown as RawMessage;
};

const STYLE: Record<Difficulty, string> = {
  beginner:
    "Use only very simple HSK 1–2 vocabulary and short sentences. Speak slowly and clearly.",
  intermediate:
    "Use natural everyday Mandarin at a normal pace; occasional new vocabulary is fine.",
  advanced:
    "Use native-like, natural Mandarin including idiomatic phrasing.",
};

export class AnthropicTutor implements IAITutor {
  readonly name = "AnthropicTutor";
  readonly isLive = true;
  private readonly create: CreateFn;

  constructor(create: CreateFn = defaultCreate) {
    this.create = create;
  }

  async simulateReply(ctx: ConversationContext): Promise<TutorReply> {
    const system = [
      `You are role-playing a Mandarin conversation partner. Stay in character.`,
      `Scenario: ${ctx.title}. ${ctx.systemBrief}`,
      `Learner level: ${ctx.difficulty}. ${STYLE[ctx.difficulty]}`,
      `Reply with ONE short in-character turn. Do NOT correct the learner now.`,
      `Return JSON: reply (Chinese), pinyin, english (translation), hint (a short`,
      `English hint to help them respond, or "" if none).`,
    ].join(" ");

    const messages = ctx.history.map((t) => ({
      role: (t.role === "learner" ? "user" : "assistant") as "user" | "assistant",
      content: t.content,
    }));
    messages.push({ role: "user", content: ctx.learnerMessage });

    const res = await this.create({
      model: MODEL,
      max_tokens: 1024,
      system,
      messages,
      output_config: { format: { type: "json_schema", schema: replySchema } },
    });
    return parseJson(res, replyZod);
  }

  async reviewConversation(
    ctx: Omit<ConversationContext, "learnerMessage">,
  ): Promise<ConversationFeedback> {
    const transcript = ctx.history
      .map((t) => `${t.role === "learner" ? "Learner" : "Partner"}: ${t.content}`)
      .join("\n");
    const system = [
      `You are an expert, honest Mandarin teacher reviewing a practice conversation.`,
      `Analyze ONLY the learner's turns. Prioritize mistakes that affect meaning,`,
      `then naturalness. At most 4 corrections — do not overwhelm the learner.`,
      `Only report genuine errors; if a turn is already correct, don't invent problems.`,
      `Distinguish standard Mandarin from slang; if you are unsure, say so rather than`,
      `guessing. Return JSON per the schema.`,
    ].join(" ");

    const res = await this.create({
      model: MODEL,
      max_tokens: 2048,
      system,
      thinking: { type: "adaptive" },
      messages: [{ role: "user", content: transcript }],
      output_config: { format: { type: "json_schema", schema: feedbackSchema } },
    });
    return parseJson(res, feedbackZod);
  }

  async correctWriting(
    text: string,
    difficulty: Difficulty,
  ): Promise<ConversationFeedback> {
    const system = [
      `You are an honest Mandarin writing tutor. Correct the learner's text for`,
      `grammar, word choice, naturalness, and character errors.`,
      `Learner level: ${difficulty}. Do not rewrite beyond what's needed.`,
      `Only flag real issues; if unsure, say so. Return JSON per the schema.`,
    ].join(" ");
    const res = await this.create({
      model: MODEL,
      max_tokens: 2048,
      system,
      thinking: { type: "adaptive" },
      messages: [{ role: "user", content: text }],
      output_config: { format: { type: "json_schema", schema: feedbackSchema } },
    });
    return parseJson(res, feedbackZod);
  }

  async explainGrammar(topic: string): Promise<GrammarExplanation> {
    const system = [
      `You are a precise Mandarin grammar teacher. Explain the grammar point clearly`,
      `for a learner, with 2–3 example sentences. Use standard Mandarin. If the point`,
      `is ambiguous or you are uncertain, say so. Return JSON per the schema.`,
    ].join(" ");
    const res = await this.create({
      model: MODEL,
      max_tokens: 1536,
      system,
      thinking: { type: "adaptive" },
      messages: [{ role: "user", content: `Explain: ${topic}` }],
      output_config: { format: { type: "json_schema", schema: grammarSchema } },
    });
    return parseJson(res, grammarZod);
  }
}
