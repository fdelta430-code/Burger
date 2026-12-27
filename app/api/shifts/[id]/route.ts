import { getRole } from "@/lib/session";
import { getSupabase } from "@/lib/supabase";
import { error } from "@/lib/http";

export async function PATCH(_request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await getRole())) return error("Please sign in.", 401);

  const { id } = await context.params;
  const { data, error: updateError } = await getSupabase()
    .from("work_shifts")
    .update({ ended_at: new Date().toISOString() })
    .eq("id", id)
    .is("ended_at", null)
    .select("id,driver_id,started_at,ended_at")
    .maybeSingle();

  if (updateError) return error(updateError.message, 500);
  if (!data) return error("This shift has already ended or could not be found.", 409);

  return Response.json({ shift: data });
}
