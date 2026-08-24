// AI tutor abstraction (§38, §39). The app talks only to IAITutor; concrete
// providers (AnthropicTutor, MockTutor) are swapped behind it so we are not
// coupled to one AI vendor and can run/test without a key.

export type Difficulty = "beginner" | "intermediate" | "advanced";

export interface ChatTurn {
  role: "learner" | "tutor";
  content: string;
}

export interface TutorReply {
  /** The counterpart's Mandarin reply. */
  reply: string;
  pinyin: string;
  english: string;
  /** Optional gentle hint shown only if the learner is stuck (beginner mode). */
  hint?: string;
}

export interface Correction {
  original: string;
  improved: string;
  explanation: string;
  /** Short slug for mistake attribution, e.g. "aspect_marker", "measure_word". */
  type: string;
}

export interface ConversationFeedback {
  corrections: Correction[];
  newVocabulary: { word: string; pinyin: string; meaning: string }[];
  usefulPhrases: { chinese: string; pinyin: string; english: string }[];
  overallComment: string;
}

export interface GrammarExplanation {
  title: string;
  explanation: string;
  examples: { chinese: string; pinyin: string; english: string }[];
}

export interface ConversationContext {
  title: string;
  systemBrief: string;
  goals: string[];
  difficulty: Difficulty;
  history: ChatTurn[];
  learnerMessage: string;
}

/**
 * The tutor contract (§38). Providers must implement every method; the MVP
 * exercises simulateReply + reviewConversation, but the surface is complete so
 * later milestones (writing correction, listening generation) slot in.
 */
export interface IAITutor {
  readonly name: string;
  /** True for the real LLM; false for the deterministic mock (surfaced in UI). */
  readonly isLive: boolean;

  /** One conversational turn, in role as the scenario counterpart (§18–§21). */
  simulateReply(ctx: ConversationContext): Promise<TutorReply>;

  /** Post-hoc correction of the learner's turns (§20). */
  reviewConversation(
    ctx: Omit<ConversationContext, "learnerMessage">,
  ): Promise<ConversationFeedback>;

  /** Correct a free-form piece of writing (§23). */
  correctWriting(
    text: string,
    difficulty: Difficulty,
  ): Promise<ConversationFeedback>;

  /** Explain a grammar point in plain language (§13, §39). */
  explainGrammar(topic: string): Promise<GrammarExplanation>;
}

// Typed errors so callers/tests can distinguish failure modes (§60).
export class AITutorRefusalError extends Error {
  constructor(message = "The tutor declined to respond.") {
    super(message);
    this.name = "AITutorRefusalError";
  }
}

export class AITutorResponseError extends Error {
  constructor(message = "The tutor returned an unusable response.") {
    super(message);
    this.name = "AITutorResponseError";
  }
}
