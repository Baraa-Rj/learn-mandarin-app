# AI Integration

The app is not coupled to any AI vendor. All AI goes through the `IAITutor`
interface (`src/ai/types.ts`); concrete providers sit behind it.

## Interface (§38)

```ts
interface IAITutor {
  name: string;
  isLive: boolean;                 // surfaced in the UI
  simulateReply(ctx): TutorReply;          // one in-character conversation turn
  reviewConversation(ctx): ConversationFeedback;  // post-hoc corrections
  correctWriting(text, difficulty): ConversationFeedback;
  explainGrammar(topic): GrammarExplanation;
}
```

## Providers

- **AnthropicTutor** (`src/ai/anthropic.ts`) — the default when
  `ANTHROPIC_API_KEY` is set. Uses `@anthropic-ai/sdk`, model **`claude-opus-4-8`**,
  **structured outputs** via `output_config.format` (json_schema) + zod validation,
  and **adaptive thinking** for the analytical calls (review/correct/explain). The
  SDK `create` call is dependency-injected so it can be unit-tested with a mock.
- **MockTutor** (`src/ai/mock.ts`) — deterministic, offline. Used in tests and as
  the automatic fallback when no key is present. Keeps the whole conversation +
  mistake→review loop working without a key. Clearly labeled "offline mode" in the
  UI.

`getTutor()` (`src/ai/index.ts`) selects the provider by env.

## Safety against bad language teaching (§39)

The live tutor's system prompts instruct it to correct **only genuine errors**,
prioritize meaning, cap corrections (≤4) so the learner isn't overwhelmed,
distinguish standard Mandarin from slang, and **say when it is uncertain rather
than invent grammar**. Observed: it correctly declined to "fix" valid Mandarin and
flagged a real measure-word error (`我有两苹果` → `我有两个苹果`).

## Error handling (§60)

`parseJson` maps API outcomes to typed errors:
`AITutorRefusalError` (safety refusal), `AITutorResponseError` (empty / malformed
JSON / failed schema validation). Transport failures (timeout, 429) propagate.
Routes translate these to 422/502/503 with friendly messages. Unit tests cover
every branch against a mocked SDK — no live paid calls in the test suite.

## Cost / latency notes

Conversation replies run without thinking (fast); review/correction/explanation
use adaptive thinking. Swap the model string in `src/ai/anthropic.ts` if you want
a cheaper tier (e.g. `claude-haiku-4-5`).
