import { describe, expect, it } from "vitest";
import { CHARACTERS } from "./characters";
import { VOCABULARY } from "./vocabulary";
import { GRAMMAR } from "./grammar";
import { LISTENING } from "./listening";
import { SCENARIOS } from "./scenarios";
import { LEVELS } from "./curriculum";
import {
  checkVocabulary,
  checkCharacters,
  checkCharacterCoverage,
} from "../validate";

describe("vocabulary seed integrity", () => {
  it("every word has pinyin, definition and at least one example (§10)", () => {
    for (const v of VOCABULARY) {
      expect(v.pinyin, v.simplified).toBeTruthy();
      expect(v.definition, v.simplified).toBeTruthy();
      expect(v.examples.length, `${v.simplified} examples`).toBeGreaterThan(0);
      for (const ex of v.examples) {
        expect(ex.pinyin, `${v.simplified} example pinyin`).toBeTruthy();
        expect(ex.english, `${v.simplified} example english`).toBeTruthy();
      }
    }
  });

  it("simplified words are unique", () => {
    const set = new Set(VOCABULARY.map((v) => v.simplified));
    expect(set.size).toBe(VOCABULARY.length);
  });

});

// Connective-tissue validators (Phase 3 readiness). These share their logic with
// the standalone `pnpm content:check` script via src/content/validate.ts, so the
// same rules gate both the test suite and fast author-time feedback.
describe("content connective tissue (§ Phase 3 readiness)", () => {
  it("every word: tonePattern matches char count, pinyin marks agree, has a self-example", () => {
    // A rich message per failure (word + reason) instead of a bare boolean.
    expect(checkVocabulary()).toEqual([]);
  });

  it("every character row is well-formed", () => {
    expect(checkCharacters()).toEqual([]);
  });

  it("no word references an undefined, non-allowlisted component character", () => {
    expect(checkCharacterCoverage().errors).toEqual([]);
  });
});

describe("character seed integrity (§8)", () => {
  it("every character has stroke data, radical and meaning", () => {
    for (const c of CHARACTERS) {
      expect(c.strokeCount, c.hanzi).toBeGreaterThan(0);
      expect(c.radical, c.hanzi).toBeTruthy();
      expect(c.meaning, c.hanzi).toBeTruthy();
      expect([...c.hanzi].length, `${c.hanzi} is single char`).toBe(1);
    }
  });

  it("hanzi are unique", () => {
    const set = new Set(CHARACTERS.map((c) => c.hanzi));
    expect(set.size).toBe(CHARACTERS.length);
  });
});

describe("grammar seed integrity (§13)", () => {
  it("every grammar point has explanation + examples", () => {
    for (const g of GRAMMAR) {
      expect(g.explanation.length, g.slug).toBeGreaterThan(20);
      expect(g.examples.length, g.slug).toBeGreaterThan(0);
    }
  });
});

describe("listening seed integrity (§15)", () => {
  it("the answer is one of the choices (except free-typing)", () => {
    for (const l of LISTENING) {
      if (l.type === "type_what_you_heard") {
        expect(l.choices.length).toBe(0);
      } else {
        expect(l.choices, l.slug).toContain(l.answer);
      }
    }
  });

  it("levels are within 1..6", () => {
    for (const l of LISTENING) {
      expect(l.level).toBeGreaterThanOrEqual(1);
      expect(l.level).toBeLessThanOrEqual(6);
    }
  });
});

describe("scenario seed integrity (§19)", () => {
  it("includes a business/trade supplier scenario (§55,§56)", () => {
    const business = SCENARIOS.filter((s) => s.track === "business");
    expect(business.length).toBeGreaterThan(0);
    expect(SCENARIOS.some((s) => s.slug === "supplier-negotiation")).toBe(true);
  });

  it("every scenario has a systemBrief and goals", () => {
    for (const s of SCENARIOS) {
      expect(s.systemBrief.length, s.slug).toBeGreaterThan(20);
      expect(s.goals.length, s.slug).toBeGreaterThan(0);
    }
  });
});

describe("curriculum references resolve to seed content", () => {
  const vocab = new Set(VOCABULARY.map((v) => v.simplified));
  const chars = new Set(CHARACTERS.map((c) => c.hanzi));
  const grammar = new Set(GRAMMAR.map((g) => g.slug));
  const listening = new Set(LISTENING.map((l) => l.slug));

  it("no lesson references a missing item", () => {
    for (const lv of LEVELS) {
      for (const ls of lv.lessons) {
        for (const w of ls.vocab ?? []) expect(vocab.has(w), `${ls.slug} vocab ${w}`).toBe(true);
        for (const h of ls.characters ?? []) expect(chars.has(h), `${ls.slug} char ${h}`).toBe(true);
        for (const g of ls.grammar ?? []) expect(grammar.has(g), `${ls.slug} grammar ${g}`).toBe(true);
        for (const l of ls.listening ?? []) expect(listening.has(l), `${ls.slug} listening ${l}`).toBe(true);
      }
    }
  });
});
