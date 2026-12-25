import { useRouteLoaderData } from "react-router";
import type { loader } from "@/app/root";

const nothing = { site: "", studio: "/developers", contact: "", google: false, turnstile: "", pictures: {} as Record<string, string> };
/** What every page shares. Empty when even the outer page could not load. */
export const useSite = () => useRouteLoaderData<typeof loader>("root") ?? nothing;
