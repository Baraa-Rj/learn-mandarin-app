import { AnthropicTutor } from "./anthropic";
import { MockTutor } from "./mock";
import type { IAITutor } from "./types";

export * from "./types";

/**
 * Choose the tutor provider at runtime (§38). If ANTHROPIC_API_KEY is set we use
 * the real model; otherwise we fall back to the deterministic MockTutor and the
 * UI says so. This keeps the app runnable and testable without a key while the
 * live provider is the default when configured.
 */
export function getTutor(): IAITutor {
  if (process.env.ANTHROPIC_API_KEY) {
    return new AnthropicTutor();
  }
  return new MockTutor();
}
