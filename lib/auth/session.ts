"use client";

import { useEffect, useSyncExternalStore } from "react";
import { ApiError, request } from "@/lib/http";

// ---------------------------------------------------------------------------------------------
// Types mirroring the backend responses
// ---------------------------------------------------------------------------------------------
export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  locale: string;
}
export interface Company {
  id: string;
  name: string;
}
export interface Session {
  user: SessionUser;
  tenant: Company;
  role: string;
}
export interface TenantChoice {
  id: string;
  name: string;
  role: string;
}
interface AuthenticatedBody extends Session {
  status: "authenticated";
  accessToken: string;
  expiresIn: number;
}
interface SelectTenantBody {
  status: "select_tenant";
  selectionToken: string;
  tenants: TenantChoice[];
}
export type LoginResult = AuthenticatedBody | SelectTenantBody;

export type SessionState =
  { status: "loading" } | { status: "anonymous" } | { status: "authenticated"; session: Session };

// ---------------------------------------------------------------------------------------------
// Store. The access token lives only in this module's memory: never localStorage, never React state,
// so an XSS payload can't read it from storage and a page reload simply refreshes it from the cookie.
// ---------------------------------------------------------------------------------------------
const LOADING: SessionState = { status: "loading" };
let state: SessionState = LOADING;
let accessToken: string | null = null;
let refreshTimer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function setState(next: SessionState) {
  state = next;
  listeners.forEach((l) => l());
}

function applySession(body: AuthenticatedBody) {
  accessToken = body.accessToken;
  setState({
    status: "authenticated",
    session: { user: body.user, tenant: body.tenant, role: body.role },
  });

  // Renew a minute before expiry so requests rarely hit a 401 first.
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(() => void refreshSession(), Math.max(5, body.expiresIn - 60) * 1000);
}

function clearSession() {
  accessToken = null;
  clearTimeout(refreshTimer);
  setState({ status: "anonymous" });
}

// ---------------------------------------------------------------------------------------------
// Refresh (single-flight)
// ---------------------------------------------------------------------------------------------
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let inflight: Promise<boolean> | null = null;

/**
 * Exchanges the refresh cookie for a new access token. Concurrent callers (StrictMode double effects,
 * several 401s at once, the timer) share ONE request: the backend rotates the refresh token on every
 * use, so parallel refreshes would otherwise knock each other out.
 * Resolves true on success. Only a definitive "denied" ends the session; a network blip does not.
 */
export function refreshSession(): Promise<boolean> {
  inflight ??= doRefresh().finally(() => {
    inflight = null;
  });
  return inflight;
}

async function doRefresh(): Promise<boolean> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      applySession(await request<AuthenticatedBody>("/auth/refresh", { method: "POST" }));
      return true;
    } catch (err) {
      if (err instanceof ApiError && err.code === "REFRESH_RACE") {
        await sleep(250 * (attempt + 1)); // another tab just rotated the cookie; try again with the new one
        continue;
      }
      if (err instanceof ApiError && err.status === 401) clearSession();
      else if (state.status === "loading") clearSession(); // can't tell who the user is: show sign-in
      return false;
    }
  }
  return false;
}

let bootstrapped = false;
/** Called once, from the first component that needs to know who is signed in. */
function ensureBootstrapped() {
  if (bootstrapped) return;
  bootstrapped = true;
  void refreshSession();
}

/** For the live connection, which cannot send headers. */
export const getAccessToken = () => accessToken;

// ---------------------------------------------------------------------------------------------
// Authenticated calls
// ---------------------------------------------------------------------------------------------
/** Calls the backend with the access token; on 401 refreshes once and retries. */
export async function authedApi<T = void>(
  path: string,
  opts: {
    method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
    body?: unknown;
    signal?: AbortSignal;
  } = {},
): Promise<T> {
  try {
    return await request<T>(path, { ...opts, token: accessToken });
  } catch (err) {
    if (err instanceof ApiError && err.status === 401 && (await refreshSession())) {
      return request<T>(path, { ...opts, token: accessToken });
    }
    throw err;
  }
}

// ---------------------------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------------------------
export async function login(email: string, password: string): Promise<LoginResult> {
  const result = await request<LoginResult>("/auth/login", { body: { email, password } });
  if (result.status === "authenticated") applySession(result);
  return result;
}

export async function selectTenant(selectionToken: string, tenantId: string): Promise<void> {
  applySession(
    await request<AuthenticatedBody>("/auth/select-tenant", { body: { selectionToken, tenantId } }),
  );
}

export async function switchTenant(tenantId: string): Promise<void> {
  applySession(await authedApi<AuthenticatedBody>("/auth/switch-tenant", { body: { tenantId } }));
}

/** Accepting an invitation as a new user: creates the account and signs in. */
export async function registerWithInvitation(body: {
  token: string;
  fullName: string;
  password: string;
  locale: string;
}): Promise<void> {
  applySession(await request<AuthenticatedBody>("/invitations/register", { body }));
}

/** Accepting as an existing, signed-in user: joins the company, then switches to it. */
export async function acceptInvitation(token: string): Promise<void> {
  const { tenant } = await authedApi<{ tenant: Company }>("/invitations/accept", {
    body: { token },
  });
  await switchTenant(tenant.id);
}

export async function logout(): Promise<void> {
  try {
    await request("/auth/logout", { method: "POST" });
  } catch {
    // Even if the server can't be reached, forget the session locally.
  }
  clearSession();
}

export interface MeResponse extends Session {
  tenants: TenantChoice[];
}
export const fetchMe = () => authedApi<MeResponse>("/auth/me");

// ---------------------------------------------------------------------------------------------
// React binding
// ---------------------------------------------------------------------------------------------
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSession(): SessionState {
  useEffect(ensureBootstrapped, []);
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => LOADING, // server render and first client render agree: no hydration mismatch
  );
}
