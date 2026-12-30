import { useRouteLoaderData } from "react-router";
import type { loader } from "../app/root";

const nothing = { siteOrigin: "/", turnstile: "", welcome: null as string | null };
export const useSettings = () => useRouteLoaderData<typeof loader>("root") ?? nothing;
