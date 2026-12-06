// Loopback-only stand-in for GoTrue, GitHub consent and PostgREST during browser tests.
import http from "node:http";
import { createHash, randomBytes, randomUUID } from "node:crypto";

const codes = new Map();
const sessions = new Map();
const refreshTokens = new Map();
const rotations = new Map();
function json(res, status, value) {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(value));
}
function segment(value) {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}
http
  .createServer(async (req, res) => {
    const url = new URL(req.url, "http://127.0.0.1:3185");
    if (url.pathname === "/health") return json(res, 200, { ready: true });
    if (url.pathname === "/auth/v1/authorize") {
      const callback = url.searchParams.get("redirect_to");
      const repositoryCallback =
        callback === "http://127.0.0.1:3184/auth/github/callback";
      if (
        (!repositoryCallback &&
          callback !== "http://127.0.0.1:3184/auth/callback") ||
        url.searchParams.get("provider") !== "github" ||
        (repositoryCallback &&
          url.searchParams.get("scopes") !== "read:user user:email") ||
        url.searchParams.get("code_challenge_method")?.toLowerCase() !== "s256"
      )
        return json(res, 400, { message: "Invalid authorize request" });
      if (repositoryCallback) {
        res.writeHead(302, { location: callback + "?error=access_denied" });
        return res.end();
      }
      const code = randomUUID();
      codes.set(code, url.searchParams.get("code_challenge"));
      res.writeHead(302, { location: callback + "?code=" + code });
      return res.end();
    }
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = JSON.parse(Buffer.concat(chunks).toString() || "{}");
    if (url.pathname === "/auth/v1/token") {
      if (url.searchParams.get("grant_type") === "refresh_token") {
        // GoTrue permits concurrent SSR requests to reuse a recently rotated parent.
        const prior = rotations.get(body.refresh_token);
        if (
          prior &&
          prior.until > Date.now() &&
          sessions.has(prior.payload.access_token)
        )
          return json(res, 200, prior.payload);
        const token = refreshTokens.get(body.refresh_token);
        const account = sessions.get(token);
        if (!account)
          return json(res, 401, { message: "Expired refresh token" });
        refreshTokens.delete(body.refresh_token);
        const refresh = randomUUID();
        refreshTokens.set(refresh, token);
        const payload = {
          user: account.user,
          token_type: "bearer",
          access_token: token,
          refresh_token: refresh,
          expires_in: 3600,
        };
        rotations.set(body.refresh_token, {
          payload,
          until: Date.now() + 10000,
        });
        return json(res, 200, payload);
      }
      const challenge = codes.get(body.auth_code);
      if (
        !challenge ||
        challenge !==
          createHash("sha256")
            .update(body.code_verifier ?? "")
            .digest("base64url")
      )
        return json(res, 400, { message: "Invalid code" });
      codes.delete(body.auth_code);
      const id = randomUUID();
      const user = {
        id,
        aud: "authenticated",
        email: "tester@example.test",
        role: "authenticated",
        created_at: new Date().toISOString(),
        user_metadata: { user_name: "tester" },
        app_metadata: { provider: "github" },
      };
      const token = [
        segment({ alg: "HS256", typ: "JWT" }),
        segment({
          sub: id,
          role: "authenticated",
          exp: Math.floor(Date.now() / 1000) + 3600,
        }),
        randomBytes(32).toString("base64url"),
      ].join(".");
      sessions.set(token, {
        user,
        profile: { id, display_name: null, provider_name: "tester" },
        settings: { id, default_severity: null },
      });
      const refresh = randomUUID();
      refreshTokens.set(refresh, token);
      return json(res, 200, {
        user,
        token_type: "bearer",
        access_token: token,
        refresh_token: refresh,
        expires_in: 3600,
        provider_token: "github-provider-canary",
        provider_refresh_token: "github-refresh-canary",
      });
    }
    const token = req.headers.authorization?.slice(7);
    const account = sessions.get(token);
    if (!account) return json(res, 401, { message: "Session invalid" });
    if (
      url.pathname === "/rest/v1/repositories" &&
      ["HEAD", "GET"].includes(req.method)
    ) {
      if (url.searchParams.get("owner_id") !== "eq." + account.user.id)
        return json(res, 403, { message: "Owner mismatch" });
      res.setHeader("content-range", "*/0");
      return json(res, 200, []);
    }
    if (url.pathname === "/auth/v1/user") return json(res, 200, account.user);
    if (url.pathname === "/auth/v1/logout") {
      sessions.delete(token);
      res.writeHead(204);
      return res.end();
    }
    if (
      ["/rest/v1/profiles", "/rest/v1/user_settings"].includes(url.pathname)
    ) {
      if (url.searchParams.get("id") !== "eq." + account.user.id)
        return json(res, 403, { message: "Owner mismatch" });
      const row = url.pathname.endsWith("profiles")
        ? account.profile
        : account.settings;
      if (req.method === "PATCH") Object.assign(row, body);
      return json(res, 200, row);
    }
    return json(res, 404, { message: "Unexpected test request" });
  })
  .listen(3185, "127.0.0.1");
