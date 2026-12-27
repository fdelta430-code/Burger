import { getRole } from "@/lib/session";
import { getSupabase } from "@/lib/supabase";
import { error } from "@/lib/http";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await getRole())) return error("Please sign in.", 401);

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const tip = body?.tip === undefined || body?.tip === null || body?.tip === "" ? NaN : Number(body.tip);

  if (!Number.isSafeInteger(tip) || tip < 0 || tip > 10000) {
    return error("Tip must be a whole number between 0 and 10,000 ₪.");
  }

  const { data, error: updateError } = await getSupabase()
    .from("deliveries")
    .update({ tip })
    .eq("id", id)
    .select("id,driver_id,city,price,tip,delivered_at")
    .single();

  if (updateError) return error(updateError.message, updateError.code === "PGRST116" ? 404 : 500);
  return Response.json({ delivery: data });
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  if ((await getRole()) !== "admin") return error("Only the owner can delete deliveries.", 403);
  const { id } = await context.params;
  const { error: deleteError } = await getSupabase().from("deliveries").delete().eq("id", id);
  if (deleteError) return error(deleteError.message, 500);
  return Response.json({ ok: true });
}
