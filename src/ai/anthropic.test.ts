import { describe, expect, it, vi } from "vitest";
import { AnthropicTutor, type CreateParams, type RawMessage } from "./anthropic";
import { AITutorRefusalError, AITutorResponseError } from "./types";
import type { ConversationContext } from "./types";

function ok(json: unknown): RawMessage {
  return { stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(json) }] };
}

const baseCtx: ConversationContext = {
  title: "Supplier negotiation",
  systemBrief: "You are a supplier.",
  goals: ["Ask the price"],
  difficulty: "intermediate",
  history: [{ role: "tutor", content: "您好！" }],
  learnerMessage: "你好，多少钱？",
};

describe("AnthropicTutor happy path (mocked SDK)", () => {
  it("parses a valid reply and forwards the right shape of request", async () => {
    const create = vi.fn<(p: CreateParams) => Promise<RawMessage>>(async () =>
      ok({ reply: "一个二十块。", pinyin: "Yí gè èrshí kuài.", english: "Twenty yuan each.", hint: "" }),
    );
    const tutor = new AnthropicTutor(create);
    const reply = await tutor.simulateReply(baseCtx);

    expect(reply.reply).toBe("一个二十块。");
    // History mapped to alternating roles + final learner turn appended.
    const params = create.mock.calls[0][0];
    expect(params.model).toBe("claude-opus-4-8");
    expect(params.messages.at(-1)).toEqual({ role: "user", content: "你好，多少钱？" });
    expect(params.output_config?.format.type).toBe("json_schema");
  });

  it("uses adaptive thinking for conversation review", async () => {
    const create = vi.fn<(p: CreateParams) => Promise<RawMessage>>(async () =>
      ok({ corrections: [], newVocabulary: [], usefulPhrases: [], overallComment: "Good." }),
    );
    const tutor = new AnthropicTutor(create);
    await tutor.reviewConversation(baseCtx);
    expect(create.mock.calls[0][0].thinking).toEqual({ type: "adaptive" });
  });
});

describe("AnthropicTutor error handling (§60)", () => {
  it("throws AITutorRefusalError on a safety refusal", async () => {
    const create = vi.fn(async (): Promise<RawMessage> => ({ stop_reason: "refusal", content: [] }));
    const tutor = new AnthropicTutor(create);
    await expect(tutor.simulateReply(baseCtx)).rejects.toBeInstanceOf(AITutorRefusalError);
  });

  it("throws AITutorResponseError on empty content", async () => {
    const create = vi.fn(async (): Promise<RawMessage> => ({ stop_reason: "end_turn", content: [] }));
    const tutor = new AnthropicTutor(create);
    await expect(tutor.simulateReply(baseCtx)).rejects.toBeInstanceOf(AITutorResponseError);
  });

  it("throws AITutorResponseError on malformed JSON", async () => {
    const create = vi.fn(async (): Promise<RawMessage> => ({
      stop_reason: "end_turn",
      content: [{ type: "text", text: "{not valid json" }],
    }));
    const tutor = new AnthropicTutor(create);
    await expect(tutor.simulateReply(baseCtx)).rejects.toBeInstanceOf(AITutorResponseError);
  });

  it("throws AITutorResponseError when JSON misses required fields", async () => {
    const create = vi.fn(async () => ok({ reply: "你好" })); // missing pinyin/english/hint
    const tutor = new AnthropicTutor(create);
    await expect(tutor.simulateReply(baseCtx)).rejects.toBeInstanceOf(AITutorResponseError);
  });

  it("propagates transport failures (timeout / rate limit)", async () => {
    const create = vi.fn(async () => {
      throw new Error("429 rate_limit_error");
    });
    const tutor = new AnthropicTutor(create);
    await expect(tutor.simulateReply(baseCtx)).rejects.toThrow(/rate_limit/);
  });
});
