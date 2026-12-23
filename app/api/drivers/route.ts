import { getRole } from "@/lib/session";
import { getSupabase } from "@/lib/supabase";
import { error } from "@/lib/http";

export async function POST(request: Request) {
  if ((await getRole()) !== "admin") return error("Only the owner can manage drivers.", 403);
  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (!name || name.length > 60) return error("Enter a driver name (up to 60 characters).");

  const { data, error: insertError } = await getSupabase()
    .from("drivers").insert({ name }).select("id,name,is_active").single();
  if (insertError) return error(insertError.message, 500);
  return Response.json({ driver: data }, { status: 201 });
}
