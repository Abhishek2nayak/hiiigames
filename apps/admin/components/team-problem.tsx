import type { ApiError } from "@hiii/ui/client";
import { Problem } from "@hiii/ui/form";
import { Link } from "react-router";

/** Why somebody cannot see a page of the team, and what to do about it. */
export function TeamProblem({ error }: { error: ApiError }) {
  if (error.code !== "two_factor_required") return <Problem>{error.status === 404 ? "Your account has no access to this page." : error.message}</Problem>;
  return (
    <div className="panel max-w-xl sm:p-8">
      <h1 className="poster text-4xl">One step left</h1>
      <p className="mt-2 text-soft">These pages need two-step sign-in. Turn it on once with an authenticator app on your phone, then come back.</p>
      <Link to="/account" className="btn btn-primary mt-5">Turn it on</Link>
    </div>
  );
}
