import { getRole } from "@/lib/session";
import { getSupabase } from "@/lib/supabase";
import { error } from "@/lib/http";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if ((await getRole()) !== "admin") return error("Only the owner can manage drivers.", 403);
  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const update: { name?: string; is_active?: boolean } = {};

  if (typeof body?.name === "string") {
    const name = body.name.trim();
    if (!name || name.length > 60) return error("Enter a valid driver name.");
    update.name = name;
  }
  if (typeof body?.is_active === "boolean") update.is_active = body.is_active;
  if (!Object.keys(update).length) return error("Nothing to update.");

  const { data, error: updateError } = await getSupabase()
    .from("drivers").update(update).eq("id", id).select("id,name,is_active").single();
  if (updateError) return error(updateError.message, 500);
  return Response.json({ driver: data });
}
