// Primary navigation (§42). `enabled` grows as milestones land so the nav
// always reflects what actually works — no dead links to fake pages (§58).
export interface NavItem {
  href: string;
  label: string;
  enabled: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Home", enabled: true },
  { href: "/learn", label: "Learn", enabled: true },
  { href: "/hanzi", label: "Hanzi", enabled: true },
  { href: "/review", label: "Review", enabled: true },
  { href: "/tones", label: "Tones", enabled: true },
  { href: "/listen", label: "Listen", enabled: true },
  { href: "/speak", label: "Speak", enabled: true },
  { href: "/read", label: "Read", enabled: false },
  { href: "/write", label: "Write", enabled: false },
  { href: "/conversation", label: "Conversation", enabled: true },
  { href: "/progress", label: "Progress", enabled: true },
  { href: "/dictionary", label: "Dictionary", enabled: true },
  { href: "/settings", label: "Settings", enabled: true },
];
