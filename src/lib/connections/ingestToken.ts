import { randomBytes, createHash } from "crypto";

// The Apple Shortcut can't do OAuth or store a secret safely in the way a
// server integration can — a long opaque bearer token it pastes once into
// the Shortcut's "Get Contents of URL" header is the practical option. We
// store only its SHA-256 hash (in connected_accounts.external_account_id),
// never the plaintext — same posture as an API key, but one-way since nothing
// ever needs to read it back, only compare against an incoming request.
export function generateIngestToken(): { token: string; hash: string } {
  const token = randomBytes(24).toString("base64url");
  return { token, hash: hashIngestToken(token) };
}

export function hashIngestToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
