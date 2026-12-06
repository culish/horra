import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { dbConfigured, execute, query } from "@/lib/db";

/**
 * Staff accounts for /admin.
 *
 * - Passwords: scrypt with a random salt per user.
 * - Sessions: a random token in an httpOnly cookie; only its SHA-256 is stored, so a leaked
 *   database can't be used to log in. Deactivating a user or changing their password ends
 *   their sessions at once.
 */

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

export const SESSION_COOKIE = "horra_admin";
const SESSION_DAYS = 7;

export const roles = ["admin", "staff", "viewer"] as const;
export type Role = (typeof roles)[number];
export const isRole = (v: unknown): v is Role => typeof v === "string" && (roles as readonly string[]).includes(v);

export const roleLabels: Record<Role, string> = {
  admin: "Admin",
  staff: "Staf",
  viewer: "Hanya lihat",
};

export const roleDescriptions: Record<Role, string> = {
  admin: "Semua fitur, termasuk kelola user dan hapus data.",
  staff: "Lihat dan ubah pembayaran dan inquiry, buat link pembayaran, unggah dokumen dan catatan.",
  viewer: "Hanya bisa melihat pembayaran dan inquiry.",
};

/** What each role may do. Every page and server action checks one of these. */
const permissions = {
  view: ["admin", "staff", "viewer"],
  edit: ["admin", "staff"],
  delete: ["admin"],
  manageUsers: ["admin"],
} as const satisfies Record<string, readonly Role[]>;
export type Permission = keyof typeof permissions;

export const can = (role: Role, p: Permission) => (permissions[p] as readonly Role[]).includes(role);

export type SessionUser = { id: number; email: string; name: string; role: Role };

// ---------------------------------------------------------------------------------------------
// Passwords

export const MIN_PASSWORD = 10;

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString("base64")}$${hash.toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [scheme, salt, hash] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64");
  const given = await scrypt(password, Buffer.from(salt, "base64"), expected.length);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

// A hash to compare against when the email is unknown, so timing doesn't reveal which emails exist.
let dummyHash: Promise<string> | undefined;
const getDummyHash = () => (dummyHash ??= hashPassword(randomBytes(12).toString("hex")));

// ---------------------------------------------------------------------------------------------
// Login throttling: 8 failed attempts per email or IP in 15 minutes.
// shortcut: counts live in memory per process (reset on restart), move to the database if the app runs on several instances.

const attempts = new Map<string, { count: number; until: number }>();
const WINDOW = 15 * 60 * 1000;

export function tooManyAttempts(keys: string[]) {
  const now = Date.now();
  return keys.some((k) => {
    const a = attempts.get(k);
    return a && a.until > now && a.count >= 8;
  });
}

function recordFailure(keys: string[]) {
  const now = Date.now();
  for (const k of keys) {
    const a = attempts.get(k);
    if (!a || a.until < now) attempts.set(k, { count: 1, until: now + WINDOW });
    else a.count++;
  }
  if (attempts.size > 5000) for (const [k, a] of attempts) if (a.until < now) attempts.delete(k);
}

// ---------------------------------------------------------------------------------------------
// Sessions

const tokenHash = (token: string) => createHash("sha256").update(token).digest("hex");

export async function checkCredentials(email: string, password: string, ip: string) {
  const keys = [`e:${email.toLowerCase()}`, `i:${ip}`];
  if (tooManyAttempts(keys)) return { ok: false as const, reason: "throttled" as const };

  const [user] = await query<{ id: number; password_hash: string; active: number }>(
    "SELECT id, password_hash, active FROM users WHERE email = ?",
    [email.toLowerCase()],
  );
  const valid = await verifyPassword(password, user?.password_hash ?? (await getDummyHash()));
  if (!user || !valid || !user.active) {
    recordFailure(keys);
    return { ok: false as const, reason: "invalid" as const };
  }
  for (const k of keys) attempts.delete(k);
  return { ok: true as const, userId: user.id };
}

export async function startSession(userId: number) {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await execute("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)", [
    tokenHash(token),
    userId,
    expires,
  ]);
  await execute("UPDATE users SET last_login_at = UTC_TIMESTAMP() WHERE id = ?", [userId]);
  await execute("DELETE FROM sessions WHERE expires_at < UTC_TIMESTAMP()");
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token && dbConfigured()) await execute("DELETE FROM sessions WHERE token_hash = ?", [tokenHash(token)]);
  jar.delete(SESSION_COOKIE);
}

export async function endSessionsFor(userId: number) {
  await execute("DELETE FROM sessions WHERE user_id = ?", [userId]);
}

/** The signed-in staff member, or null. */
export async function getSessionUser(): Promise<SessionUser | null> {
  if (!dbConfigured()) return null;
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const [row] = await query<{ id: number; email: string; name: string; role: string }>(
    `SELECT u.id, u.email, u.name, u.role FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > UTC_TIMESTAMP() AND u.active = 1`,
    [tokenHash(token)],
  );
  if (!row || !isRole(row.role)) return null;
  return { id: row.id, email: row.email, name: row.name, role: row.role };
}

/** For pages and server actions: redirects to login, or to the dashboard when the role lacks the permission. */
export async function requireUser(permission: Permission = "view"): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/admin/login");
  if (!can(user.role, permission)) redirect("/admin?denied=1");
  return user;
}

export async function userCount() {
  const [row] = await query<{ n: number }>("SELECT COUNT(*) AS n FROM users");
  return Number(row?.n ?? 0);
}
