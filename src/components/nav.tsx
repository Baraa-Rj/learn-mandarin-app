"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { NAV_ITEMS } from "@/config/nav";
import { XpBadge } from "@/components/gamification/XpBadge";

export function Nav() {
  const pathname = usePathname();
  const { status, data } = useSession();

  return (
    <header className="border-b border-[var(--border)] bg-[var(--surface)] sticky top-0 z-20">
      <div className="mx-auto max-w-6xl px-4 flex items-center gap-4 h-14">
        <Link href="/" className="font-bold text-[var(--primary)] whitespace-nowrap">
          学 Mandarin
        </Link>
        <nav className="flex-1 overflow-x-auto no-scrollbar">
          <ul className="flex items-center gap-1">
            {NAV_ITEMS.filter((i) => i.href !== "/").map((item) => {
              const active = pathname === item.href;
              const base =
                "px-3 py-1.5 rounded-md text-sm whitespace-nowrap transition-colors";
              if (!item.enabled) {
                return (
                  <li key={item.href}>
                    <span
                      className={`${base} text-[var(--muted)] opacity-50 cursor-not-allowed`}
                      title="Coming in a later milestone"
                    >
                      {item.label}
                    </span>
                  </li>
                );
              }
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`${base} ${
                      active
                        ? "bg-[var(--surface-2)] font-semibold"
                        : "text-[var(--muted)] hover:text-[var(--foreground)]"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="flex items-center gap-2 whitespace-nowrap">
          {status === "authenticated" ? (
            <>
              <XpBadge />
              <Link href="/profile" className="text-sm text-[var(--muted)] hover:text-[var(--foreground)]">
                {data.user?.name || data.user?.email}
              </Link>
              <button className="btn" onClick={() => signOut({ callbackUrl: "/" })}>
                Sign out
              </button>
            </>
          ) : status === "unauthenticated" ? (
            <>
              <Link href="/login" className="btn">
                Log in
              </Link>
              <Link href="/signup" className="btn btn-primary">
                Sign up
              </Link>
            </>
          ) : null}
        </div>
      </div>
    </header>
  );
}
