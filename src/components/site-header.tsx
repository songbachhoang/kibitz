import { Plus } from "@untitledui/icons";
import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/base/buttons/button";
import { NavLinks } from "@/components/nav-links";

/** Four squares of a board: the Matewise mark. */
function Mark() {
  return (
    <svg viewBox="0 0 16 16" className="size-6" aria-hidden>
      <rect width="16" height="16" rx="4" className="fill-[#1a2747]" />
      <rect x="3" y="3" width="5" height="5" rx="1" fill="#dfe6f2" />
      <rect x="8" y="8" width="5" height="5" rx="1" fill="#dfe6f2" />
      <rect x="8" y="3" width="5" height="5" rx="1" fill="#7b93b8" />
      <rect x="3" y="8" width="5" height="5" rx="1" fill="#7b93b8" />
    </svg>
  );
}

export function SiteHeader() {
  return (
    <header className="border-b border-secondary bg-primary">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 md:px-8">
        <Link href="/" className="flex items-center gap-2 rounded-md outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2">
          <Mark />
          <span className="text-lg font-semibold tracking-tight text-primary">Matewise</span>
        </Link>
        <Suspense fallback={<NavLinks path="" />}>
          <NavLinks />
        </Suspense>
        <div className="ml-auto hidden sm:block">
          <Button href="/#import" color="secondary" size="sm" iconLeading={<Plus data-icon />}>
            Import games
          </Button>
        </div>
      </div>
    </header>
  );
}
