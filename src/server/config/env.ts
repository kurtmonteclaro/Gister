import "server-only";
import { parseSettings, type Integration } from "./schema";

export function getServerSettings<K extends Integration>(integration: K) {
  return parseSettings(integration, process.env);
}
