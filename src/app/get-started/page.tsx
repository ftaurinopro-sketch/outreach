"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { Share, SquarePlus, MoreVertical, Download, ChevronDown } from "lucide-react";
import { Suspense } from "react";

type Device = "ios" | "android";

function detectDevice(): Device {
  if (typeof navigator === "undefined") return "android";
  return /iphone|ipad|ipod/i.test(navigator.userAgent) ? "ios" : "android";
}

function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
}

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const SEEN_KEY = "athleteos:get-started-seen";

function GetStartedContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const forced = searchParams.get("device");
  const [device, setDevice] = useState<Device>(() => (forced === "ios" || forced === "android" ? forced : detectDevice()));
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    if (isStandalone()) {
      router.replace("/");
      return;
    }

    if (localStorage.getItem(SEEN_KEY)) {
      router.replace("/login");
      return;
    }
    localStorage.setItem(SEEN_KEY, "1");

    function onPrompt(e: Event) {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    }
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, [router]);

  async function handleInstallClick() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === "accepted") setInstalled(true);
    setInstallPrompt(null);
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-sm flex-col items-center px-6 py-10 text-center">
      <Image src="/icons/icon-192.png" alt="Athlete OS" width={72} height={72} className="rounded-2xl" />
      <h1 className="mt-4 text-xl font-semibold text-[var(--foreground)]">Installa Athlete OS</h1>
      <p className="mt-2 text-sm text-[var(--foreground-muted)]">
        Aggiungilo alla schermata Home per usarlo come un&apos;app — un tocco e sei dentro, niente browser.
      </p>

      <div className="mt-6 flex gap-1 rounded-lg border border-white/10 p-1">
        {(["ios", "android"] as Device[]).map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setDevice(d)}
            className="rounded-md px-4 py-1.5 text-sm font-medium"
            style={{
              backgroundColor: device === d ? "var(--surface-raised)" : "transparent",
              color: device === d ? "var(--foreground)" : "var(--foreground-muted)",
            }}
          >
            {d === "ios" ? "iPhone" : "Android"}
          </button>
        ))}
      </div>

      {device === "ios" ? (
        <div className="mt-6 w-full space-y-1 text-left text-sm text-[var(--foreground)]">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--surface)]">
              <MoreVertical className="h-4 w-4" style={{ color: "var(--series-blue)" }} />
            </span>
            Su Chrome, tocca prima <strong>&quot;•••&quot;</strong> in basso a destra (su Safari salta questo passaggio).
          </div>
          <ChevronDown className="ml-4 h-4 w-4 text-[var(--foreground-muted)]" />

          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--surface)]">
              <Share className="h-4 w-4" style={{ color: "var(--series-blue)" }} />
            </span>
            Tocca l&apos;icona <strong>Condividi</strong> nella barra in basso.
          </div>
          <ChevronDown className="ml-4 h-4 w-4 text-[var(--foreground-muted)]" />

          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--surface)]">
              <SquarePlus className="h-4 w-4" style={{ color: "var(--series-blue)" }} />
            </span>
            Scorri e tocca <strong>&quot;Aggiungi a Home&quot;</strong>.
          </div>
          <ChevronDown className="ml-4 h-4 w-4 text-[var(--foreground-muted)]" />

          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--surface)] text-xs font-bold text-[var(--series-blue)]">
              ✓
            </span>
            Tocca <strong>&quot;Aggiungi&quot;</strong> in alto a destra. Fatto.
          </div>
        </div>
      ) : installed ? (
        <p className="mt-6 text-sm" style={{ color: "var(--status-good)" }}>
          Installata — apri l&apos;icona dalla schermata Home.
        </p>
      ) : installPrompt ? (
        <button
          type="button"
          onClick={handleInstallClick}
          className="mt-6 flex items-center gap-2 rounded-lg bg-[var(--series-blue)] px-5 py-3 text-sm font-semibold text-white hover:opacity-90"
        >
          <Download className="h-4 w-4" /> Installa l&apos;app
        </button>
      ) : (
        <ol className="mt-6 w-full space-y-4 text-left text-sm text-[var(--foreground)]">
          <li className="flex items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--surface)]">
              <MoreVertical className="h-4 w-4" style={{ color: "var(--series-blue)" }} />
            </span>
            Apri il menu <strong>⋮</strong> in alto a destra del browser.
          </li>
          <li className="flex items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--surface)]">
              <SquarePlus className="h-4 w-4" style={{ color: "var(--series-blue)" }} />
            </span>
            Tocca <strong>&quot;Installa app&quot;</strong> o <strong>&quot;Aggiungi a schermata Home&quot;</strong>.
          </li>
        </ol>
      )}

      <a href="/login" className="mt-10 text-xs text-[var(--foreground-muted)] underline underline-offset-2">
        Continua nel browser, senza installare
      </a>
    </div>
  );
}

export default function GetStartedPage() {
  return (
    <Suspense>
      <GetStartedContent />
    </Suspense>
  );
}
