import { paths } from "openapi";

type PathKey = keyof paths;
type Method<P extends PathKey> = keyof paths[P];

const API_BASE = "http://localhost:4400";

export async function apiFetch<P extends PathKey, M extends Method<P>>(
  path: P,
  method: M,
  options: {
    body?: unknown;
    headers?: Record<string, string>;
  } = {}
) {
  const url = `${API_BASE}${path}`;
  const headers = {
    "Content-Type": "application/json",
    ...options.headers,
  };

  const config: RequestInit = {
    method: method as string,
    headers,
    credentials: "include",
  };

  if (options.body) {
    config.body = JSON.stringify(options.body);
  }

  const res = await fetch(url, config);

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.message || "An error occurred");
  }

  return res.json();
}
