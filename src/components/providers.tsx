"use client";

import { SessionProvider } from "next-auth/react";
import { SoundProvider } from "@/lib/audio/SoundProvider";
import { GamificationProvider } from "@/components/gamification/GamificationProvider";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <SoundProvider>
        <GamificationProvider>{children}</GamificationProvider>
      </SoundProvider>
    </SessionProvider>
  );
}
