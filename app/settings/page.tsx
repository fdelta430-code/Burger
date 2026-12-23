import { redirect } from "next/navigation";
import { getRole } from "@/lib/session";
import SettingsClient from "@/components/settings-client";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  if ((await getRole()) !== "admin") redirect("/");
  return <SettingsClient />;
}
