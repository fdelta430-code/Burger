import { getRole } from "@/lib/session";
import { getSupabase } from "@/lib/supabase";
import { error } from "@/lib/http";

export async function PATCH(request: Request) {
  if ((await getRole()) !== "admin") return error("Only the owner can change prices.", 403);
  const body = await request.json().catch(() => null);
  if (!Array.isArray(body?.cities)) return error("Invalid city settings.");

  const updates = body.cities.map((city: { city: string; price: number }) => ({
    city: String(city.city).trim(),
    price: Number(city.price),
  }));
  if (
    updates.some((city: { city: string; price: number }) =>
      !city.city || !Number.isFinite(city.price) || city.price < 0 || city.price > 10000
    )
  ) return error("Check the city names and prices.");

  const db = getSupabase();
  for (const item of updates) {
    const { error: upsertError } = await db.from("app_settings").upsert(item, { onConflict: "city" });
    if (upsertError) return error(upsertError.message, 500);
  }

  return Response.json({ ok: true });
}
