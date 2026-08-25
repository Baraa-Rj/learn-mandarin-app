import { describe, expect, it } from "vitest";
import { normalizeAnswer, matchesAnswer } from "./answer";
import { gradeExercise } from "./grade";
import type { TranslateExercise } from "./types";

describe("normalizeAnswer", () => {
  it("strips spacing/punctuation and folds full-width forms", () => {
    expect(normalizeAnswer("你好，世界！")).toBe("你好世界");
    expect(normalizeAnswer("  Nǐ  Hǎo . ")).toBe("nǐhǎo");
    // Full-width Latin/punct fold to half-width before stripping.
    expect(normalizeAnswer("ＡＢＣ！")).toBe("abc");
  });
});

describe("matchesAnswer — principled acceptance (§9,§10)", () => {
  const answer = "谢谢你的帮助"; // "thank you for your help"

  it("accepts the exact answer", () => {
    expect(matchesAnswer("谢谢你的帮助", answer)).toBe(true);
  });

  it("accepts the polite 您 variant of the reported bug", () => {
    // The exact case the audit flagged: 您 (formal you) for 你.
    expect(matchesAnswer("谢谢您的帮助", answer)).toBe(true);
  });

  it("ignores harmless punctuation and spacing", () => {
    expect(matchesAnswer("谢谢你的帮助。", answer)).toBe(true);
    expect(matchesAnswer(" 谢谢 你的 帮助 ", answer)).toBe(true);
  });

  it("rejects a different meaning", () => {
    expect(matchesAnswer("我不需要帮助", answer)).toBe(false);
  });

  it("rejects a completely unrelated answer", () => {
    expect(matchesAnswer("今天天气很好", answer)).toBe(false);
  });

  it("honours explicit author-supplied alternatives", () => {
    expect(matchesAnswer("多谢", answer, ["多谢"])).toBe(true);
  });
});

describe("gradeExercise translate uses the matcher", () => {
  const ex: TranslateExercise = {
    id: "t",
    kind: "translate",
    skill: "production",
    itemRef: { itemType: "sentence", itemId: "s" },
    instruction: "Translate",
    source: "Thank you for your help.",
    direction: "en2zh",
    answer: "谢谢你的帮助",
  };

  it("accepts the 您 variant and rejects a wrong meaning", () => {
    expect(gradeExercise(ex, "谢谢您的帮助").correct).toBe(true);
    const wrong = gradeExercise(ex, "对不起");
    expect(wrong.correct).toBe(false);
    expect(wrong.mistake?.type).toBe("production");
  });
});
