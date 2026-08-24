import { describe, expect, it } from "vitest";
import { MockTutor } from "./mock";
import type { ConversationContext } from "./types";

const tutor = new MockTutor();

function ctx(partial: Partial<ConversationContext> = {}): ConversationContext {
  return {
    title: "Ordering food",
    systemBrief: "You are a server.",
    goals: ["Order a drink"],
    difficulty: "beginner",
    history: [],
    learnerMessage: "你好",
    ...partial,
  };
}

describe("MockTutor", () => {
  it("is clearly not a live provider", () => {
    expect(tutor.isLive).toBe(false);
  });

  it("gives a deterministic in-Chinese reply", async () => {
    const a = await tutor.simulateReply(ctx());
    const b = await tutor.simulateReply(ctx());
    expect(a.reply).toBe(b.reply);
    expect(a.reply).toMatch(/[一-鿿]/);
  });

  it("detects the 了-placement mistake and produces a correction (§33)", async () => {
    const feedback = await tutor.reviewConversation(
      ctx({
        history: [
          { role: "learner", content: "我昨天去商店买东西了" },
        ],
      }),
    );
    expect(feedback.corrections.length).toBeGreaterThan(0);
    expect(feedback.corrections[0].type).toBe("aspect_marker");
    expect(feedback.corrections[0].improved).toContain("买了");
  });

  it("does not invent corrections for a clean sentence", async () => {
    const feedback = await tutor.reviewConversation(
      ctx({ history: [{ role: "learner", content: "我是学生" }] }),
    );
    expect(feedback.corrections).toHaveLength(0);
  });

  it("returns a real grammar explanation for a known point", async () => {
    const g = await tutor.explainGrammar("了");
    expect(g.examples.length).toBeGreaterThan(0);
  });
});
