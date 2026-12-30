import type { User } from "@hiii/ui/client";
import { Desk, type DeskLink, FrontDoor } from "@hiii/ui/desk";
import { ChartColumn, ClipboardCheck, ExternalLink, LibraryBig, UserRound, UsersRound } from "lucide-react";
import type { ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { useSettings } from "@/lib/settings";

const links = ({ role }: User): DeskLink[] => {
  const account = { to: "/account", label: "Account", icon: UserRound };
  if (role === "player") return [account];
  return [
    { to: "/", label: "Visitors", icon: ChartColumn },
    { to: "/games", label: "All games", icon: LibraryBig },
    ...(role === "viewer" ? [] : [{ to: "/review", label: "Review", icon: ClipboardCheck }]),
    ...(role === "admin" ? [{ to: "/team", label: "Team", icon: UsersRound }] : []),
    account,
  ];
};
/** The API refuses them as well. This only says it in words. */
const refuse = (user: User, path: string) => user.role !== "player" || path === "/account" ? null : (
  <div className="panel max-w-xl sm:p-8">
    <title>No access | hiiigames Team</title>
    <h1 className="poster text-4xl">This is for the team</h1>
    <p className="mt-3 text-soft">You are signed in as <span className="font-semibold break-all text-text">{user.email}</span>, and that account has no role here. An admin can give it one. Afterwards, sign out and in again.</p>
    <Link to="/account" className="btn btn-primary mt-5">Your account</Link>
  </div>
);

export function Shell({ children }: { children: ReactNode }) {
  const { siteOrigin } = useSettings();
  if (useLocation().pathname === "/signin") return <FrontDoor name="Team">{children}</FrontDoor>;
  return <Desk name="Team" home="/" links={links} refuse={refuse} help={[{ to: siteOrigin, label: "Player site", icon: ExternalLink, away: true }]}>{children}</Desk>;
}
