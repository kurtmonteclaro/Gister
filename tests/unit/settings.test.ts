import { describe, expect, it } from "vitest";
import { parseSettings } from "../../src/server/config/schema";

describe("server integration settings", () => {
  it("returns only the keys needed by the requesting adapter", () => {
    const source = {
      SUPABASE_URL: "http://127.0.0.1:54321",
      SUPABASE_PUBLISHABLE_KEY: "test-publishable",
      SUPABASE_SECRET_KEY: "test-worker-only",
    };
    expect(parseSettings("supabase", source)).toEqual({
      SUPABASE_URL: source.SUPABASE_URL,
      SUPABASE_PUBLISHABLE_KEY: source.SUPABASE_PUBLISHABLE_KEY,
    });
    expect(parseSettings("supabaseWorker", source)).toEqual({
      SUPABASE_URL: source.SUPABASE_URL,
      SUPABASE_SECRET_KEY: source.SUPABASE_SECRET_KEY,
    });
    expect(parseSettings("gemini", { GEMINI_API_KEY: "test-gemini" })).toEqual({
      GEMINI_API_KEY: "test-gemini",
    });
  });

  it("reports invalid settings by name without leaking input", () => {
    expect(() =>
      parseSettings("supabase", { SUPABASE_URL: "private-input" }),
    ).toThrow(
      /^Invalid supabase configuration\. Check SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY\.$/,
    );
    expect(() =>
      parseSettings("supabaseWorker", {
        SUPABASE_URL: "file:///tmp/db",
        SUPABASE_SECRET_KEY: "test",
      }),
    ).toThrow("SUPABASE_URL");
  });

  it("rejects absent and whitespace-only keys when their integration is used", () => {
    expect(() => parseSettings("gemini", {})).toThrow("GEMINI_API_KEY");
    expect(() => parseSettings("gemini", { GEMINI_API_KEY: "  " })).toThrow(
      "GEMINI_API_KEY",
    );
  });
});
