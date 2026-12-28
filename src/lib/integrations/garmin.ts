import type { ProgramPushInput, PushResult } from "./types";

// Deliberately NOT implemented yet. Garmin's Training API (the write path
// that can push a structured workout to a device) is gated behind Garmin's
// Connect Developer Program business approval — its request/response schema
// and auth scheme (almost certainly not a simple personal API key; Garmin's
// other partner APIs use OAuth 1.0a-style signed requests) live in docs that
// only unlock after that approval. Guessing at them here would mean shipping
// a client against an API contract we've never seen, which is worse than no
// client: it would fail in some unpredictable way instead of clearly.
//
// Once the Training API application is approved and the real docs are in
// hand, replace this with a real implementation mirroring hevy.ts's shape
// (same ProgramPushInput in, PushResult out) — the call site
// (api/programs/[id]/push) doesn't need to change.
export async function pushProgramToGarmin(
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- signature kept in step with hevy.ts for when this is implemented
  apiKey: string,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- signature kept in step with hevy.ts for when this is implemented
  program: ProgramPushInput
): Promise<PushResult> {
  return {
    ok: false,
    summary:
      "L'invio a Garmin richiede l'approvazione della Training API business da parte di Garmin, non ancora ottenuta — vedi README.",
  };
}
