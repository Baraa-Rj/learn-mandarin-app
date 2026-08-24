import { describe, expect, it } from "vitest";
import { pickChineseVoice, RATE_VALUE } from "./types";

describe("pickChineseVoice", () => {
  it("prefers an exact zh-CN voice", () => {
    const voices = [
      { lang: "en-US", name: "Alex" },
      { lang: "zh-TW", name: "Mei" },
      { lang: "zh-CN", name: "Ting" },
    ];
    expect(pickChineseVoice(voices)?.name).toBe("Ting");
  });

  it("falls back to any Chinese voice", () => {
    const voices = [
      { lang: "en-US", name: "Alex" },
      { lang: "zh_HK", name: "Sin" },
    ];
    expect(pickChineseVoice(voices)?.name).toBe("Sin");
  });

  it("returns null when no Chinese voice exists", () => {
    expect(pickChineseVoice([{ lang: "en-US", name: "Alex" }])).toBeNull();
    expect(pickChineseVoice([])).toBeNull();
  });
});

describe("RATE_VALUE", () => {
  it("slow is meaningfully slower than normal", () => {
    expect(RATE_VALUE.slow).toBeLessThan(RATE_VALUE.normal);
  });
});
