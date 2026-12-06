import { NextResponse, type NextRequest } from "next/server";
import { authDestination } from "@/lib/auth-destination";
import { authConfig } from "@/server/auth/config";
import { encryptedCookies, type Write } from "@/server/auth/cookie-store";
import { ssrClient } from "@/server/auth/client";

export async function proxy(request: NextRequest) {
  const loginPage = request.nextUrl.pathname === "/sign-in";
  const path = authDestination(request.nextUrl.pathname);
  const params = new URLSearchParams({ next: path });
  let siteOrigin: string | undefined;
  const writes: Write[] = [];
  let authenticated = false;
  try {
    const config = authConfig();
    siteOrigin = config.origin;
    const client = ssrClient(
      encryptedCookies(
        () => request.cookies.getAll(),
        (batch) => {
          for (const cookie of batch) {
            if (cookie.value) request.cookies.set(cookie.name, cookie.value);
            else request.cookies.delete(cookie.name);
            writes.push(cookie);
          }
        },
        config.key,
        config.origin.startsWith("https:"),
      ),
    );
    const { data, error } = await client.auth.getUser();
    authenticated = !error && !!data.user;
    if (error && error.status && error.status >= 500)
      params.set("error", "unavailable");
  } catch {
    params.set("error", "unavailable");
  }
  let response: NextResponse;
  if (
    loginPage &&
    authenticated &&
    request.method === "GET" &&
    !request.nextUrl.searchParams.has("error")
  ) {
    response = NextResponse.redirect(
      new URL(
        authDestination(request.nextUrl.searchParams.get("next")),
        siteOrigin,
      ),
      303,
    );
  } else if (loginPage || authenticated) {
    response = NextResponse.next({ request: { headers: request.headers } });
  } else {
    const loginPath = "/sign-in?" + params.toString();
    response = siteOrigin
      ? NextResponse.redirect(new URL(loginPath, siteOrigin), 303)
      : new NextResponse(
          "Workspace sign-in is unavailable. Check the authentication setup in docs/AUTH_SETUP.md.",
          {
            status: 503,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
          },
        );
  }
  for (const cookie of writes)
    response.cookies.set(cookie.name, cookie.value, cookie.options);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
export const config = {
  matcher: [
    "/sign-in",
    "/dashboard/:path*",
    "/repositories/:path*",
    "/reviews/:path*",
    "/security/:path*",
    "/pull-requests/:path*",
    "/assistant/:path*",
    "/settings/:path*",
    "/guide/:path*",
    "/findings/:path*",
  ],
};
