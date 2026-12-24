// Pages static _headers do not apply to Functions. Preserve streams and Set-Cookie.
export async function onRequest({ next }) {
  const result = await next();
  const response = new Response(result.body, result);
  const headers = response.headers;
  headers.set("Cache-Control", "private, no-store, no-transform");
  headers.set(
    "Content-Security-Policy",
    "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  );
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Frame-Options", "DENY");
  headers.set("Cross-Origin-Resource-Policy", "same-origin");
  headers.set("Cross-Origin-Opener-Policy", "same-origin");
  headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=(), usb=(), display-capture=(), clipboard-read=()",
  );
  headers.set("Referrer-Policy", "no-referrer");
  headers.set(
    "Strict-Transport-Security",
    "max-age=31536000; includeSubDomains; preload",
  );
  headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}
