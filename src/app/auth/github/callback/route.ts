import { NextResponse, type NextRequest } from "next/server";
import { authConfig } from "@/server/auth/config";
import { encryptedCookies, sessionName } from "@/server/auth/cookie-store";
import { serverClient, ssrClient } from "@/server/auth/client";
import { githubAccount } from "@/server/github/service";
import { saveCredential } from "@/server/github/storage";

export async function GET(request: NextRequest) {
  const config = authConfig();
  let success = false;
  try {
    const session = await serverClient(true);
    const {
      data: { user },
    } = await session.auth.getUser();
    const code = request.nextUrl.searchParams.get("code");
    if (
      user &&
      code &&
      code.length <= 512 &&
      !request.nextUrl.searchParams.has("error")
    ) {
      const jar = encryptedCookies(
        () => request.cookies.getAll(),
        () => {},
        config.key,
        config.origin.startsWith("https:"),
      );
      const exchange = ssrClient({
        encode: "tokens-only",
        getAll: async () =>
          ((await jar.getAll()) ?? []).filter(
            (c) => c.name === sessionName + "-code-verifier",
          ),
        setAll: () => {},
      });
      const { data, error } = await exchange.auth.exchangeCodeForSession(code);
      if (!error && data.user?.id === user.id && data.session?.provider_token) {
        const account = await githubAccount(data.session.provider_token);
        // The foreign key additionally requires an Auth-synchronized identity for this exact account.
        await saveCredential(
          user.id,
          String(account.id),
          data.session.provider_token,
        );
        const renewed = await session.auth.setSession({
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token,
        });
        success = !renewed.error && renewed.data.user?.id === user.id;
      }
    }
  } catch {
    /* Never reflect OAuth or database errors in a browser response. */
  }
  const response = NextResponse.redirect(
    new URL(
      "/repositories/connect" + (success ? "" : "?notice=connection"),
      config.origin,
    ),
    303,
  );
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
