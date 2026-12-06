import "server-only";
import { createServerClient, type CookieMethodsServer } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/lib/database.types";
import { authConfig } from "./config";
import { encryptedCookies, sessionName } from "./cookie-store";

export function ssrClient(adapter: CookieMethodsServer) {
  const config = authConfig();
  return createServerClient<Database>(
    config.SUPABASE_URL,
    config.SUPABASE_PUBLISHABLE_KEY,
    {
      cookieOptions: { name: sessionName },
      cookies: adapter,
      global: {
        fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }),
      },
    },
  );
}

export async function serverClient(writable = false) {
  const jar = await cookies();
  const config = authConfig();
  return ssrClient(
    encryptedCookies(
      () => jar.getAll(),
      (batch) => {
        // Proxy persists refreshes for read-only Server Components.
        if (writable)
          for (const cookie of batch)
            jar.set(cookie.name, cookie.value, cookie.options);
      },
      config.key,
      config.origin.startsWith("https:"),
    ),
  );
}
