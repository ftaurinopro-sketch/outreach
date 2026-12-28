"use client";

import { useState } from "react";
import { FileUp } from "lucide-react";
import ProgramBuilder from "@/components/ProgramBuilder";
import { emptyProgram, type ProgramDraft } from "@/lib/programs/types";

type Athlete = { id: string; email: string };

export default function NewProgramClient({ currentUserId, athletes }: { currentUserId: string; athletes: Athlete[] }) {
  const [tab, setTab] = useState<"manual" | "pdf">("manual");
  const [draft, setDraft] = useState<ProgramDraft>(emptyProgram());
  const [builderKey, setBuilderKey] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  async function handleFile(file: File) {
    setUploading(true);
    setUploadError(null);
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch("/api/programs/parse-pdf", { method: "POST", body: formData });
    setUploading(false);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setUploadError(body.error ?? "Errore nella lettura del PDF.");
      return;
    }
    const parsed = (await res.json()) as ProgramDraft;
    setDraft(parsed);
    setBuilderKey((k) => k + 1);
    setTab("manual");
  }

  return (
    <div>
      <div className="mb-4 flex rounded-lg bg-white/5 p-1 text-sm font-medium">
        <button
          type="button"
          onClick={() => setTab("manual")}
          className="flex-1 rounded-md py-1.5"
          style={{
            backgroundColor: tab === "manual" ? "var(--surface-raised)" : "transparent",
            color: tab === "manual" ? "var(--foreground)" : "var(--foreground-muted)",
          }}
        >
          Scrivi a mano
        </button>
        <button
          type="button"
          onClick={() => setTab("pdf")}
          className="flex-1 rounded-md py-1.5"
          style={{
            backgroundColor: tab === "pdf" ? "var(--surface-raised)" : "transparent",
            color: tab === "pdf" ? "var(--foreground)" : "var(--foreground-muted)",
          }}
        >
          Carica PDF
        </button>
      </div>

      {tab === "pdf" && (
        <div className="mb-5 rounded-xl border border-dashed border-white/20 p-6 text-center">
          <FileUp className="mx-auto h-6 w-6 text-[var(--foreground-muted)]" />
          <p className="mt-2 text-sm text-[var(--foreground-muted)]">
            Carica il PDF del programma — lo leggo e lo trasformo in struttura, poi lo rivedi prima di salvare.
          </p>
          <label className="mt-3 inline-block cursor-pointer rounded-lg bg-[var(--series-blue)] px-4 py-2 text-sm font-semibold text-white hover:opacity-90">
            {uploading ? "Analisi in corso…" : "Scegli file PDF"}
            <input
              type="file"
              accept="application/pdf"
              disabled={uploading}
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFile(file);
              }}
            />
          </label>
          {uploadError && <p className="mt-2 text-sm text-[var(--status-critical)]">{uploadError}</p>}
        </div>
      )}

      <ProgramBuilder
        key={builderKey}
        mode="create"
        initialDraft={draft}
        athletes={athletes}
        currentUserId={currentUserId}
      />
    </div>
  );
}
