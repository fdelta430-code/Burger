import { NextRequest, NextResponse } from "next/server";
import { makeSession, sessionCookieName, type Role } from "@/lib/session";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const pin = body?.pin;
  if (typeof pin !== "string" || pin.length < 1 || pin.length > 30) {
    return NextResponse.json({ error: "Enter your PIN." }, { status: 400 });
  }

  let role: Role | null = null;
  if (process.env.ADMIN_PIN && pin === process.env.ADMIN_PIN) role = "admin";
  else if (process.env.DRIVER_PIN && pin === process.env.DRIVER_PIN) role = "driver";

  if (!role) return NextResponse.json({ error: "Incorrect PIN. Try again." }, { status: 401 });

  const response = NextResponse.json({ role });
  response.cookies.set(sessionCookieName, makeSession(role), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return response;
}
