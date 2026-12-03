"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS: { href: string; label: string; long?: string }[] = [
  { href: "/", label: "Cockpit" },
  { href: "/jumeau", label: "Bracelet", long: " KUISEB" },
];

export function SiteHeader() {
  const path = usePathname();
  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-night/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="group flex items-center gap-3">
          <Logo />
          <span className="font-display text-lg font-bold tracking-wide">
            NAMIB<span className="text-ember">·</span>OS
          </span>
        </Link>
        <nav aria-label="Navigation principale" className="flex items-center gap-1 rounded-full border border-line bg-panel/70 p-1">
          {LINKS.map((l) => {
            const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`whitespace-nowrap rounded-full px-3 py-1.5 font-display text-sm font-semibold transition sm:px-4 ${
                  active ? "bg-sand text-night" : "text-sand-dim hover:text-sand"
                }`}
              >
                {l.label}
                {l.long && <span className="hidden sm:inline">{l.long}</span>}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

/** Logo : soleil couchant sur une dune */
function Logo() {
  return (
    <svg viewBox="0 0 40 40" className="h-9 w-9" aria-hidden>
      <rect width="40" height="40" rx="10" fill="#1c1512" stroke="#3a2c22" />
      <circle cx="24" cy="18" r="7" fill="#ff7a2f" />
      <path d="M3 30 C 12 20, 20 26, 26 24 S 36 22, 37 24 L37 37 L3 37 Z" fill="#c9481a" />
      <path d="M3 33 C 14 27, 24 33, 37 29 L37 37 L3 37 Z" fill="#f3e4c8" opacity="0.9" />
    </svg>
  );
}
