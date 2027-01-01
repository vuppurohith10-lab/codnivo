import { allowedApiRequest } from "../../server/request-policy.js";

// Pages static _headers do not apply to Functions. Preserve streams and Set-Cookie.
export async function onRequest({ request, next }) {
  const allowed = allowedApiRequest(
    new URL(request.url).origin,
    request.method,
    request.headers.get("sec-fetch-site"),
    request.headers.get("origin"),
  );
  const result = allowed
    ? await next()
    : Response.json({ error: "Untrusted site." }, { status: 403 });
  const response = new Response(result.body, result);
  const headers = response.headers;
  // The optional account proxy must never widen browser access.
  for (const name of [...headers.keys()]) {
    if (name.startsWith("access-control-")) headers.delete(name);
  }
  headers.set("Cache-Control", "private, no-store, no-transform");
  headers.set(
    "Content-Security-Policy",
    "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  );
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Frame-Options", "DENY");
  headers.set("Cross-Origin-Resource-Policy", "same-origin");
  headers.set("Cross-Origin-Opener-Policy", "same-origin");
  headers.set("Origin-Agent-Cluster", "?1");
  headers.set("X-Permitted-Cross-Domain-Policies", "none");
  headers.set("X-Download-Options", "noopen");
  headers.set(
    "Permissions-Policy",
    "accelerometer=(), camera=(), clipboard-read=(), display-capture=(), geolocation=(), gyroscope=(), hid=(), magnetometer=(), microphone=(), midi=(), payment=(), serial=(), usb=()",
  );
  headers.set("Referrer-Policy", "no-referrer");
  headers.set(
    "Strict-Transport-Security",
    "max-age=31536000; includeSubDomains; preload",
  );
  headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}
