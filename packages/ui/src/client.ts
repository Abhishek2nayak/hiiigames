/** Browser calls to the platform API, always through the current site's own /api. */
export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function api<T = unknown>(path: string, options: { method?: string; body?: unknown; keepalive?: boolean; headers?: Record<string, string> } = {}): Promise<T> {
  const { method = options.body === undefined ? "GET" : "POST", body, keepalive = false, headers = {} } = options;
  // Signing in or out, and every other change of the account.
  if (method !== "GET" && path.startsWith("/auth/")) forget();
  let response: Response, text: string;
  try {
    response = await fetch(`/api${path}`, {
      method,
      keepalive,
      ...(body instanceof Blob ? { body, headers: { ...headers, "Content-Type": body.type } } : body !== undefined ? { body: JSON.stringify(body), headers: { ...headers, "Content-Type": "application/json" } } : { headers }),
    });
    // Also in here: leaving the page can break off an answer halfway, and half an answer is not an empty one.
    text = await response.text();
  } catch {
    throw new ApiError(0, "offline", "Could not reach hiiigames. Check your connection");
  }
  let json = null;
  try { json = JSON.parse(text); } catch { /* Empty, or an error page. */ }
  if (method !== "GET" && path.startsWith("/auth/")) forget();
  if (response.ok) return json as T;
  if (response.status === 401) forget();
  // Our own routes nest the error. Better Auth puts it at the top level.
  const error = json?.error ?? json;
  throw new ApiError(response.status, error?.code ?? "unknown", error?.message ?? "Something went wrong. Try again");
}

export type Role = "player" | "viewer" | "reviewer" | "admin";
export type User = { id: string; name: string; email: string; role: Role; twoFactorEnabled: boolean };

/** Who is signed in, kept in this browser for a few minutes: asking again on every page would use up the free requests of the day. It only decides what is shown. */
const KEPT = "hiii:me", KEEP_MS = 5 * 60_000;
/** Goes up with every change of the account, so an answer from before it is not kept. */
let changes = 0;
function forget() {
  changes++;
  try { localStorage.removeItem(KEPT); } catch { /* Not every browser allows storage. */ }
}
export async function getUser(): Promise<User | null> {
  try {
    const kept = JSON.parse(localStorage.getItem(KEPT) ?? "null") as { at: number; user: User | null } | null;
    const age = Date.now() - (kept?.at ?? 0);
    if (kept && age >= 0 && age < KEEP_MS) return kept.user;
  } catch { /* Ask instead. */ }
  const before = changes;
  const user = (await api<{ user: User } | null>("/auth/get-session"))?.user ?? null;
  if (before !== changes) return user;
  try {
    localStorage.setItem(KEPT, JSON.stringify({ at: Date.now(), user: user && { id: user.id, name: user.name, email: user.email, role: user.role, twoFactorEnabled: user.twoFactorEnabled } }));
  } catch { /* As above. */ }
  return user;
}

/** Only paths on this site, so a link cannot send people elsewhere after they sign in. */
export function safePath(value: string | null | undefined): string {
  return value && /^\/(?![/\\])/.test(value) ? value : "/";
}
