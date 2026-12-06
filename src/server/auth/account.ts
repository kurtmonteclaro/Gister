import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { serverClient } from "./client";

export const requireUser = cache(async () => {
  const client = await serverClient();
  const {
    data: { user },
    error,
  } = await client.auth.getUser();
  if (error || !user) redirect("/sign-in");
  return { client, user };
});

export const readProfile = cache(async () => {
  const { client, user } = await requireUser();
  const { data, error } = await client
    .from("profiles")
    .select("display_name,provider_name")
    .eq("id", user.id)
    .single();
  if (error) throw new Error("Account profile unavailable.");
  return {
    name: data.display_name ?? data.provider_name,
    displayName: data.display_name,
    email: user.email,
  };
});
export const readSettings = cache(async () => {
  const { client, user } = await requireUser();
  const { data, error } = await client
    .from("user_settings")
    .select("default_severity")
    .eq("id", user.id)
    .single();
  if (error) throw new Error("Account settings unavailable.");
  return data;
});
