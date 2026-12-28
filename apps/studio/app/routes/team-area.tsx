import { data, Outlet } from "react-router";
import { adminEnabled } from "@/lib/settings.server";

/** Off unless switched on, so a public Studio has no team pages. The API checks everyone's role by itself as well. */
export const loader = () => {
  if (!adminEnabled()) throw data(null, { status: 404 });
  return null;
};
export default function TeamArea() {
  return <Outlet />;
}
