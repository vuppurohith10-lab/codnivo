import { accounts } from "../../cloud-accounts.js";
// Only the account endpoints are handled here. Course assets stay on Pages.
const routes = new Set([
  "login",
  "signup",
  "google",
  "forgot",
  "reset",
  "logout",
  "progress",
]);
export async function onRequest(context) {
  const { request, env, params } = context;
  const action = params.action;
  const unavailable = () =>
    Response.json(
      { error: "The account server is unavailable." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  if (
    !(action === "me" && request.method === "GET") &&
    !(routes.has(action) && request.method === "POST")
  ) {
    return new Response(null, { status: 404 });
  }
  if (request.method === "POST") {
    const fetchSite = request.headers.get("sec-fetch-site");
    if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none")
      return Response.json(
        { error: "Cross-site requests are blocked." },
        { status: 403, headers: { "Cache-Control": "no-store" } },
      );
    const origin = request.headers.get("origin");
    if (origin) {
      try {
        if (new URL(origin).origin !== new URL(request.url).origin)
          return Response.json(
            { error: "Cross-origin requests are blocked." },
            { status: 403, headers: { "Cache-Control": "no-store" } },
          );
      } catch {
        return Response.json(
          { error: "Invalid request origin." },
          { status: 403, headers: { "Cache-Control": "no-store" } },
        );
      }
    }
  }
  if (!env.ACCOUNT_ORIGIN) {
    if (!env.CODNIVO_DB) return unavailable();
    try {
      return await accounts(context);
    } catch (e) {
      console.error("Account service failure", e.name);
      return unavailable();
    }
  }
  try {
    const target = new URL(env.ACCOUNT_ORIGIN);
    if (
      target.protocol !== "https:" ||
      target.origin === new URL(request.url).origin
    )
      return unavailable();
    const headers = new Headers();
    for (const key of ["content-type", "x-codnivo"]) {
      if (request.headers.has(key)) headers.set(key, request.headers.get(key));
    }
    const clientIp = request.headers.get("cf-connecting-ip");
    if (clientIp) {
      headers.set("x-forwarded-for", clientIp);
      headers.set("cf-connecting-ip", clientIp);
      if (env.ACCOUNT_PROXY_SECRET) {
        headers.set("x-codnivo-client", clientIp);
        headers.set("x-codnivo-proxy", env.ACCOUNT_PROXY_SECRET);
      }
    }
    const session = request.headers
      .get("cookie")
      ?.match(/(?:^|;\s*)(sid=[a-f0-9]{64})(?:;|$)/);
    if (session) headers.set("cookie", session[1]);
    const hasBody = request.method !== "GET" && request.method !== "HEAD";
    const response = await fetch(target.origin + "/api/" + action, {
      headers,
      method: request.method,
      ...(hasBody ? { body: request.body, duplex: "half" } : {}),
      signal: AbortSignal.timeout(10000),
      redirect: "manual",
    });
    if (
      !response.headers
        .get("content-type")
        ?.toLowerCase()
        .includes("application/json")
    )
      return unavailable();
    const outHeaders = new Headers(response.headers);
    outHeaders.set("Cache-Control", "no-store");
    return new Response(response.body, {
      status: response.status,
      headers: outHeaders,
    });
  } catch {
    return unavailable();
  }
}
