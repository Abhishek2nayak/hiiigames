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
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      keepalive,
      ...(body instanceof Blob ? { body, headers: { ...headers, "Content-Type": body.type } } : body !== undefined ? { body: JSON.stringify(body), headers: { ...headers, "Content-Type": "application/json" } } : { headers }),
    });
  } catch {
    throw new ApiError(0, "offline", "Could not reach hiiigames. Check your connection");
  }
  const json = await response.json().catch(() => null);
  if (response.ok) return json as T;
  // Our own routes nest the error. Better Auth puts it at the top level.
  const error = json?.error ?? json;
  throw new ApiError(response.status, error?.code ?? "unknown", error?.message ?? "Something went wrong. Try again");
}

export type Role = "player" | "viewer" | "reviewer" | "admin";
export type User = { id: string; name: string; email: string; role: Role; twoFactorEnabled: boolean };

export const getUser = async () => (await api<{ user: User } | null>("/auth/get-session"))?.user ?? null;

/** Only paths on this site, so a link cannot send people elsewhere after they sign in. */
export function safePath(value: string | null | undefined): string {
  return value && /^\/(?![/\\])/.test(value) ? value : "/";
}
