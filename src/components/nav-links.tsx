"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/utils/cx";

const NAV = [
  { href: "/", label: "Games", match: (p: string) => p === "/" || p.startsWith("/review") },
  { href: "/profile", label: "Progress", match: (p: string) => p.startsWith("/profile") },
];

function Links({ path }: { path: string }) {
  return (
    <nav className="ml-2 flex items-center gap-0.5" aria-label="Main">
      {NAV.map((n) => (
        <Link
          key={n.href}
          href={n.href}
          aria-current={n.match(path) ? "page" : undefined}
          className={cx(
            "rounded-md px-3 py-2 text-md font-semibold text-secondary outline-focus-ring transition duration-100 ease-linear hover:bg-primary_hover hover:text-secondary_hover focus-visible:outline-2",
            n.match(path) && "bg-secondary text-secondary_hover",
          )}
        >
          {n.label}
        </Link>
      ))}
    </nav>
  );
}

function ActiveLinks() {
  return <Links path={usePathname()} />;
}

/** Main navigation. Pass `path` for the static fallback; without it, the active link follows the URL. */
export function NavLinks({ path }: { path?: string }) {
  return path === undefined ? <ActiveLinks /> : <Links path={path} />;
}
