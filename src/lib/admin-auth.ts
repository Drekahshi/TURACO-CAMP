import crypto from "node:crypto";
import { cookies } from "next/headers";
import { env } from "./env";

const COOKIE = "admin_session";

/** Returns true when the request carries a valid admin session cookie. */
export async function isAdminAuthenticated(): Promise<boolean> {
  const jar = await cookies();
  const value = jar.get(COOKIE)?.value;
  if (!value) return false;
  try {
    const a = Buffer.from(value, "utf8");
    const b = Buffer.from(env.ADMIN_SECRET, "utf8");
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

/** Verifies a plain-text password string against ADMIN_SECRET. */
export function verifyAdminPassword(password: string): boolean {
  try {
    const a = Buffer.from(password, "utf8");
    const b = Buffer.from(env.ADMIN_SECRET, "utf8");
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export { COOKIE as ADMIN_COOKIE };
