"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, Apple, BicepsFlexed, CalendarDays, Dumbbell, Link2, LogOut, ScrollText, Sparkles, Users, type LucideIcon } from "lucide-react";

type NavItem = { href: string; label: string; icon: LucideIcon };

function navItems(isSuperadmin: boolean): NavItem[] {
  const base: NavItem[] = [
    { href: "/", label: "Oggi", icon: Activity },
    { href: "/storico", label: "Storico", icon: CalendarDays },
    { href: "/forza", label: "Forza", icon: BicepsFlexed },
    { href: "/nutrizione", label: "Nutrizione", icon: Apple },
    { href: "/programs", label: "Programmi", icon: Dumbbell },
    { href: "/memoria", label: "Memoria", icon: Sparkles },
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

// Icon rail spec: ~64px wide, initials badge at top, one icon per screen,
// the active one in a filled pill, the screen name as a tooltip on hover.
// Becomes a bottom tab bar on the phone.
export default function Sidebar({ isSuperadmin }: { isSuperadmin: boolean }) {
  const pathname = usePathname();
  const items = navItems(isSuperadmin);

  return (
    <>
      <nav
        className="safe-top fixed left-0 top-0 z-40 hidden h-screen w-16 flex-col items-center gap-1 border-r py-4 sm:flex"
        style={{ background: "var(--card-bg)", backdropFilter: "blur(var(--card-blur))", borderColor: "var(--card-border)" }}
      >
        <span
          className="mb-3 flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold text-white"
          style={{ backgroundColor: "var(--accent)" }}
        >
          A
        </span>
        {items.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              className="group relative flex h-11 w-11 items-center justify-center rounded-full transition-colors"
              style={{ backgroundColor: active ? "var(--surface-raised)" : "transparent" }}
            >
              <Icon className="h-[18px] w-[18px]" strokeWidth={2} color={active ? "var(--accent)" : "var(--foreground-muted)"} />
              <span
                className="pointer-events-none absolute left-14 z-50 whitespace-nowrap rounded-md bg-black/80 px-2 py-1 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100"
              >
                {label}
              </span>
            </Link>
          );
        })}
        <form action="/auth/signout" method="POST" className="mt-auto">
          <button type="submit" className="group relative flex h-11 w-11 items-center justify-center rounded-full text-[var(--foreground-muted)] hover:bg-white/5">
            <LogOut className="h-[18px] w-[18px]" strokeWidth={2} />
            <span className="pointer-events-none absolute left-14 z-50 whitespace-nowrap rounded-md bg-black/80 px-2 py-1 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100">
              Esci
            </span>
          </button>
        </form>
      </nav>

      {/* Phone: bottom tab bar — scrolls sideways once there are more tabs
          than fit, rather than hiding any of them. */}
      <nav
        className="safe-bottom fixed inset-x-0 bottom-0 z-40 flex gap-1 overflow-x-auto border-t px-2 py-2 sm:hidden"
        style={{ background: "var(--card-bg)", backdropFilter: "blur(var(--card-blur))", borderColor: "var(--card-border)" }}
      >
        {items.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link key={href} href={href} className="flex shrink-0 flex-col items-center gap-0.5 rounded-xl px-2.5 py-1 text-[10px] font-medium">
              <Icon className="h-[18px] w-[18px]" strokeWidth={2} color={active ? "var(--accent)" : "var(--foreground-muted)"} />
              <span className="whitespace-nowrap" style={{ color: active ? "var(--foreground)" : "var(--foreground-muted)" }}>
                {label}
              </span>
            </Link>
          );
        })}
        <form action="/auth/signout" method="POST" className="shrink-0">
          <button type="submit" className="flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1 text-[10px] font-medium text-[var(--foreground-muted)]">
            <LogOut className="h-[18px] w-[18px]" strokeWidth={2} />
            Esci
          </button>
        </form>
      </nav>
    </>
  );
}
