import { Suspense } from "react";
import { ReviewClient } from "@/components/ReviewClient";

export const metadata = { title: "Game review" };

export default function ReviewPage({ params }: PageProps<"/review/[id]">) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-10 text-md text-tertiary md:px-8">Loading game…</div>}>
      <ReviewClient params={params} />
    </Suspense>
  );
}
