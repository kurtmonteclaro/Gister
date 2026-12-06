"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/server/auth/account";

export async function saveDisplayName(form: FormData) {
  const { client, user } = await requireUser();
  const name = z.string().trim().max(80).safeParse(form.get("display_name"));
  if (!name.success) redirect("/settings?error=name");
  const { error } = await client
    .from("profiles")
    .update({ display_name: name.data || null })
    .eq("id", user.id)
    .select("id")
    .single();
  if (error) redirect("/settings?error=save");
  revalidatePath("/", "layout");
  redirect("/settings?saved=name");
}
export async function saveSeverity(form: FormData) {
  const { client, user } = await requireUser();
  const severity = z
    .enum(["all", "info", "low", "medium", "high", "critical"])
    .safeParse(form.get("severity"));
  if (!severity.success) redirect("/settings?error=severity");
  const { error } = await client
    .from("user_settings")
    .update({
      default_severity: severity.data === "all" ? null : severity.data,
    })
    .eq("id", user.id)
    .select("id")
    .single();
  if (error) redirect("/settings?error=save");
  revalidatePath("/security");
  redirect("/settings?saved=severity");
}
