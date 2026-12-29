import { Dumbbell, Activity, Watch, Smartphone } from "lucide-react";
import GlassCard from "@/components/GlassCard";

type DeviceEntry = {
  key: string;
  label: string;
  icon: typeof Activity;
  connected: boolean;
  lastSyncedAt: string | null;
};

function relativeSync(iso: string | null): string {
  if (!iso) return "mai sincronizzato";
  const hours = Math.floor((Date.now() - new Date(iso).getTime()) / 3600000);
  if (hours < 1) return "sincronizzato ora";
  if (hours < 24) return `sincronizzato ${hours}h fa`;
  return `sincronizzato ${Math.floor(hours / 24)}g fa`;
}

// The spec's "each device with a logo, last sync" view — only shown once at
// least one device is actually connected, otherwise the step-by-step
// onboarding below is the only thing worth showing.
export default function ConnectedDevicesSummary({ devices }: { devices: DeviceEntry[] }) {
  const connected = devices.filter((d) => d.connected);
  if (connected.length === 0) return null;

  return (
    <GlassCard className="mb-4" interactive={false}>
      <p className="mb-3 text-sm font-medium text-[var(--foreground)]">Dispositivi collegati</p>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {connected.map((d) => {
          const Icon = d.icon;
          return (
            <div key={d.key} className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full" style={{ backgroundColor: "rgba(124,214,90,0.15)" }}>
                <Icon className="h-4 w-4" style={{ color: "var(--status-good)" }} strokeWidth={2} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-[var(--foreground)]">{d.label}</p>
                <p className="text-[11px] text-[var(--foreground-muted)]">{relativeSync(d.lastSyncedAt)}</p>
              </div>
              <span className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: "var(--status-good)" }} />
            </div>
          );
        })}
      </div>
    </GlassCard>
  );
}

export const DEVICE_ICONS = { Dumbbell, Activity, Watch, Smartphone };
