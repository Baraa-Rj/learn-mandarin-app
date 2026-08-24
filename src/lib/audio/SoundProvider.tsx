"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import { audioService } from "./audioService";
import {
  DEFAULT_SOUND_SETTINGS,
  loadSoundSettings,
  saveSoundSettings,
  type SoundSettings,
} from "./settings";

interface SoundContextValue {
  settings: SoundSettings;
  update: (patch: Partial<SoundSettings>) => void;
  /** True once settings have been hydrated from localStorage (avoids a flash). */
  ready: boolean;
}

const SoundContext = createContext<SoundContextValue | null>(null);

export function SoundProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<SoundSettings>(DEFAULT_SOUND_SETTINGS);
  const [ready, setReady] = useState(false);
  const pathname = usePathname();

  // Hydrate from storage + boot the audio service once. localStorage is
  // unavailable during SSR, so this one-time sync-on-mount is intentional.
  useEffect(() => {
    const loaded = loadSoundSettings();
    audioService.init();
    audioService.configure(loaded);
    /* eslint-disable react-hooks/set-state-in-effect */
    setSettings(loaded);
    setReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  // Keep the service's live gates in sync and persist every change.
  useEffect(() => {
    if (!ready) return;
    audioService.configure(settings);
    saveSoundSettings(settings);
  }, [settings, ready]);

  // Stop all audio whenever the route changes — no orphaned speech across screens.
  const firstPath = useRef(true);
  useEffect(() => {
    if (firstPath.current) {
      firstPath.current = false;
      return;
    }
    audioService.stopAll();
  }, [pathname]);

  const update = useCallback((patch: Partial<SoundSettings>) => {
    setSettings((s) => ({ ...s, ...patch }));
  }, []);

  const value = useMemo(() => ({ settings, update, ready }), [settings, update, ready]);
  return <SoundContext.Provider value={value}>{children}</SoundContext.Provider>;
}

export function useSoundSettings(): SoundContextValue {
  const ctx = useContext(SoundContext);
  if (!ctx) {
    // Defensive default so a stray consumer outside the provider doesn't crash.
    return { settings: DEFAULT_SOUND_SETTINGS, update: () => {}, ready: false };
  }
  return ctx;
}
