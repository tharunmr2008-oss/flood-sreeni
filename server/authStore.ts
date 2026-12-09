import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export interface StoredUser {
  id: string;
  username: string;
  normalizedUsername: string;
  passwordHash: string;
  createdAt: string;
}

interface UsersFilePayload {
  version: 1;
  users: StoredUser[];
}

export interface SessionPayload {
  sub: string;
  uid: string;
  jti: string;
  iat: number;
  exp: number;
}

export const SESSION_COOKIE_NAME = "urbanflood_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24; // 24 hours

const DATA_DIR = path.resolve(process.cwd(), ".data");
const USERS_FILE_PATH = path.resolve(DATA_DIR, "users.json");

// Read SESSION_SECRET from environment or fall back to an ephemeral in-memory secret
const EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32);
function getSessionSecret(): Buffer {
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return crypto.createHash("sha256").update(envSecret).digest();
  }
  return EPHEMERAL_SESSION_SECRET;
}

const revokedTokenIds = new Set<string>();
let writeQueue: Promise<void> = Promise.resolve();

function ensureUsersStoreReady(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  }
  if (!fs.existsSync(USERS_FILE_PATH)) {
    const initial: UsersFilePayload = { version: 1, users: [] };
    fs.writeFileSync(USERS_FILE_PATH, JSON.stringify(initial, null, 2), {
      encoding: "utf8",
      mode: 0o600,
    });
  }
  fs.accessSync(USERS_FILE_PATH, fs.constants.R_OK | fs.constants.W_OK);
}

export function isAuthStorageAvailable(): boolean {
  try {
    ensureUsersStoreReady();
    return true;
  } catch {
    return false;
  }
}

function readUsersFromDisk(): StoredUser[] {
  ensureUsersStoreReady();
  const raw = fs.readFileSync(USERS_FILE_PATH, "utf8").trim();
  if (!raw) return [];
  const parsed = JSON.parse(raw) as Partial<UsersFilePayload>;
  if (!Array.isArray(parsed.users)) {
    throw new Error("Corrupted user authentication store.");
  }
  return parsed.users;
}

function writeUsersToDisk(users: StoredUser[]): void {
  ensureUsersStoreReady();
  const tempPath = path.resolve(
    DATA_DIR,
    `users.${process.pid}.${Date.now()}.tmp`
  );
  const payload: UsersFilePayload = { version: 1, users };
  fs.writeFileSync(tempPath, JSON.stringify(payload, null, 2), {
    encoding: "utf8",
    mode: 0o600,
  });
  fs.renameSync(tempPath, USERS_FILE_PATH);
}

export function validateUsernameInput(
  raw: unknown
): { ok: true; username: string } | { ok: false; error: string } {
  if (typeof raw !== "string") {
    return { ok: false, error: "Username is required." };
  }
  const username = raw.trim();
  if (username.length < 3 || username.length > 32) {
    return {
      ok: false,
      error: "Username must be between 3 and 32 characters.",
    };
  }
  if (!/^[a-zA-Z0-9_.-]+$/.test(username)) {
    return {
      ok: false,
      error:
        "Username may only contain letters, numbers, underscores (_), hyphens (-), and dots (.).",
    };
  }
  return { ok: true, username };
}

export function validatePasswordInput(
  raw: unknown
): { ok: true; password: string } | { ok: false; error: string } {
  if (typeof raw !== "string" || raw.length === 0) {
    return { ok: false, error: "Password is required." };
  }
  if (raw.length < 6) {
    return {
      ok: false,
      error: "Password must be at least 6 characters long.",
    };
  }
  if (raw.length > 128) {
    return {
      ok: false,
      error: "Password must be 128 characters or fewer.",
    };
  }
  return { ok: true, password: raw };
}

function hashPasswordScrypt(password: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16).toString("hex");
    crypto.scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 }, (err, key) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(`scrypt:${salt}:${key.toString("hex")}`);
    });
  });
}

function verifyPasswordScrypt(
  password: string,
  storedHash: string
): Promise<boolean> {
  return new Promise((resolve) => {
    const parts = storedHash.split(":");
    if (parts.length !== 3 || parts[0] !== "scrypt") {
      resolve(false);
      return;
    }
    const [, salt, expectedHex] = parts;
    if (!salt || !expectedHex) {
      resolve(false);
      return;
    }
    crypto.scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 }, (err, key) => {
      if (err) {
        resolve(false);
        return;
      }
      const expectedBuf = Buffer.from(expectedHex, "hex");
      if (expectedBuf.length !== key.length) {
        resolve(false);
        return;
      }
      resolve(crypto.timingSafeEqual(key, expectedBuf));
    });
  });
}

export async function registerUserAccount(
  usernameRaw: unknown,
  passwordRaw: unknown,
  confirmPasswordRaw: unknown
): Promise<
  | { ok: true; user: { id: string; username: string; createdAt: string } }
  | { ok: false; status: number; error: string }
> {
  const userCheck = validateUsernameInput(usernameRaw);
  if (!userCheck.ok) {
    return { ok: false, status: 400, error: userCheck.error };
  }

  const passCheck = validatePasswordInput(passwordRaw);
  if (!passCheck.ok) {
    return { ok: false, status: 400, error: passCheck.error };
  }

  if (
    typeof confirmPasswordRaw !== "string" ||
    confirmPasswordRaw !== passCheck.password
  ) {
    return {
      ok: false,
      status: 400,
      error: "Password and Confirm Password do not match.",
    };
  }

  let result:
    | { ok: true; user: { id: string; username: string; createdAt: string } }
    | { ok: false; status: number; error: string } = {
    ok: false,
    status: 503,
    error: "Authentication backend storage is unavailable.",
  };

  const op = writeQueue.then(async () => {
    let users: StoredUser[];
    try {
      users = readUsersFromDisk();
    } catch {
      result = {
        ok: false,
        status: 503,
        error: "Authentication backend storage is unavailable.",
      };
      return;
    }

    const normalized = userCheck.username.toLowerCase();
    const exists = users.some((u) => u.normalizedUsername === normalized);
    if (exists) {
      result = {
        ok: false,
        status: 409,
        error: "That username is already taken. Please choose another username.",
      };
      return;
    }

    const passwordHash = await hashPasswordScrypt(passCheck.password);
    const createdAt = new Date().toISOString();
    const id = crypto.randomUUID();

    const newUser: StoredUser = {
      id,
      username: userCheck.username,
      normalizedUsername: normalized,
      passwordHash,
      createdAt,
    };

    try {
      writeUsersToDisk([...users, newUser]);
      result = {
        ok: true,
        user: {
          id: newUser.id,
          username: newUser.username,
          createdAt: newUser.createdAt,
        },
      };
    } catch {
      result = {
        ok: false,
        status: 503,
        error: "Authentication backend storage is unavailable.",
      };
    }
  });

  writeQueue = op.catch(() => {});
  await op;
  return result;
}

export async function authenticateUserAccount(
  usernameRaw: unknown,
  passwordRaw: unknown
): Promise<
  | { ok: true; user: { id: string; username: string; createdAt: string } }
  | { ok: false; status: number; error: string }
> {
  if (typeof usernameRaw !== "string" || !usernameRaw.trim()) {
    return { ok: false, status: 400, error: "Please enter your username." };
  }
  if (typeof passwordRaw !== "string" || !passwordRaw) {
    return { ok: false, status: 400, error: "Please enter your password." };
  }

  let users: StoredUser[];
  try {
    users = readUsersFromDisk();
  } catch {
    return {
      ok: false,
      status: 503,
      error: "Authentication backend storage is unavailable.",
    };
  }

  const normalized = usernameRaw.trim().toLowerCase();
  const user = users.find((u) => u.normalizedUsername === normalized);

  if (!user) {
    // Perform dummy scrypt work to avoid timing leaks on unknown usernames
    await verifyPasswordScrypt(
      passwordRaw,
      "scrypt:00000000000000000000000000000000:" + "00".repeat(64)
    );
    return {
      ok: false,
      status: 401,
      error: "Incorrect username or password.",
    };
  }

  const valid = await verifyPasswordScrypt(passwordRaw, user.passwordHash);
  if (!valid) {
    return {
      ok: false,
      status: 401,
      error: "Incorrect username or password.",
    };
  }

  return {
    ok: true,
    user: {
      id: user.id,
      username: user.username,
      createdAt: user.createdAt,
    },
  };
}

export function createSessionToken(user: {
  id: string;
  username: string;
}): { token: string; expiresAt: string } {
  const nowSec = Math.floor(Date.now() / 1000);
  const expSec = nowSec + SESSION_TTL_SECONDS;
  const payload: SessionPayload = {
    sub: user.username,
    uid: user.id,
    jti: crypto.randomUUID(),
    iat: nowSec,
    exp: expSec,
  };

  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const sigB64 = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payloadB64)
    .digest("base64url");

  return {
    token: `${payloadB64}.${sigB64}`,
    expiresAt: new Date(expSec * 1000).toISOString(),
  };
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  try {
    const expectedSig = crypto
      .createHmac("sha256", getSessionSecret())
      .update(payloadB64)
      .digest();
    const providedSig = Buffer.from(sigB64, "base64url");
    if (expectedSig.length !== providedSig.length) return null;
    if (!crypto.timingSafeEqual(expectedSig, providedSig)) return null;

    const decoded = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8")
    ) as Partial<SessionPayload>;

    if (
      typeof decoded.sub !== "string" ||
      typeof decoded.uid !== "string" ||
      typeof decoded.jti !== "string" ||
      typeof decoded.exp !== "number"
    ) {
      return null;
    }

    const nowSec = Math.floor(Date.now() / 1000);
    if (decoded.exp <= nowSec) return null;
    if (revokedTokenIds.has(decoded.jti)) return null;

    return decoded as SessionPayload;
  } catch {
    return null;
  }
}

export function revokeSessionToken(token: string | undefined): void {
  const payload = verifySessionToken(token);
  if (payload) {
    revokedTokenIds.add(payload.jti);
  }
}

export function parseCookieHeader(
  cookieHeader: string | undefined
): Record<string, string> {
  const map: Record<string, string> = {};
  if (!cookieHeader) return map;
  for (const part of cookieHeader.split(";")) {
    const eqIndex = part.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    const val = part.slice(eqIndex + 1).trim();
    if (key) {
      map[key] = decodeURIComponent(val);
    }
  }
  return map;
}

export function buildSessionCookieHeader(
  token: string,
  isHttps: boolean
): string {
  const base = `${SESSION_COOKIE_NAME}=${encodeURIComponent(
    token
  )}; Path=/; HttpOnly; Max-Age=${SESSION_TTL_SECONDS}`;
  if (isHttps) {
    return `${base}; Secure; SameSite=None; Partitioned`;
  }
  return `${base}; SameSite=Lax`;
}

export function buildClearSessionCookieHeader(isHttps: boolean): string {
  const base = `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; Max-Age=0`;
  if (isHttps) {
    return `${base}; Secure; SameSite=None; Partitioned`;
  }
  return `${base}; SameSite=Lax`;
}
