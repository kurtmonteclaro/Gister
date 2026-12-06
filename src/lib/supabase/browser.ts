"use client";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

// Public operations only. Authenticated operations use the HttpOnly server session.
export function createBrowserSupabase(url: string, publishableKey: string) {
  if (!publishableKey.startsWith("sb_publishable_"))
    throw new Error("A publishable project key is required.");
  return createClient<Database>(url, publishableKey, {
    accessToken: async () => null,
  });
}
