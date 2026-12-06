import { NextResponse, type NextRequest } from "next/server";
import { authDestination } from "@/lib/auth-destination";
import { authConfig } from "@/server/auth/config";
import { ssrClient } from "@/server/auth/client";
import {
  encryptedCookies,
  sessionName,
  type Write,
} from "@/server/auth/cookie-store";

export async function GET(request: NextRequest) {
  const next = authDestination(request.cookies.get("gister-return")?.value);
  const failure = "/sign-in?error=callback&next=" + encodeURIComponent(next);
  let origin: string | undefined;
  let destination = failure;
  const writes: Write[] = [];
  try {
    const config = authConfig();
    origin = config.origin;
    const secure = origin.startsWith("https:");
    const adapter = encryptedCookies(
      () => request.cookies.getAll(),
      (batch) => writes.push(...batch),
      config.key,
      secure,
    );
    const code = request.nextUrl.searchParams.get("code");
    if (code && !request.nextUrl.searchParams.has("error")) {
      // The exchange client can only read the PKCE verifier. Its full session, including
      // provider credentials, never reaches response cookies or persistent storage.
      const exchange = ssrClient({
        encode: "tokens-only",
        getAll: async () =>
          ((await adapter.getAll()) ?? []).filter(
            (c) => c.name === sessionName + "-code-verifier",
          ),
        setAll: () => {},
      });
      const { data, error } = await exchange.auth.exchangeCodeForSession(code);
      if (!error && data.session) {
        const client = ssrClient(adapter);
        const result = await client.auth.setSession({
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token,
        });
        if (!result.error && result.data.user) destination = next;
      }
    }
  } catch {
    /* Show an actionable error without reflecting provider messages. */
  }
  const response = origin
    ? NextResponse.redirect(new URL(destination, origin), 303)
    : new NextResponse(null, { status: 303, headers: { Location: failure } });
  if (destination === next)
    for (const cookie of writes)
      response.cookies.set(cookie.name, cookie.value, cookie.options);
  response.cookies.set("gister-return", "", {
    path: "/auth/callback",
    maxAge: 0,
  });
  for (const { name } of request.cookies.getAll())
    if (
      name.startsWith(sessionName + "-") &&
      /-code-verifier(?:-tail)?$/.test(name)
    )
      response.cookies.set(name, "", { path: "/", maxAge: 0 });
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
