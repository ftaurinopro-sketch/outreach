"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import EmailPasswordForm from "./EmailPasswordForm";

export default function AuthCard() {
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<"login" | "register">(
    searchParams.get("mode") === "register" ? "register" : "login"
  );

  return (
    <div>
      <div className="mb-6 flex rounded-lg bg-white/5 p-1 text-sm font-medium">
        <button
          type="button"
          onClick={() => setMode("login")}
          className={`flex-1 rounded-md py-1.5 transition-colors ${
            mode === "login" ? "bg-[var(--surface-raised)] text-[var(--foreground)]" : "text-[var(--foreground-muted)]"
          }`}
        >
          Accedi
        </button>
        <button
          type="button"
          onClick={() => setMode("register")}
          className={`flex-1 rounded-md py-1.5 transition-colors ${
            mode === "register" ? "bg-[var(--surface-raised)] text-[var(--foreground)]" : "text-[var(--foreground-muted)]"
          }`}
        >
          Registrati
        </button>
      </div>

      <h1 className="text-lg font-semibold text-[var(--foreground)]">
        {mode === "login" ? "Bentornato" : "Crea il tuo account"}
      </h1>
      <p className="mt-1 text-sm text-[var(--foreground-muted)]">
        {mode === "login" ? "Accedi al tuo Athlete OS." : "Inizia a monitorare il tuo corpo e i tuoi programmi."}
      </p>

      <div className="mt-6">
        <EmailPasswordForm mode={mode} />
      </div>
    </div>
  );
}
