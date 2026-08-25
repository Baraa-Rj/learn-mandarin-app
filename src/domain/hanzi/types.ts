// Client-facing shapes for a hanzi learning session. Pure (no I/O) so both the
// service (which builds them) and the client runner can import them. Answers are
// never included — grading is authoritative on the server.

export interface HanziComponentView {
  comp: string;
  gloss: string;
}

export interface HanziCard {
  id: string;
  hanzi: string;
  pinyin: string;
  tone: number;
  meaning: string;
  radical: string;
  components: HanziComponentView[];
  words: string[];
  strokeCount: number;
}

export type HanziStep =
  | { kind: "study"; char: HanziCard }
  | { kind: "recognize"; charId: string; hanzi: string; pinyin: string; choices: string[] }
  | { kind: "produce"; charId: string; meaning: string; pinyin: string; choices: string[] }
  | {
      kind: "build";
      charId: string;
      hanzi: string;
      meaning: string;
      tokens: string[];
      /** How many components must be selected (helps the UI). */
      count: number;
    };

export interface HanziSession {
  steps: HanziStep[];
  /** Number of distinct characters in this session. */
  characters: number;
}
