import { useRouteLoaderData } from "react-router";
import type { loader } from "../app/root";

const nothing = { siteOrigin: "/", origin: "", google: false, turnstile: "", contact: "", pictures: {} as Record<string, string> };
export const useSettings = () => useRouteLoaderData<typeof loader>("root") ?? nothing;
