import { randomBytes } from "node:crypto";
import { expect, it } from "vitest";
import {
  encryptedCookies,
  sessionName,
  type Write,
} from "../../src/server/auth/cookie-store";
import { authDestination } from "../../src/lib/auth-destination";

it("seals large values, detects tampering, and removes obsolete cookie tails", async () => {
  const store = new Map<string, Write>();
  const adapter = encryptedCookies(
    () => [...store.values()],
    (batch) => {
      for (const cookie of batch) store.set(cookie.name, cookie);
    },
    randomBytes(32),
    true,
  );
  const write = (value: string) =>
    adapter.setAll!([{ name: sessionName, value, options: {} }], {});
  const large = "sensitive-session".repeat(185);
  await write(large);
  expect(store.size).toBe(2);
  for (const cookie of store.values()) {
    expect(cookie.value.length).toBeLessThan(4000);
    expect(cookie.value).not.toContain("sensitive");
    expect(cookie.options).toMatchObject({
      httpOnly: true,
      secure: true,
      sameSite: "lax",
    });
  }
  expect(await adapter.getAll()).toEqual([{ name: sessionName, value: large }]);
  const head = store.get(sessionName)!;
  head.value = (head.value[0] === "A" ? "B" : "A") + head.value.slice(1);
  expect(await adapter.getAll()).toEqual([]);
  await write("small");
  expect(store.get(sessionName + "-tail")?.options.maxAge).toBe(0);
  expect(await adapter.getAll()).toEqual([
    { name: sessionName, value: "small" },
  ]);
});
it("restricts OAuth destinations to known workspace pages", () => {
  for (const url of [
    "https://example.test",
    "//example.test",
    "/\\example.test",
    "/settings?next=//example.test",
    null,
  ])
    expect(authDestination(url)).toBe("/dashboard");
  expect(authDestination("/settings")).toBe("/settings");
});
