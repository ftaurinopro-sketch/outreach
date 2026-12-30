"use client";

import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { KIND_LABELS, KIND_COLORS, type CoachNote } from "@/lib/coach/types";

export default function CoachNotesList({ notes }: { notes: CoachNote[] }) {
  const router = useRouter();

  async function handleDelete(id: string) {
    await fetch(`/api/coach-notes?id=${id}`, { method: "DELETE" });
    router.refresh();
  }

  if (notes.length === 0) return null;

  return (
    <div className="space-y-1.5">
      {notes.map((n) => (
        <div key={n.id} className="flex items-start gap-2 text-xs">
          <span
            className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full"
            style={{ backgroundColor: KIND_COLORS[n.kind] }}
            title={KIND_LABELS[n.kind]}
          />
          <p className="flex-1 text-[var(--foreground)]">{n.text}</p>
          <button type="button" onClick={() => handleDelete(n.id)} aria-label="Rimuovi" className="shrink-0 text-[var(--foreground-muted)]">
            <X className="h-3 w-3" />
          </button>
        </div>
      ))}
    </div>
  );
}
