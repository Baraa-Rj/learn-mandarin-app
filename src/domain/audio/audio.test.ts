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

  it("recognizes espeak-ng/speech-dispatcher Mandarin (lang 'cmn') on Linux", () => {
    const voices = [
      { lang: "en-US", name: "English (America)" },
      { lang: "cmn", name: "Chinese (Mandarin)" },
      { lang: "yue", name: "Chinese (Cantonese)" },
    ];
    expect(pickChineseVoice(voices)?.lang).toBe("cmn");
  });

  it("matches by voice name when the lang code is unhelpful", () => {
    const voices = [
      { lang: "", name: "Chinese (Mandarin)+female1" },
      { lang: "en-GB", name: "Daniel" },
    ];
    expect(pickChineseVoice(voices)?.name).toContain("Mandarin");
  });

  it("does not mistake Cantonese/Hakka for Mandarin", () => {
    const voices = [
      { lang: "yue", name: "Chinese (Cantonese)" },
      { lang: "hak", name: "Hakka Chinese" },
    ];
    expect(pickChineseVoice(voices)).toBeNull();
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
