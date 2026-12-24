import { data } from "react-router";
import { ReviewDesk } from "@/components/review-desk";
import { adminEnabled } from "@/lib/settings.server";

/** Off unless switched on, so the public Studio has no admin pages. The API checks the role by itself as well. */
export const loader = () => {
  if (!adminEnabled()) throw data(null, { status: 404 });
  return null;
};
export default function ReviewPage() {
  return <><title>Review | hiiigames Studio</title><ReviewDesk /></>;
}
