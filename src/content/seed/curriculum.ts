// Curriculum structure (§4,§62). References content by natural keys; the seed
// loader resolves these to IDs and builds ordered LessonItems. Practical
// progression, using HSK as a reference not a straitjacket.

export interface LessonSpec {
  slug: string;
  title: string;
  summary: string;
  kind: "foundation" | "vocab" | "grammar" | "listening" | "reading" | "conversation";
  vocab?: string[]; // Vocabulary.simplified
  characters?: string[]; // Character.hanzi
  grammar?: string[]; // GrammarPoint.slug
  listening?: string[]; // ListeningExercise.slug
  foundation?: "pinyin"; // structured foundation content key
}

export interface LevelSpec {
  slug: string;
  title: string;
  stage: number;
  lessons: LessonSpec[];
}

export const COURSE = {
  slug: "core",
  title: "Mandarin: Foundations to Fluency",
  description:
    "A practical progression from pinyin and tones to everyday and business Mandarin.",
};

export const LEVELS: LevelSpec[] = [
  {
    slug: "stage-0-foundations",
    title: "Stage 0 — Foundations",
    stage: 0,
    lessons: [
      {
        slug: "pinyin-and-tones",
        title: "Pinyin & the four tones",
        summary: "How Mandarin sounds work: initials, finals, and tones.",
        kind: "foundation",
        foundation: "pinyin",
        characters: ["我", "你", "好", "是", "不"],
      },
      {
        slug: "tone-discrimination",
        title: "Hearing the tones",
        summary: "Distinguish mā / má / mǎ / mà and other minimal pairs.",
        kind: "listening",
        listening: ["tone-ma-1", "tone-ma-3", "tone-ma-4", "pair-buy-sell", "word-shui"],
      },
    ],
  },
  {
    slug: "stage-1-beginner",
    title: "Stage 1 — Everyday Beginner",
    stage: 1,
    lessons: [
      {
        slug: "greetings",
        title: "Greetings & politeness",
        summary: "Say hello, thanks, sorry, and ask politely.",
        kind: "vocab",
        vocab: ["你好", "谢谢", "再见", "请问", "对不起", "没关系"],
        characters: ["好", "谢"],
        grammar: ["ma-question"],
      },
      {
        slug: "self-and-others",
        title: "You, me & others",
        summary: "Pronouns, names, and identifying people with 是.",
        kind: "vocab",
        vocab: ["我", "你", "他", "她", "我们", "学生", "老师", "朋友", "名字", "中国", "中文"],
        characters: ["我", "你", "他", "她", "们", "人", "中", "国"],
        grammar: ["shi-noun", "de-possession"],
      },
      {
        slug: "family-and-people",
        title: "Family & people",
        summary: "Introduce your family, ages, jobs, and getting to know people.",
        kind: "vocab",
        vocab: ["爸爸", "妈妈", "哥哥", "姐姐", "弟弟", "妹妹", "儿子", "女儿", "家人", "大家", "医生", "大学", "岁", "叫", "认识", "高兴"],
        characters: ["爸", "妈", "哥", "姐", "弟", "妹", "儿", "女", "子", "岁", "叫", "医", "认", "识", "高", "兴"],
        grammar: ["de-possession"],
      },
      {
        slug: "describing",
        title: "Describing things",
        summary: "Adjectives with 很, plus 也 and 都; negation with 不.",
        kind: "grammar",
        vocab: ["很", "也", "都", "忙", "好吃", "不"],
        grammar: ["hen-adjective", "bu-negation"],
      },
      {
        slug: "food-and-drink",
        title: "Food & drink",
        summary: "Eat, drink, and order simple things.",
        kind: "vocab",
        vocab: ["吃", "喝", "吃饭", "茶", "水", "菜", "苹果", "喜欢"],
        characters: ["吃", "喝", "饭", "水"],
        grammar: ["measure-words"],
        listening: ["sent-he-shui", "dia-order-water"],
      },
      {
        slug: "shopping-and-money",
        title: "Shopping & money",
        summary: "Buy, sell, prices, and haggling.",
        kind: "vocab",
        vocab: ["买", "卖", "东西", "商店", "多少", "钱", "贵", "便宜", "块", "一", "二", "三"],
        characters: ["买", "卖", "钱", "多", "少"],
        grammar: ["duoshao-qian"],
        listening: ["sent-duoshao-qian", "dia-price"],
      },
      {
        slug: "time-and-actions",
        title: "Time & actions",
        summary: "Today/tomorrow, coming and going, wanting and being able.",
        kind: "vocab",
        vocab: ["今天", "明天", "昨天", "现在", "去", "来", "想", "要", "会", "能", "没有", "有"],
        characters: ["今", "天", "明", "昨", "去", "来"],
        grammar: ["le-completion", "zai-location", "mei-you-negation"],
        listening: ["sent-jintian-mang"],
      },
    ],
  },
  {
    slug: "stage-2-practical",
    title: "Stage 2 — Work & Trade",
    stage: 2,
    lessons: [
      {
        slug: "work-and-business",
        title: "Work & business basics",
        summary: "Talk about your job, companies, and trade essentials.",
        kind: "vocab",
        vocab: ["工作", "公司", "供应商", "订单", "质量", "发货", "付款", "价格"],
        characters: ["家"],
      },
    ],
  },
];
