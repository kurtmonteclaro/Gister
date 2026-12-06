"use server";
import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/server/auth/account";
import { authConfig } from "@/server/auth/config";
import { serverClient } from "@/server/auth/client";
import { connectedGitHub, displayError } from "@/server/github/workspace";
import { persist, remove } from "@/server/github/storage";

export async function connectAccount() {
  await requireUser();
  const origin = authConfig().origin;
  const { data, error } = await (
    await serverClient(true)
  ).auth.signInWithOAuth({
    provider: "github",
    options: {
      skipBrowserRedirect: true,
      scopes: "read:user user:email",
      redirectTo: origin + "/auth/github/callback",
    },
  });
  redirect(
    error || !data.url ? "/repositories/connect?notice=connection" : data.url,
  );
}

export async function importRepositories(form: FormData) {
  const { user } = await requireUser();
  const ids = z
    .array(
      z
        .string()
        .regex(/^[1-9]\d{0,15}$/)
        .transform(Number)
        .pipe(z.number().int().positive()),
    )
    .min(1)
    .max(20)
    .safeParse(form.getAll("repository"));
  if (!ids.success)
    return { error: "Select between one and twenty repositories." };
  try {
    const started = new Date().toISOString();
    const { api, connection } = await connectedGitHub(user.id);
    const rows = [];
    for (const id of [...new Set(ids.data)].sort((a, b) => a - b))
      rows.push(await api.repository(id));
    await persist(user.id, connection, rows, started);
  } catch (error) {
    return { error: displayError(error) };
  }
  revalidatePath("/repositories");
  revalidatePath("/dashboard");
  redirect("/repositories");
}
export async function changeRepository(form: FormData) {
  const { client, user } = await requireUser();
  const input = z
    .object({ id: z.uuid(), action: z.enum(["sync", "remove"]) })
    .safeParse(Object.fromEntries(form));
  if (!input.success) return { error: "Invalid repository selection." };
  try {
    const { data: row, error } = await client
      .from("repositories")
      .select("id,github_repository_id")
      .eq("id", input.data.id)
      .eq("owner_id", user.id)
      .single();
    if (error || !row) return { error: "Repository unavailable." };
    if (input.data.action === "remove") await remove(user.id, row.id);
    else {
      const started = new Date().toISOString();
      const { connection, api } = await connectedGitHub(user.id);
      await persist(
        user.id,
        connection,
        [await api.repository(row.github_repository_id)],
        started,
        row.id,
      );
    }
  } catch (error) {
    return { error: displayError(error) };
  }
  revalidatePath("/repositories");
  revalidatePath("/dashboard");
  return { error: null };
}
