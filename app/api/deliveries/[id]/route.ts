import { getRole } from "@/lib/session";
import { getSupabase } from "@/lib/supabase";
import { error } from "@/lib/http";

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  if ((await getRole()) !== "admin") return error("Only the owner can delete deliveries.", 403);
  const { id } = await context.params;
  const { error: deleteError } = await getSupabase().from("deliveries").delete().eq("id", id);
  if (deleteError) return error(deleteError.message, 500);
  return Response.json({ ok: true });
}
