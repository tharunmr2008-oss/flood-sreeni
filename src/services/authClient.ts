import { AuthUser } from "../types/flood";

interface AuthSessionResponse {
  authenticated: boolean;
  user: AuthUser | null;
  expiresAt?: string;
  storageAvailable?: boolean;
  error?: string;
}

interface AuthActionResponse {
  ok?: boolean;
  user?: AuthUser;
  token?: string;
  expiresAt?: string;
  message?: string;
  error?: string;
}

// Held strictly in JS memory for the active tab; HttpOnly cookie persists across reloads.
let inMemorySessionToken: string | null = null;

async function parseAuthJson<T>(
  resp: Response
): Promise<{ ok: boolean; status: number; data: T | null; error?: string }> {
  const contentType = (resp.headers.get("content-type") ?? "").toLowerCase();
  const rawText = await resp.text();
  const trimmed = rawText.trimStart();

  if (trimmed.startsWith("<") || contentType.includes("text/html")) {
    return {
      ok: false,
      status: resp.status,
      data: null,
      error:
        "Authentication backend endpoint is unavailable (received HTML instead of JSON).",
    };
  }

  if (!rawText) {
    return {
      ok: false,
      status: resp.status,
      data: null,
      error: `Authentication server returned an empty response (HTTP ${resp.status}).`,
    };
  }

  try {
    const data = JSON.parse(rawText) as T;
    return { ok: resp.ok, status: resp.status, data };
  } catch {
    return {
      ok: false,
      status: resp.status,
      data: null,
      error: `Authentication server returned an invalid response (HTTP ${resp.status}).`,
    };
  }
}

function buildAuthHeaders(includeJson = false): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    "X-Requested-With": "XMLHttpRequest",
  };
  if (includeJson) {
    headers["Content-Type"] = "application/json";
  }
  if (inMemorySessionToken) {
    headers.Authorization = `Bearer ${inMemorySessionToken}`;
  }
  return headers;
}

export function getInMemorySessionToken(): string | null {
  return inMemorySessionToken;
}

export async function fetchAuthSession(): Promise<{
  authenticated: boolean;
  user: AuthUser | null;
  storageAvailable: boolean;
  error?: string;
}> {
  try {
    const resp = await fetch("/api/auth/session", {
      method: "GET",
      credentials: "include",
      headers: buildAuthHeaders(false),
    });

    const parsed = await parseAuthJson<AuthSessionResponse>(resp);
    if (!parsed.data) {
      return {
        authenticated: false,
        user: null,
        storageAvailable: false,
        error: parsed.error,
      };
    }

    if (!parsed.ok) {
      return {
        authenticated: false,
        user: null,
        storageAvailable: Boolean(parsed.data.storageAvailable),
        error: parsed.data.error,
      };
    }

    return {
      authenticated: Boolean(parsed.data.authenticated && parsed.data.user),
      user: parsed.data.user ?? null,
      storageAvailable: parsed.data.storageAvailable !== false,
    };
  } catch {
    return {
      authenticated: false,
      user: null,
      storageAvailable: false,
      error: "Unable to reach the authentication server.",
    };
  }
}

export async function loginWithPassword(
  username: string,
  password: string
): Promise<
  | { ok: true; user: AuthUser; message: string }
  | { ok: false; error: string }
> {
  try {
    const resp = await fetch("/api/auth/login", {
      method: "POST",
      credentials: "include",
      headers: buildAuthHeaders(true),
      body: JSON.stringify({ username, password }),
    });

    const parsed = await parseAuthJson<AuthActionResponse>(resp);
    if (!parsed.data) {
      return {
        ok: false,
        error: parsed.error || "Unable to log in. Please try again.",
      };
    }

    if (!parsed.ok || !parsed.data.user) {
      return {
        ok: false,
        error:
          parsed.data.error || "Incorrect username or password.",
      };
    }

    inMemorySessionToken = parsed.data.token ?? null;
    return {
      ok: true,
      user: parsed.data.user,
      message:
        parsed.data.message ||
        `Login successful. Welcome, ${parsed.data.user.username}!`,
    };
  } catch {
    return {
      ok: false,
      error: "Unable to connect to the authentication server.",
    };
  }
}

export async function registerUser(
  username: string,
  password: string,
  confirmPassword: string
): Promise<
  | { ok: true; user: AuthUser; message: string }
  | { ok: false; error: string }
> {
  try {
    const resp = await fetch("/api/auth/register", {
      method: "POST",
      credentials: "include",
      headers: buildAuthHeaders(true),
      body: JSON.stringify({ username, password, confirmPassword }),
    });

    const parsed = await parseAuthJson<AuthActionResponse>(resp);
    if (!parsed.data) {
      return {
        ok: false,
        error: parsed.error || "Unable to create account. Please try again.",
      };
    }

    if (!parsed.ok || !parsed.data.user) {
      return {
        ok: false,
        error: parsed.data.error || "Registration failed. Please check your details.",
      };
    }

    return {
      ok: true,
      user: parsed.data.user,
      message:
        parsed.data.message ||
        "Account created successfully. You can now log in.",
    };
  } catch {
    return {
      ok: false,
      error: "Unable to connect to the authentication server.",
    };
  }
}

export async function logoutSession(): Promise<void> {
  try {
    await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "include",
      headers: buildAuthHeaders(false),
    });
  } catch {
    // Clear in-memory session state even if network call fails
  } finally {
    inMemorySessionToken = null;
  }
}
