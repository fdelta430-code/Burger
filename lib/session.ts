import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export type Role = "driver" | "admin";
export const sessionCookieName = "burger_session";

function secret() {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 32) {
    throw new Error("SESSION_SECRET must be at least 32 characters.");
  }
  return value;
}

function signature(payload: string) {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function makeSession(role: Role) {
  const payload = Buffer.from(JSON.stringify({
    role,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  })).toString("base64url");

  return payload + "." + signature(payload);
}

export async function getRole(): Promise<Role | null> {
  const token = (await cookies()).get(sessionCookieName)?.value;
  if (!token) return null;

  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;

  try {
    const expected = Buffer.from(signature(payload));
    const actual = Buffer.from(sig);
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;

    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (data.exp < Date.now() || !["driver", "admin"].includes(data.role)) return null;
    return data.role as Role;
  } catch {
    return null;
  }
}
