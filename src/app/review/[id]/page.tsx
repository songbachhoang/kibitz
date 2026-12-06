import { Suspense } from "react";
import { ReviewClient } from "@/components/ReviewClient";

export const metadata = { title: "Game review" };

export default function ReviewPage({ params }: PageProps<"/review/[id]">) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-[1240px] px-4 py-10 text-soft">Loading game…</div>}>
      <ReviewClient params={params} />
    </Suspense>
  );
}
