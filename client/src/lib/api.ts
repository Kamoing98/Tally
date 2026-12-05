/**
 * API client. Expected backend contract (JSON, Bearer token auth):
 *
 *   POST   /auth/register        {name,email,password}        -> {token,user}
 *   POST   /auth/login           {email,password}             -> {token,user}
 *   GET    /auth/me                                           -> User
 *
 *   GET    /actions?page&pageSize&category                    -> Paged<Action>  (own actions only)
 *   POST   /actions             ActionInput                   -> Action
 *   PUT    /actions/:id         ActionInput                   -> Action
 *   DELETE /actions/:id                                       -> 204
 *
 *   GET    /resources?category&q                              -> Resource[]  (with `bookmarked` for the caller)
 *   GET    /bookmarks                                         -> Resource[]
 *   POST   /bookmarks           {resourceId}                  -> 201/204
 *   DELETE /bookmarks/:resourceId                             -> 204
 *
 *   GET    /stats/summary?scope=community|me&weeks=8          -> Summary
 *
 * Errors: non-2xx with {message: string, fields?: {fieldName: message}}.
 */
import type {
  Action,
  ActionInput,
  Paged,
  Resource,
  Scope,
  Summary,
  User,
} from "./types";
import { ApiError } from "./errors";
import { mockApi } from "../demo/mockApi";

export { ApiError };

const BASE: string = import.meta.env.VITE_API_URL ?? "/api";
const TOKEN_KEY = "tally.token";

export const tokenStore = {
  get(): string | null {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set(token: string) {
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch {
      /* storage unavailable: session lasts until reload */
    }
  },
  clear() {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* ignore */
    }
  },
};

export const messageOf = (e: unknown) =>
  e instanceof Error ? e.message : "Something went wrong. Try again.";

let onUnauthorized: (() => void) | null = null;
export const setUnauthorizedHandler = (fn: (() => void) | null) => {
  onUnauthorized = fn;
};

async function request<T>(
  path: string,
  opts: { method?: string; body?: unknown } = {}
): Promise<T> {
  const headers: Record<string, string> = {};
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      method: opts.method ?? "GET",
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
  } catch {
    throw new ApiError("Can't reach the server. Check your connection and try again.", 0);
  }

  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);

  if (!res.ok) {
    // Expired or invalid session: only for requests that carried a token,
    // so a wrong password on the login form isn't treated as a logout.
    if (res.status === 401 && token) onUnauthorized?.();
    throw new ApiError(
      data?.message ?? "Something went wrong. Try again.",
      res.status,
      data?.fields
    );
  }
  return data as T;
}

const qs = (params: Record<string, string | number | undefined>) => {
  const s = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== "") s.set(k, String(v));
  });
  const out = s.toString();
  return out ? `?${out}` : "";
};

const realApi = {
  auth: {
    login: (email: string, password: string) =>
      request<{ token: string; user: User }>("/auth/login", {
        method: "POST",
        body: { email, password },
      }),
    register: (name: string, email: string, password: string) =>
      request<{ token: string; user: User }>("/auth/register", {
        method: "POST",
        body: { name, email, password },
      }),
    me: () => request<User>("/auth/me"),
  },
  actions: {
    list: (p: { page: number; pageSize: number; category?: string }) =>
      request<Paged<Action>>(`/actions${qs(p)}`),
    create: (input: ActionInput) =>
      request<Action>("/actions", { method: "POST", body: input }),
    update: (id: string, input: ActionInput) =>
      request<Action>(`/actions/${id}`, { method: "PUT", body: input }),
    remove: (id: string) => request<void>(`/actions/${id}`, { method: "DELETE" }),
  },
  resources: {
    list: (p: { category?: string; q?: string }) =>
      request<Resource[]>(`/resources${qs(p)}`),
  },
  bookmarks: {
    list: () => request<Resource[]>("/bookmarks"),
    add: (resourceId: string) =>
      request<void>("/bookmarks", { method: "POST", body: { resourceId } }),
    remove: (resourceId: string) =>
      request<void>(`/bookmarks/${resourceId}`, { method: "DELETE" }),
  },
  stats: {
    summary: (scope: Scope, weeks = 8) =>
      request<Summary>(`/stats/summary${qs({ scope, weeks })}`),
  },
};

// `npm run build:demo` swaps in an in-browser mock so the UI runs without a server.
export const api: typeof realApi = import.meta.env.VITE_DEMO ? mockApi : realApi;
