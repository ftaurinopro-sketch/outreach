"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, Apple, BicepsFlexed, CalendarDays, Dumbbell, Link2, ScrollText, Users, type LucideIcon } from "lucide-react";

type NavItem = { href: string; label: string; icon: LucideIcon };

function navItems(isSuperadmin: boolean): NavItem[] {
  const base: NavItem[] = [
    { href: "/", label: "Home", icon: Activity },
    { href: "/storico", label: "Storico", icon: CalendarDays },
    { href: "/forza", label: "Forza", icon: BicepsFlexed },
    { href: "/nutrizione", label: "Nutrizione", icon: Apple },
    { href: "/programs", label: "Programmi", icon: Dumbbell },
    { href: "/connections", label: "Connessioni", icon: Link2 },
  ];
  if (isSuperadmin) {
    base.push({ href: "/admin/athletes", label: "Atleti", icon: Users });
    base.push({ href: "/admin/access-log", label: "Log", icon: ScrollText });
  }
  return base;
}

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function Sidebar({ isSuperadmin }: { isSuperadmin: boolean }) {
  const pathname = usePathname();
  const items = navItems(isSuperadmin);

  return (
    <>
      {/* Mobile: fixed bottom tab bar — the primary nav on a phone screen. */}
      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 flex border-t border-white/10 bg-black/60 backdrop-blur-2xl backdrop-saturate-150 md:hidden">
        {items.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              className="flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-medium"
            >
              <Icon
                className="h-5 w-5"
                strokeWidth={2}
                color={active ? "var(--series-blue)" : "var(--foreground-muted)"}
              />
              <span style={{ color: active ? "var(--foreground)" : "var(--foreground-muted)" }}>{label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Desktop: left sidebar. */}
      <aside className="safe-top hidden w-60 shrink-0 flex-col border-r border-white/10 bg-black/40 backdrop-blur-2xl backdrop-saturate-150 px-4 py-6 md:flex">
        <div className="mb-8 flex items-center gap-2 px-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--series-blue)] text-sm font-bold text-white">
            A
          </span>
          <span className="text-base font-semibold tracking-tight text-[var(--foreground)]">Athlete OS</span>
        </div>
        <div className="flex flex-1 flex-col gap-1">
          {items.map(({ href, label, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors"
                style={{
                  backgroundColor: active ? "var(--surface-raised)" : "transparent",
                  color: active ? "var(--foreground)" : "var(--foreground-muted)",
                }}
              >
                <Icon className="h-4 w-4" strokeWidth={2} />
                {label}
              </Link>
            );
          })}
        </div>
        <form action="/auth/signout" method="POST">
          <button
            type="submit"
            className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-[var(--foreground-muted)] hover:bg-white/5"
          >
            Esci
          </button>
        </form>
      </aside>
    </>
  );
}
