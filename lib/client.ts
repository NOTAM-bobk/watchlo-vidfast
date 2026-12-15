"use client";

import useSWR from "swr";

export const TMDB_KEY_STORAGE = "watchlo-vf.tmdb-key";
export const KEY_EVENT = "watchlo-vf:key-changed";
export const OPEN_KEY_EVENT = "watchlo-vf:open-key";

export class ApiError extends Error {
  code: string;
  status: number;
  constructor(message: string, code: string, status: number) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export function getTmdbKey(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(TMDB_KEY_STORAGE) ?? "";
  } catch {
    return "";
  }
}

export function saveTmdbKey(key: string) {
  try {
    if (key) window.localStorage.setItem(TMDB_KEY_STORAGE, key);
    else window.localStorage.removeItem(TMDB_KEY_STORAGE);
  } catch {
    // storage can be disabled; the key just will not persist
  }
  window.dispatchEvent(new Event(KEY_EVENT));
}

export function openKeyDialog() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(OPEN_KEY_EVENT));
}

export async function apiGet<T>(url: string): Promise<T> {
  const key = getTmdbKey();
  const headers: Record<string, string> = { Accept: "application/json" };
  if (key) headers["x-tmdb-key"] = key;

  let res: Response;
  try {
    res = await fetch(url, { headers });
  } catch {
    throw new ApiError("Could not reach the server", "network", 0);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const code = data?.error ?? "error";
    const message =
      code === "missing_key"
        ? "Add a TMDB API key to load movies and series."
        : typeof data?.error === "string"
          ? data.error
          : "Something went wrong";
    throw new ApiError(message, code, res.status);
  }
  return data as T;
}

export function useApi<T>(url: string | null) {
  return useSWR<T>(url, apiGet, {
    revalidateOnFocus: false,
    shouldRetryOnError: (err) => !(err instanceof ApiError && err.code === "missing_key"),
  });
}
