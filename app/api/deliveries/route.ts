import { NextResponse } from "next/server";
import { getRole } from "@/lib/session";
import { getSupabase } from "@/lib/supabase";
import { error } from "@/lib/http";

export async function POST(request: Request) {
  if (!(await getRole())) return error("Please sign in.", 401);
  const body = await request.json().catch(() => null);
  if (!body?.driver_id || !body?.city) return error("Choose a driver and a city.");

  const tip = body.tip === undefined || body.tip === null || body.tip === "" ? 0 : Number(body.tip);
  if (!Number.isSafeInteger(tip) || tip < 0 || tip > 10000) {
    return error("Tip must be a whole number between 0 and 10,000 ₪.");
  }

  const db = getSupabase();
  const [driver, city] = await Promise.all([
    db.from("drivers").select("id").eq("id", body.driver_id).eq("is_active", true).single(),
    db.from("app_settings").select("city,price").eq("city", body.city).single(),
  ]);

  if (driver.error || city.error) return error("The selected driver or city is not available.");

  const { data, error: insertError } = await db.from("deliveries").insert({
    driver_id: body.driver_id,
    city: city.data.city,
    price: city.data.price,
    tip,
  }).select("id,driver_id,city,price,tip,delivered_at,created_at").single();

  if (insertError) return error(insertError.message, 500);
  return NextResponse.json({ delivery: data }, { status: 201 });
}
