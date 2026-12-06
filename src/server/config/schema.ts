import { z } from "zod";

const requiredKey = z.string().trim().min(1);
const supabaseUrl = z.url({ protocol: /^https?$/ });

const schemas = {
  supabase: z.object({
    SUPABASE_URL: supabaseUrl,
    SUPABASE_PUBLISHABLE_KEY: requiredKey,
  }),
  supabaseWorker: z.object({
    SUPABASE_URL: supabaseUrl,
    SUPABASE_SECRET_KEY: requiredKey,
  }),
  gemini: z.object({ GEMINI_API_KEY: requiredKey }),
  githubStorage: z.object({
    GITHUB_DATABASE_URL: z.url({ protocol: /^postgres(?:ql)?$/ }),
  }),
};

export type Integration = keyof typeof schemas;
type Settings = { [K in Integration]: z.infer<(typeof schemas)[K]> };

export function parseSettings<K extends Integration>(
  integration: K,
  source: Readonly<Record<string, string | undefined>>,
): Settings[K] {
  const result = schemas[integration].safeParse(source);
  if (!result.success) {
    const names = result.error.issues.map((issue) => issue.path.join("."));
    throw new Error(
      `Invalid ${integration} configuration. Check ${names.join(", ")}.`,
    );
  }
  // The schema selected by K determines the shape returned to the adapter.
  return result.data as Settings[K];
}
