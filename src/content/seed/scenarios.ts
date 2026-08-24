import type { SeedScenario } from "../types";

// Conversation scenarios (§19). Includes the business/trade supplier scenario
// that proves the §55–§56 pathway end-to-end. systemBrief drives the AI tutor.
export const SCENARIOS: SeedScenario[] = [
  {
    slug: "self-introduction",
    title: "Introducing yourself",
    track: "everyday",
    level: 1,
    description:
      "Meet someone for the first time: exchange names, nationality, and what you do.",
    systemBrief:
      "You are a friendly Mandarin speaker meeting the learner for the first time at a language exchange. Keep vocabulary simple (HSK 1–2), speak in short sentences, and ask about their name, where they are from, and what they do. Encourage them warmly.",
    goals: [
      "Say hello and give your name",
      "Say your nationality",
      "Say what you do (student / your job)",
      "Ask the other person a question",
    ],
    starterSimplified: "你好！我叫小美。你叫什么名字？",
    starterPinyin: "Nǐ hǎo! Wǒ jiào Xiǎoměi. Nǐ jiào shénme míngzi?",
    starterEnglish: "Hi! My name is Xiaomei. What's your name?",
  },
  {
    slug: "order-food",
    title: "Ordering food at a restaurant",
    track: "everyday",
    level: 2,
    description:
      "Order a drink and a dish, ask what's good, and ask for the bill.",
    systemBrief:
      "You are a restaurant server in China. Greet the learner, take their order, recommend a dish if asked, tell them the price, and handle a simple request for the bill. Use natural but simple service Mandarin.",
    goals: [
      "Order a drink",
      "Order at least one dish",
      "Ask a question (recommendation or price)",
      "Ask for the bill",
    ],
    starterSimplified: "欢迎光临！请问您想吃点儿什么？",
    starterPinyin: "Huānyíng guānglín! Qǐngwèn nín xiǎng chī diǎnr shénme?",
    starterEnglish: "Welcome! What would you like to eat?",
  },
  {
    slug: "supplier-negotiation",
    title: "Negotiating with a supplier (business)",
    track: "business",
    level: 3,
    description:
      "You want to buy 500 units from a Chinese supplier. Introduce yourself, ask about availability and the wholesale price, negotiate, and ask about minimum order quantity, shipping, and payment.",
    systemBrief:
      "You are the sales manager of a Chinese manufacturing company (供应商). The learner is a foreign buyer who wants to purchase 500 units of a product. Role-play the supplier: greet them professionally, answer questions about availability, quote a wholesale price (e.g. around 25 元 per unit), be open to modest negotiation, state a minimum order quantity, and discuss shipping (发货) and payment (付款). Keep the Mandarin professional but not overly difficult. Stay in role as the supplier.",
    goals: [
      "Introduce yourself and your company",
      "Ask about product availability",
      "Ask for the wholesale price (批发价)",
      "Negotiate the price",
      "Ask about minimum order quantity (最小订单量)",
      "Ask about shipping (发货)",
      "Ask about payment (付款方式)",
      "Confirm or decline the order",
    ],
    starterSimplified: "您好！欢迎联系我们。请问您对哪款产品感兴趣？",
    starterPinyin: "Nín hǎo! Huānyíng liánxì wǒmen. Qǐngwèn nín duì nǎ kuǎn chǎnpǐn gǎn xìngqù?",
    starterEnglish: "Hello! Thanks for reaching out. Which product are you interested in?",
  },
];
