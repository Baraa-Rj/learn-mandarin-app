import type { SeedGrammarPoint } from "../types";

// 10 core grammar points, each with explanation + examples (§13). Recognition
// and production exercises are generated from these by the exercise engine (M6).
export const GRAMMAR: SeedGrammarPoint[] = [
  {
    slug: "shi-noun",
    title: "是 — linking two nouns (A 是 B)",
    summary: "Use 是 (shì) to say 'A is B' when B is a noun. Do NOT use 是 before an adjective.",
    explanation:
      "是 links a subject to a **noun** that identifies or categorizes it: `Subject + 是 + Noun`.\n\n- 我**是**学生。 (I am a student.)\n\nCommon beginner mistake: using 是 with an adjective. For adjectives use 很 instead — 我**很**忙, not ~~我是忙~~.",
    structure: "Subject + 是 + Noun",
    level: 1,
    examples: [
      { simplified: "我是老师。", pinyin: "Wǒ shì lǎoshī.", english: "I am a teacher." },
      { simplified: "他是我的朋友。", pinyin: "Tā shì wǒ de péngyou.", english: "He is my friend." },
    ],
  },
  {
    slug: "hen-adjective",
    title: "很 + adjective (predicative adjectives)",
    summary: "Chinese adjectives act as verbs; they usually take 很 (hěn) and no 是.",
    explanation:
      "With an adjective predicate, the pattern is `Subject + 很 + Adjective`. Here 很 is often just a link, not strongly 'very'.\n\n- 今天**很**热。 (Today is hot.)\n\nDropping 很 can sound like a comparison or incomplete sentence, so beginners should include it.",
    structure: "Subject + 很 + Adjective",
    level: 1,
    examples: [
      { simplified: "我今天很忙。", pinyin: "Wǒ jīntiān hěn máng.", english: "I'm very busy today." },
      { simplified: "中国菜很好吃。", pinyin: "Zhōngguó cài hěn hǎochī.", english: "Chinese food is delicious." },
    ],
  },
  {
    slug: "ma-question",
    title: "吗 — yes/no questions",
    summary: "Add 吗 (ma) to the end of a statement to make a yes/no question.",
    explanation:
      "Take a statement and append 吗 to ask a yes/no question — word order does not change.\n\n- 你是学生。→ 你是学生**吗**？ (Are you a student?)",
    structure: "Statement + 吗 ?",
    level: 1,
    examples: [
      { simplified: "你好吗？", pinyin: "Nǐ hǎo ma?", english: "How are you?" },
      { simplified: "你喜欢中国菜吗？", pinyin: "Nǐ xǐhuan Zhōngguó cài ma?", english: "Do you like Chinese food?" },
    ],
  },
  {
    slug: "bu-negation",
    title: "不 — negation (present/future/habitual)",
    summary: "不 (bù) negates verbs and adjectives for present, future, and habitual situations.",
    explanation:
      "Place 不 before the verb or adjective: `Subject + 不 + Verb/Adj`.\n\n- 我**不**喝咖啡。 (I don't drink coffee.)\n\nNote the tone change: 不 is 4th tone but becomes 2nd tone before another 4th tone — 不(bú)是.",
    structure: "Subject + 不 + Verb/Adjective",
    level: 1,
    examples: [
      { simplified: "我不是老师。", pinyin: "Wǒ bù shì lǎoshī.", english: "I am not a teacher." },
      { simplified: "他不喜欢喝茶。", pinyin: "Tā bù xǐhuan hē chá.", english: "He doesn't like drinking tea." },
    ],
  },
  {
    slug: "mei-you-negation",
    title: "没(有) — negating 有 and past actions",
    summary: "Use 没(有) to negate 有 and to say an action did NOT happen. Never ~~不有~~.",
    explanation:
      "有 is always negated with 没, never 不: 我**没有**钱.\n\n没(有) also negates completed actions in the past: 我昨天**没**去。 (I didn't go yesterday.)",
    structure: "Subject + 没(有) + Verb",
    level: 1,
    examples: [
      { simplified: "我没有时间。", pinyin: "Wǒ méiyǒu shíjiān.", english: "I don't have time." },
      { simplified: "他昨天没来。", pinyin: "Tā zuótiān méi lái.", english: "He didn't come yesterday." },
    ],
  },
  {
    slug: "de-possession",
    title: "的 — possession and modification",
    summary: "的 (de) links a modifier to a noun, including possession (like 's).",
    explanation:
      "`Modifier + 的 + Noun`: 我**的**书 (my book), 老师**的**名字 (the teacher's name).\n\nFor close relationships/pronouns 的 is often dropped: 我妈妈 (my mom).",
    structure: "Modifier + 的 + Noun",
    level: 1,
    examples: [
      { simplified: "这是我的书。", pinyin: "Zhè shì wǒ de shū.", english: "This is my book." },
      { simplified: "他是我的中文老师。", pinyin: "Tā shì wǒ de Zhōngwén lǎoshī.", english: "He is my Chinese teacher." },
    ],
  },
  {
    slug: "le-completion",
    title: "了 — completed action / change of state",
    summary: "了 (le) after a verb marks a completed action; at sentence end it can mark a new situation.",
    explanation:
      "Verb + 了 signals the action is completed: 我**买了**一本书。 (I bought a book.)\n\nWith an object and quantity, 了 typically comes right after the verb: 我昨天去商店买**了**东西。 A common learner error is placing 了 only at the very end when a quantified object is present.",
    structure: "Subject + Verb + 了 + (Object)",
    level: 2,
    examples: [
      { simplified: "我昨天去了北京。", pinyin: "Wǒ zuótiān qùle Běijīng.", english: "I went to Beijing yesterday." },
      { simplified: "他吃了三个苹果。", pinyin: "Tā chīle sān gè píngguǒ.", english: "He ate three apples." },
    ],
  },
  {
    slug: "measure-words",
    title: "Measure words (个, 本, 杯 …)",
    summary: "A measure word goes between a number/这/那 and a noun. The default is 个 (gè).",
    explanation:
      "`Number/这/那 + Measure Word + Noun`: 一**个**人, 两**本**书, 三**杯**水.\n\nYou cannot say ~~一人~~ or ~~这书~~ — a measure word is required. 个 is the safe default when unsure.",
    structure: "Number + Measure Word + Noun",
    level: 1,
    examples: [
      { simplified: "我要两个苹果。", pinyin: "Wǒ yào liǎng gè píngguǒ.", english: "I want two apples." },
      { simplified: "这本书很好。", pinyin: "Zhè běn shū hěn hǎo.", english: "This book is very good." },
    ],
  },
  {
    slug: "zai-location",
    title: "在 — location and ongoing action",
    summary: "在 (zài) marks where something is, and before a verb marks an action in progress.",
    explanation:
      "Location: `Subject + 在 + Place`: 我**在**家。 (I'm at home.)\n\nOngoing action: `Subject + 在 + Verb`: 我**在**学中文。 (I'm studying Chinese.)",
    structure: "Subject + 在 + Place / Verb",
    level: 1,
    examples: [
      { simplified: "商店在那边。", pinyin: "Shāngdiàn zài nàbiān.", english: "The shop is over there." },
      { simplified: "我在学中文。", pinyin: "Wǒ zài xué Zhōngwén.", english: "I am learning Chinese." },
    ],
  },
  {
    slug: "duoshao-qian",
    title: "多少钱 — asking prices",
    summary: "多少钱 (duōshao qián) asks 'how much money?'. 几 is for small expected numbers.",
    explanation:
      "Ask a price with `(Noun) + 多少钱?`: 这个**多少钱**？\n\nUse 几 (jǐ) + measure word for small counts you expect to be under ~10: 你要**几**个？ (How many do you want?)",
    structure: "Noun + 多少钱 ?",
    level: 1,
    examples: [
      { simplified: "这个多少钱？", pinyin: "Zhège duōshao qián?", english: "How much is this?" },
      { simplified: "一斤苹果多少钱？", pinyin: "Yì jīn píngguǒ duōshao qián?", english: "How much for half a kilo of apples?" },
    ],
  },
];
