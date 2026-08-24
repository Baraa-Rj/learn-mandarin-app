import type {
  ConversationContext,
  ConversationFeedback,
  Difficulty,
  GrammarExplanation,
  IAITutor,
  TutorReply,
} from "./types";

// Deterministic, offline tutor (§38, §39). Not a real model — clearly labeled
// as such in the UI. It keeps the whole conversation loop (and the §57
// mistake→review pipeline) working and testable when no API key is present.

const FOLLOW_UPS: Record<Difficulty, string[]> = {
  beginner: ["好的。你还想说什么？", "很好！请再说一句。"],
  intermediate: ["明白了。那你觉得怎么样？", "不错。可以多说一点吗？"],
  advanced: ["有意思。你能详细解释一下你的看法吗？", "原来如此，那你打算怎么做？"],
};

// A tiny built-in grammar reference so explainGrammar returns real content.
const GRAMMAR: Record<string, GrammarExplanation> = {
  了: {
    title: "了 — completed action / change of state",
    explanation:
      "Placed after a verb, 了 marks that an action is completed. With a quantified object, 了 usually sits right after the verb: 我买了三个苹果.",
    examples: [
      { chinese: "我吃了饭。", pinyin: "Wǒ chīle fàn.", english: "I have eaten." },
      { chinese: "他去了北京。", pinyin: "Tā qùle Běijīng.", english: "He went to Beijing." },
    ],
  },
};

export class MockTutor implements IAITutor {
  readonly name = "MockTutor";
  readonly isLive = false;

  async simulateReply(ctx: ConversationContext): Promise<TutorReply> {
    const pool = FOLLOW_UPS[ctx.difficulty];
    // Deterministic pick based on how many turns have happened.
    const reply = pool[ctx.history.length % pool.length];
    return {
      reply,
      pinyin: "(pinyin unavailable in offline mode)",
      english: "(This is an offline practice reply. Connect an API key for a real tutor.)",
      hint: ctx.difficulty === "beginner" ? ctx.goals[0] : undefined,
    };
  }

  async reviewConversation(
    ctx: Omit<ConversationContext, "learnerMessage">,
  ): Promise<ConversationFeedback> {
    const learnerTurns = ctx.history.filter((t) => t.role === "learner");
    const corrections: ConversationFeedback["corrections"] = [];

    // Verb + object + 了 where 了 sits at the very end (V-O-了) — a common
    // beginner error; the natural form is V-了-O. The object class excludes
    // other verbs so we match the verb adjacent to 了, not an earlier one.
    const vOle = /(买|吃|喝|去|看)([^买吃喝去看]{1,4})了$/;
    for (const turn of learnerTurns) {
      const m = turn.content.match(vOle);
      if (m) {
        corrections.push({
          original: turn.content,
          improved: turn.content.replace(vOle, `$1了$2`),
          explanation:
            "With a quantified/plain object, 了 usually comes right after the verb (V了O), not at the very end.",
          type: "aspect_marker",
        });
        break;
      }
    }

    return {
      corrections,
      newVocabulary: [],
      usefulPhrases: [
        { chinese: "没关系", pinyin: "méi guānxi", english: "no problem" },
      ],
      overallComment:
        corrections.length > 0
          ? "Good effort. Watch where 了 goes when there's an object."
          : "Nice — your sentences were clear. (Offline mode gives limited feedback.)",
    };
  }

  async correctWriting(
    text: string,
    _difficulty: Difficulty,
  ): Promise<ConversationFeedback> {
    void _difficulty;
    return this.reviewConversation({
      title: "writing",
      systemBrief: "",
      goals: [],
      difficulty: "beginner",
      history: [{ role: "learner", content: text }],
    });
  }

  async explainGrammar(topic: string): Promise<GrammarExplanation> {
    return (
      GRAMMAR[topic] ?? {
        title: `Grammar: ${topic}`,
        explanation:
          "Offline mode can't generate a custom explanation. Connect an API key for detailed, verified grammar help.",
        examples: [],
      }
    );
  }
}
