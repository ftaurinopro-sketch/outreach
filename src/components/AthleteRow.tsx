"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AthleteRow({
  id,
  email,
  role,
  currentUserId,
}: {
  id: string;
  email: string;
  role: string;
  currentUserId: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const isSelf = id === currentUserId;

  async function toggleRole() {
    setLoading(true);
    const nextRole = role === "superadmin" ? "athlete" : "superadmin";
    await fetch(`/api/admin/athletes/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: nextRole }),
    });
    setLoading(false);
    router.refresh();
  }

  async function handleRemove() {
    if (!window.confirm(`Rimuovere ${email}? L'account verrà eliminato.`)) return;
    setLoading(true);
    await fetch(`/api/admin/athletes/${id}`, { method: "DELETE" });
    setLoading(false);
    router.refresh();
  }

  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/35 backdrop-blur-2xl backdrop-saturate-150 px-4 py-3">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-[var(--foreground)]">{email}</p>
        <p className="text-xs text-[var(--foreground-muted)]">{role === "superadmin" ? "Super admin" : "Atleta"}</p>
      </div>
      {!isSelf && (
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={toggleRole}
            disabled={loading}
            className="rounded-lg border border-white/10 px-2.5 py-1.5 text-xs font-medium text-[var(--foreground-muted)] hover:bg-white/5 disabled:opacity-50"
          >
            {role === "superadmin" ? "Rendi atleta" : "Rendi admin"}
          </button>
          <button
            type="button"
            onClick={handleRemove}
            disabled={loading}
            className="rounded-lg border px-2.5 py-1.5 text-xs font-medium disabled:opacity-50"
            style={{ borderColor: "var(--status-critical)", color: "var(--status-critical)" }}
          >
            Rimuovi
          </button>
        </div>
      )}
    </div>
  );
}
