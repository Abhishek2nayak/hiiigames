import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReviewDesk } from "@/components/review-desk";
import { adminEnabled } from "@/lib/settings";

export const metadata: Metadata = { title: "Review" };
/** Off unless switched on, so the public Studio has no admin pages. The API checks the role by itself as well. */
export default function ReviewPage() {
  if (!adminEnabled()) notFound();
  return <ReviewDesk />;
}
