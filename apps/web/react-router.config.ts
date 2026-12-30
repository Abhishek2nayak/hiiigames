import type { Config } from "@react-router/dev/config";

// Every address is known from the start, so the browser never has to ask the server for them.
export default { ssr: true, routeDiscovery: { mode: "initial" } } satisfies Config;
