"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, Apple, BicepsFlexed, CalendarDays, Dumbbell, Link2, LogOut, ScrollText, Users, type LucideIcon } from "lucide-react";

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
      {/* Brand mark — top-left, no navigation of its own. */}
      <div className="safe-top fixed left-4 top-4 z-40 hidden items-center gap-2 rounded-full border border-white/10 bg-black/40 px-3 py-1.5 backdrop-blur-2xl backdrop-saturate-150 sm:flex">
        <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--series-blue)] text-xs font-bold text-white">
          A
        </span>
        <span className="text-sm font-semibold tracking-tight text-[var(--foreground)]">Athlete OS</span>
      </div>

      {/* Floating bottom dock — the only navigation, on every screen size. */}
      <nav className="safe-bottom fixed inset-x-0 bottom-4 z-40 flex justify-center px-3">
        <div className="flex max-w-full items-center gap-0.5 overflow-x-auto rounded-full border border-white/10 bg-black/60 px-1.5 py-1.5 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.85)] backdrop-blur-2xl backdrop-saturate-150">
          {items.map(({ href, label, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                className="flex shrink-0 flex-col items-center gap-0.5 rounded-full px-3 py-1.5 text-[10px] font-medium transition-colors"
                style={{ backgroundColor: active ? "var(--surface-raised)" : "transparent" }}
              >
                <Icon
                  className="h-4 w-4"
                  strokeWidth={2}
                  color={active ? "var(--series-blue)" : "var(--foreground-muted)"}
                />
                <span
                  className="whitespace-nowrap"
                  style={{ color: active ? "var(--foreground)" : "var(--foreground-muted)" }}
                >
                  {label}
                </span>
              </Link>
            );
          })}
          <form action="/auth/signout" method="POST" className="shrink-0">
            <button
              type="submit"
              className="flex flex-col items-center gap-0.5 rounded-full px-3 py-1.5 text-[10px] font-medium text-[var(--foreground-muted)] hover:bg-white/5"
            >
              <LogOut className="h-4 w-4" strokeWidth={2} />
              Esci
            </button>
          </form>
        </div>
      </nav>
    </>
  );
}
