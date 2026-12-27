import { NextResponse } from "next/server";
import { getRole } from "@/lib/session";
import { getSupabase } from "@/lib/supabase";
import { error } from "@/lib/http";

export async function POST(request: Request) {
  if (!(await getRole())) return error("Please sign in.", 401);

  const body = await request.json().catch(() => null);
  if (typeof body?.driver_id !== "string") return error("Select a delivery person.");

  const db = getSupabase();
  const { data: driver, error: driverError } = await db
    .from("drivers")
    .select("id")
    .eq("id", body.driver_id)
    .eq("is_active", true)
    .single();

  if (driverError || !driver) return error("The selected driver is not active or does not exist.");

  const { data: existing, error: existingError } = await db
    .from("work_shifts")
    .select("id")
    .eq("driver_id", body.driver_id)
    .is("ended_at", null)
    .maybeSingle();

  if (existingError) return error(existingError.message, 500);
  if (existing) return error("This driver already has an active shift.", 409);

  const { data, error: insertError } = await db
    .from("work_shifts")
    .insert({ driver_id: body.driver_id })
    .select("id,driver_id,started_at,ended_at")
    .single();

  if (insertError) {
    if (insertError.code === "23505") return error("This driver already has an active shift.", 409);
    return error(insertError.message, 500);
  }

  return NextResponse.json({ shift: data }, { status: 201 });
}
