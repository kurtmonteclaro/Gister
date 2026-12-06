import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import type { CookieMethodsServer, CookieOptions } from "@supabase/ssr";

export const sessionName = "gister-session";
export type Cookie = { name: string; value: string };
export type Write = Cookie & { options: CookieOptions };
const logicalName =
  /^gister-session(?:(?:-flow-[A-Za-z0-9_-]{8,64}|-flows)?-code-verifier)?(?:\.\d+)?$/;

// Bind ciphertext to its SDK cookie name. Split encrypted values below browser cookie limits.
export function encryptedCookies(
  read: () => Cookie[],
  write: (cookies: Write[], headers: Record<string, string>) => void,
  key: Buffer,
  secure: boolean,
): CookieMethodsServer {
  return {
    encode: "tokens-only",
    getAll() {
      const raw = new Map(read().map(({ name, value }) => [name, value]));
      const cookies: Cookie[] = [];
      for (const [name, head] of raw) {
        if (!logicalName.test(name)) continue;
        try {
          const blob = Buffer.from(
            head + (raw.get(name + "-tail") ?? ""),
            "base64url",
          );
          const cipher = createDecipheriv(
            "aes-256-gcm",
            key,
            blob.subarray(0, 12),
          );
          cipher.setAAD(Buffer.from(name));
          cipher.setAuthTag(blob.subarray(12, 28));
          cookies.push({
            name,
            value: Buffer.concat([
              cipher.update(blob.subarray(28)),
              cipher.final(),
            ]).toString(),
          });
        } catch {
          /* Expired keys and invalid ciphertext are unauthenticated. */
        }
      }
      return cookies;
    },
    setAll(batch, headers) {
      const existing = new Set(read().map((cookie) => cookie.name));
      const outgoing: Write[] = [];
      for (const { name, value, options } of batch) {
        if (!logicalName.test(name))
          throw new Error("Unexpected session cookie name.");
        let encoded = "";
        if (value) {
          const iv = randomBytes(12);
          const cipher = createCipheriv("aes-256-gcm", key, iv);
          cipher.setAAD(Buffer.from(name));
          const data = Buffer.concat([
            cipher.update(value, "utf8"),
            cipher.final(),
          ]);
          encoded = Buffer.concat([iv, cipher.getAuthTag(), data]).toString(
            "base64url",
          );
        }
        const flags = {
          ...options,
          ...(name.endsWith("-code-verifier") && value ? { maxAge: 600 } : {}),
          path: "/",
          secure,
          httpOnly: true,
          sameSite: "lax" as const,
        };
        outgoing.push({ name, value: encoded.slice(0, 3000), options: flags });
        const tail = encoded.slice(3000);
        if (tail || existing.has(name + "-tail"))
          outgoing.push({
            name: name + "-tail",
            value: tail,
            options: tail ? flags : { ...flags, maxAge: 0 },
          });
      }
      write(outgoing, headers);
    },
  };
}
