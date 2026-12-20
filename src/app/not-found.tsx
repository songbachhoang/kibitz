import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/base/buttons/button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-20 text-center">
      <p className="text-sm font-semibold text-brand-secondary">404</p>
      <h1 className="mt-2 text-display-xs font-semibold text-primary">Page not found</h1>
      <p className="mt-2 text-md text-tertiary">
        There&rsquo;s nothing at this address. The link may have a typo, or the page has moved.
      </p>
      <Button href="/" size="lg" className="mt-8">
        Back to your games
      </Button>
      <Link href="/support" className="mt-4 text-sm text-tertiary underline underline-offset-2 hover:text-secondary">
        Get help
      </Link>
    </div>
  );
}
