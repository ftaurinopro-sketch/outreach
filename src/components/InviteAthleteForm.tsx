"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function InviteAthleteForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    const res = await fetch("/api/admin/athletes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    setLoading(false);
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      setMessage({ type: "error", text: body.error ?? "Errore nell'invito." });
      return;
    }
    setMessage({ type: "ok", text: `Invito inviato a ${email}.` });
    setEmail("");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="flex gap-2">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="email@atleta.it"
          className="min-w-0 flex-1 rounded-lg border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-[var(--foreground)] placeholder:text-[var(--foreground-muted)] focus:border-[var(--series-blue)] focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="shrink-0 rounded-lg bg-[var(--series-blue)] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
        >
          {loading ? "…" : "Invita"}
        </button>
      </div>
      {message && (
        <p className="mt-2 text-xs" style={{ color: message.type === "ok" ? "var(--status-good)" : "var(--status-critical)" }}>
          {message.text}
        </p>
      )}
    </form>
  );
}
