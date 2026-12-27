import { NextResponse } from "next/server";
import { getRole } from "@/lib/session";
import { getSupabase } from "@/lib/supabase";
import { error } from "@/lib/http";

export const dynamic = "force-dynamic";

function israelDayBounds(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  if (!year || !month || !day || month < 1 || month > 12 || day < 1 || day > 31) {
    throw new Error("Invalid date.");
  }

  function offsetMinutes(value: string) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Jerusalem",
      timeZoneName: "shortOffset",
    }).formatToParts(new Date(value + "T12:00:00Z"));
    const zone = parts.find((part) => part.type === "timeZoneName")?.value || "GMT+2";
    const match = zone.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/);
    if (!match) return 120;
    const minutes = Number(match[2]) * 60 + Number(match[3] || 0);
    return match[1] === "-" ? -minutes : minutes;
  }

  const nextDate = new Date(Date.UTC(year, month - 1, day + 1)).toISOString().slice(0, 10);
  const start = new Date(Date.UTC(year, month - 1, day) - offsetMinutes(date) * 60_000);
  const end = new Date(Date.UTC(year, month - 1, day + 1) - offsetMinutes(nextDate) * 60_000);
  return { start: start.toISOString(), end: end.toISOString() };
}

export async function GET(request: Request) {
  if (!(await getRole())) return error("Please sign in.", 401);

  const { searchParams } = new URL(request.url);
  const date = searchParams.get("date") || new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jerusalem",
  }).format(new Date());

  let bounds: { start: string; end: string };
  try {
    bounds = israelDayBounds(date);
  } catch {
    return error("Invalid date. Use YYYY-MM-DD.");
  }

  const db = getSupabase();
  const [driversResult, deliveriesResult, settingsResult, shiftsResult, activeShiftsResult] = await Promise.all([
    db.from("drivers").select("id,name,is_active,created_at").order("name"),
    db.from("deliveries")
      .select("id,driver_id,city,price,tip,delivered_at,created_at,drivers(name)")
      .gte("delivered_at", bounds.start)
      .lt("delivered_at", bounds.end)
      .order("delivered_at", { ascending: false }),
    db.from("app_settings").select("city,price").order("city"),
    db.from("work_shifts")
      .select("id,driver_id,started_at,ended_at,drivers(name)")
      .gte("started_at", bounds.start)
      .lt("started_at", bounds.end)
      .order("started_at", { ascending: false }),
    db.from("work_shifts")
      .select("id,driver_id,started_at,ended_at,drivers(name)")
      .is("ended_at", null)
      .order("started_at", { ascending: false }),
  ]);

  const failure = driversResult.error || deliveriesResult.error || settingsResult.error;
  if (failure) return error(failure.message, 500);

  const shiftErrors = [shiftsResult.error, activeShiftsResult.error].filter(Boolean);
  const shiftSchemaMissing = shiftErrors.some((item: any) =>
    item.code === "PGRST205" ||
    item.code === "42P01" ||
    (typeof item.message === "string" && item.message.toLowerCase().includes("work_shifts"))
  );
  if (shiftErrors.length && !shiftSchemaMissing) {
    return error(shiftErrors[0]?.message || "Could not load work shifts.", 500);
  }

  return NextResponse.json({
    drivers: driversResult.data,
    deliveries: deliveriesResult.data,
    cities: settingsResult.data,
    shifts: shiftSchemaMissing ? [] : shiftsResult.data,
    activeShifts: shiftSchemaMissing ? [] : activeShiftsResult.data,
    shiftSchemaMissing,
    date,
  });
}
