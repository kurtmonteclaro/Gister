const destinations = new Set([
  "/dashboard",
  "/settings",
  "/security",
  "/repositories",
  "/repositories/connect",
  "/reviews",
  "/pull-requests",
  "/assistant",
  "/guide",
  "/findings",
]);
export function authDestination(input: unknown) {
  return typeof input === "string" && destinations.has(input)
    ? input
    : "/dashboard";
}
