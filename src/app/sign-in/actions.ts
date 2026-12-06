"use server";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { authConfig } from "@/server/auth/config";
import { serverClient } from "@/server/auth/client";
import { authDestination } from "@/lib/auth-destination";

export async function startGitHub(form: FormData) {
  const next = authDestination(form.get("next"));
  let destination: string;
  try {
    const config = authConfig();
    const client = await serverClient(true);
    const { data, error } = await client.auth.signInWithOAuth({
      provider: "github",
      options: {
        redirectTo: config.origin + "/auth/callback",
        skipBrowserRedirect: true,
      },
    });
    if (error || !data.url) throw new Error("OAuth unavailable");
    (await cookies()).set("gister-return", next, {
      httpOnly: true,
      secure: config.origin.startsWith("https:"),
      sameSite: "lax",
      path: "/auth/callback",
      maxAge: 600,
    });
    destination = data.url;
  } catch {
    destination = "/sign-in?error=unavailable&next=" + encodeURIComponent(next);
  }
  redirect(destination);
}

export async function signOut() {
  const client = await serverClient(true);
  const { error } = await client.auth.signOut({ scope: "local" });
  if (error) redirect("/settings?error=signout");
  redirect("/sign-in");
}
