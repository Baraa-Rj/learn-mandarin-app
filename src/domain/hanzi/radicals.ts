// Glosses for common radicals / character components that are NOT themselves
// standalone entries in our Character table (e.g. 亻, 讠, 宀). The service merges
// these with meanings looked up from the Character table for components that ARE
// full characters (女, 子, 口, …), so decomposition can show a meaning for each
// piece. Curated, honest, and small — covers the components used by the seed.

export const COMPONENT_GLOSS: Record<string, string> = {
  "亻": "person (radical)",
  "讠": "speech / words (radical)",
  "宀": "roof",
  "钅": "metal (radical)",
  "彳": "step / go",
  "囗": "enclosure",
  "冖": "cover",
  "饣": "food (radical)",
  "扌": "hand (radical)",
  "氵": "water (radical)",
  "忄": "heart (radical)",
  "艹": "grass / plant (radical)",
  "纟": "silk / thread (radical)",
  "犭": "animal (radical)",
  "阝": "mound / place (radical)",
  "⺍": "small (top)",
  "爫": "claw / hand (top)",
  "𠂇": "hand (component)",
  "𠂉": "hand / cliff (component)",
  "乛": "hooked stroke",
  "丿": "slash stroke",
  "卜": "divination",
  "厶": "private / cocoon",
  "戈": "halberd / spear",
  "尔": "you (archaic)",
  "也": "also / too",
  "门": "door / gate",
  "正": "upright / correct",
  "玉": "jade",
  "兑": "exchange / cash",
  "吾": "I (archaic)",
  "夕": "evening",
  "乍": "abrupt / first",
  "干": "dry / shield",
  "米": "rice",
  "乞": "beg",
  "曷": "why / how (phonetic)",
  "反": "reverse / turn",
  "头": "head",
  "戋": "small / tiny (phonetic)",
  "豕": "pig",
  "相": "mutual / appearance",
  "云": "cloud / say",
  "艮": "stopping / seventh trigram",
  "身": "body",
  "寸": "inch / rule",
  "友": "friend",
  "土": "earth / soil",
};

/** Component gloss from the curated map (may be empty if unknown here). */
export function radicalGloss(component: string): string {
  return COMPONENT_GLOSS[component] ?? "";
}
