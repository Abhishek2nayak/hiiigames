"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError, api, getUser, type User } from "./client.ts";

/** undefined while loading, null when signed out. */
export function useUser(): User | null | undefined {
  const [user, setUser] = useState<User | null>();
  useEffect(() => {
    getUser().then(setUser, () => setUser(null));
  }, []);
  return user;
}

export function useApi<T>(path: string) {
  const [state, setState] = useState<{ data?: T; error?: ApiError }>({});
  const reload = useCallback(
    () => api<T>(path).then((data) => setState({ data }), (error: ApiError) => setState((old) => ({ ...old, error }))),
    [path],
  );
  useEffect(() => { void reload(); }, [reload]);
  return { ...state, reload };
}

/** Runs one action at a time and keeps its error for display. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
      return true;
    } catch (cause) {
      setError(cause instanceof ApiError ? cause : new ApiError(0, "unknown", "Something went wrong. Try again"));
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, run };
}
