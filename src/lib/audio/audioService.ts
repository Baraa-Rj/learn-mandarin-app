// AudioService — the single owner of all sound in the app. One instance, shared
// by every component, so there is no per-component voice loading, no overlapping
// speech, and one place to stop everything on navigation.
//
// Fixes the audited bugs:
//  * Orphaned audio after navigation  -> stopAll() called on route change.
//  * Overlap / double-play            -> speak() always cancels the previous first.
//  * Dropped utterances on rapid taps -> resume() guard + tracked current utterance.
//  * Duplicated voice loading         -> voices loaded once here.
//  * Global mute                      -> every play checks the live settings gates.
//  * Resource leaks                   -> lazy single AudioContext; utterances released.

import {
  DEFAULT_LANG,
  pickChineseVoice,
  RATE_VALUE,
  type PlaybackRate,
} from "@/domain/audio/types";
import { SFX, type SfxName } from "@/domain/audio/sfx";
import {
  DEFAULT_SOUND_SETTINGS,
  sfxEnabled,
  speechEnabled,
  type SoundSettings,
} from "./settings";

type Listener = () => void;

class AudioService {
  private settings: SoundSettings = DEFAULT_SOUND_SETTINGS;
  private voice: SpeechSynthesisVoice | null = null;
  private voicesLoaded = false;
  private supported = false;
  private speaking = false;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private audioCtx: AudioContext | null = null;
  private listeners = new Set<Listener>();
  private initialized = false;

  /** Called once from the client provider after mount. Safe to call repeatedly. */
  init(): void {
    if (this.initialized || typeof window === "undefined") return;
    this.initialized = true;
    if ("speechSynthesis" in window) {
      this.supported = true;
      this.loadVoices();
      window.speechSynthesis.addEventListener("voiceschanged", this.loadVoices);
    }
    this.emit();
  }

  private loadVoices = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const voices = window.speechSynthesis.getVoices();
    if (voices.length === 0) return;
    this.voice = pickChineseVoice(voices);
    this.voicesLoaded = true;
    this.emit();
  };

  // ---- settings ----
  configure(settings: SoundSettings): void {
    this.settings = settings;
    // If the user just muted, silence anything mid-flight immediately.
    if (!settings.master || !settings.speech) this.stopSpeech();
  }

  // ---- subscription (so hooks re-render on voice/speaking changes) ----
  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
  private emit() {
    for (const fn of this.listeners) fn();
  }

  getState() {
    return {
      supported: this.supported,
      hasChineseVoice: this.supported && this.voice !== null,
      voicesLoaded: this.voicesLoaded,
      speaking: this.speaking,
    };
  }

  // ---- speech (learning/pronunciation TTS) ----
  speak(text: string, rate: PlaybackRate = "normal"): Promise<void> {
    return new Promise<void>((resolve) => {
      if (
        typeof window === "undefined" ||
        !("speechSynthesis" in window) ||
        !text ||
        !speechEnabled(this.settings)
      ) {
        resolve();
        return;
      }
      const synth = window.speechSynthesis;
      // Cancel anything in flight so sounds never overlap or stack up on rapid taps.
      synth.cancel();

      const u = new SpeechSynthesisUtterance(text);
      u.lang = this.voice?.lang ?? DEFAULT_LANG;
      if (this.voice) u.voice = this.voice;
      u.rate = RATE_VALUE[rate];
      u.volume = this.settings.volume;

      const finish = () => {
        if (this.currentUtterance === u) {
          this.currentUtterance = null;
          this.speaking = false;
          this.emit();
        }
        resolve();
      };
      u.onend = finish;
      u.onerror = finish;

      this.currentUtterance = u;
      this.speaking = true;
      this.emit();
      synth.speak(u);
      // Chrome sometimes leaves the queue paused after a cancel(); nudge it.
      try {
        synth.resume();
      } catch {
        /* no-op */
      }
    });
  }

  stopSpeech(): void {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    this.currentUtterance = null;
    window.speechSynthesis.cancel();
    if (this.speaking) {
      this.speaking = false;
      this.emit();
    }
  }

  // ---- SFX (WebAudio synthesis, no asset files) ----
  private ctx(): AudioContext | null {
    if (typeof window === "undefined") return null;
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctor) return null;
    if (!this.audioCtx) this.audioCtx = new Ctor();
    // Autoplay policies suspend the context until a user gesture; resume on demand.
    if (this.audioCtx.state === "suspended") void this.audioCtx.resume();
    return this.audioCtx;
  }

  playSfx(name: SfxName): void {
    if (!sfxEnabled(this.settings)) return;
    const ctx = this.ctx();
    if (!ctx) return;
    const spec = SFX[name];
    const now = ctx.currentTime;
    const master = this.settings.volume;
    for (const tone of spec.tones) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = tone.type;
      osc.frequency.value = tone.freq;
      const start = now + tone.start;
      const end = start + tone.duration;
      const peak = tone.gain * master;
      // Short attack + exponential release = a clean blip with no click.
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(end + 0.02);
      // Release nodes when done so they don't accumulate.
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
    }
  }

  /** Stop every sound. Called on route change and on hard mute. */
  stopAll(): void {
    this.stopSpeech();
    // Scheduled SFX are <0.6s and self-releasing; suspending the context would
    // add resume latency on the next tap, so we let them finish naturally.
  }
}

// Module-level singleton (survives client-side navigation; one per tab).
export const audioService = new AudioService();
