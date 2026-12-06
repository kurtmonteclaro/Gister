import "server-only";
import { z } from "zod";
import { getServerSettings } from "@/server/config/env";

const origin = z.url().refine((value) => {
  const url = new URL(value);
  return (
    url.origin === value &&
    (url.protocol === "https:" ||
      (url.protocol === "http:" &&
        ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)))
  );
});
export function authConfig() {
  const settings = getServerSettings("supabase");
  const site = origin.safeParse(process.env.APP_ORIGIN);
  const key = process.env.SESSION_ENCRYPTION_KEY;
  if (
    !origin.safeParse(settings.SUPABASE_URL.replace(/\/$/, "")).success ||
    !site.success ||
    !key ||
    !/^[0-9a-f]{64}$/i.test(key) ||
    !settings.SUPABASE_PUBLISHABLE_KEY.startsWith("sb_publishable_")
  )
    throw new Error(
      "Invalid authentication configuration. Check the setup guide.",
    );
  return { ...settings, origin: site.data, key: Buffer.from(key, "hex") };
}
