import { describe, expect, it } from "vitest";
import { SFX, soundDuration, type SfxName } from "./sfx";

const NAMES: SfxName[] = [
  "correct",
  "wrong",
  "complete",
  "levelUp",
  "achievement",
  "xp",
  "goal",
  "tap",
];

describe("SFX specs", () => {
  it("defines every named sound with at least one tone", () => {
    for (const name of NAMES) {
      expect(SFX[name].tones.length).toBeGreaterThan(0);
    }
  });

  it("has physically valid, non-jarring tones", () => {
    for (const name of NAMES) {
      for (const tone of SFX[name].tones) {
        expect(tone.freq).toBeGreaterThan(0);
        expect(tone.duration).toBeGreaterThan(0);
        expect(tone.start).toBeGreaterThanOrEqual(0);
        expect(tone.gain).toBeGreaterThan(0);
        expect(tone.gain).toBeLessThanOrEqual(0.25); // restrained volume
      }
    }
  });

  it("keeps every effect short so it never blocks the interaction", () => {
    for (const name of NAMES) {
      expect(soundDuration(SFX[name])).toBeLessThanOrEqual(0.6);
    }
  });

  it("makes level-up the most prominent (peak gain) of the feedback sounds", () => {
    const peak = (n: SfxName) => Math.max(...SFX[n].tones.map((t) => t.gain));
    expect(peak("levelUp")).toBeGreaterThanOrEqual(peak("correct"));
    expect(peak("tap")).toBeLessThan(peak("correct"));
  });
});
