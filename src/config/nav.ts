// Primary navigation (§42). `enabled` grows as milestones land so the nav
// always reflects what actually works — no dead links to fake pages (§58).
export interface NavItem {
  href: string;
  label: string;
  enabled: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Home", enabled: true },
  { href: "/learn", label: "Learn", enabled: false },
  { href: "/review", label: "Review", enabled: false },
  { href: "/listen", label: "Listen", enabled: false },
  { href: "/speak", label: "Speak", enabled: false },
  { href: "/read", label: "Read", enabled: false },
  { href: "/write", label: "Write", enabled: false },
  { href: "/conversation", label: "Conversation", enabled: false },
  { href: "/progress", label: "Progress", enabled: false },
  { href: "/dictionary", label: "Dictionary", enabled: false },
  { href: "/settings", label: "Settings", enabled: false },
];
