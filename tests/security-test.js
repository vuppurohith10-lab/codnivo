import { onRequest as middleware } from "../functions/api/_middleware.js";
import assert from "node:assert/strict";
import { onRequest as accounts } from "../functions/api/[action].js";
import { onRequest as tutor } from "../functions/api/tutor.js";
import { readPost } from "../server/request-policy.js";

const origin = "https://example.org";
function post(body, headers = {}) {
  return new Request(origin + "/api/test", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-codnivo": "1",
      origin,
      ...headers,
    },
    body,
    duplex: "half",
  });
}
const encode = (str) => new TextEncoder().encode(str);
const valid = JSON.stringify({ a: "x".repeat(12280) });
assert.equal((await readPost(post(valid))).raw, valid);
for (const [handler, env] of [
  [accounts, {}],
  [accounts, { ACCOUNT_ORIGIN: origin }],
  [tutor, {}],
]) {
  const status = async (body, headers) =>
    (
      await handler({
        request: post(body, headers),
        params: { action: "login" },
        env,
      })
    ).status;
  for (const headers of [
    { origin: "null" },
    { origin: "https://different.example.org" },
    { "sec-fetch-site": "same-site" },
    { "content-type": "text/plain" },
    { "x-codnivo": "0" },
  ]) {
    assert.equal(await status("{}", headers), 403);
  }
  for (const body of ["[1]", "null", "{", new Uint8Array([255])])
    assert.equal(await status(body), 400);
  assert.equal(await status("{}", { "content-length": "12289" }), 413);
  let cancelled = false;
  const large = new ReadableStream({
    start(controller) {
      controller.enqueue(encode(valid));
      controller.enqueue(encode(" "));
    },
    cancel() {
      cancelled = true;
    },
  });
  assert.equal(await status(large), 413);
  assert.ok(cancelled);
}
console.log("Account, proxy and tutor request safeguards passed");

for (const status of [200, 400, 403, 413, 429, 503]) {
  const response = await middleware({
    request: new Request("https://codnivo.in/api/me"),
    next: async () => new Response(null, { status }),
  });
  assert.equal(response.status, status);
  const h = response.headers;
  assert.equal(h.get("cross-origin-opener-policy"), "same-origin");
  assert.equal(h.get("cross-origin-resource-policy"), "same-origin");
  assert.match(h.get("permissions-policy"), /camera=\(\)/);
  assert.match(h.get("cache-control"), /private, no-store/);
  assert.equal(h.get("referrer-policy"), "no-referrer");
}
console.log("API security headers passed on success and error responses");

const official = "https://codnivo.in";
for (const [base, method, headers] of [
  ...[
    "http://codnivo.in",
    "https://www.codnivo.in",
    "https://codnivo.in.",
    "https://codnivo.in:444",
    "https://codnivo.in.example.org",
    "https://other.codnivo.in",
    "https://codenivo.pages.dev",
    "https://preview.codenivo.pages.dev",
    "https://localhost.example.org",
    "https://127.0.0.2",
  ].map((base) => [
    base,
    "POST",
    { origin: base, "sec-fetch-site": "same-origin" },
  ]),
  ["https://copy.example.org", "GET", { "x-forwarded-host": "codnivo.in" }],
  [official, "GET", { origin: "null" }],
  [official, "GET", { "sec-fetch-site": "same-site" }],
  [official, "GET", { "sec-fetch-site": "cross-site" }],
  [official, "GET", { origin: "https://example.org" }],
  [official, "OPTIONS", { origin: "https://example.org" }],
  [official, "POST", {}],
  [official, "POST", { origin: "null" }],
  [
    official,
    "POST",
    { origin: "https://example.org", "sec-fetch-site": "same-origin" },
  ],
  [official, "POST", { origin: official, "sec-fetch-site": "cross-site" }],
]) {
  for (const action of ["me", "login", "progress", "admin", "tutor"]) {
    const response = await middleware({
      request: new Request(base + "/api/" + action, { method, headers }),
      next: () => assert.fail("Untrusted request reached " + action),
    });
    assert.equal(response.status, 403);
    assert.match(response.headers.get("cache-control"), /no-store/);
    assert.equal(response.headers.get("access-control-allow-origin"), null);
    assert.equal(response.headers.get("set-cookie"), null);
  }
}
for (const base of [
  official,
  "http://localhost:3000",
  "http://127.0.0.1:8788",
  "http://[::1]:8080",
]) {
  for (const [method, headers] of [
    ["GET", {}],
    ["GET", { "sec-fetch-site": "same-origin" }],
    ["POST", { origin: base }],
    ["POST", { origin: base, "sec-fetch-site": "same-origin" }],
  ]) {
    const response = await middleware({
      request: new Request(base + "/api/me", { method, headers }),
      next: () =>
        new Response("ok", {
          headers: {
            "access-control-allow-origin": "*",
            "access-control-allow-credentials": "true",
            "set-cookie": "sid=test; HttpOnly; Secure",
          },
        }),
    });
    assert.equal(response.status, 200);
    assert.equal(await response.text(), "ok");
    assert.match(response.headers.get("set-cookie"), /HttpOnly/);
    assert.equal(response.headers.get("access-control-allow-origin"), null);
    assert.equal(
      response.headers.get("access-control-allow-credentials"),
      null,
    );
  }
}
console.log("Domain, browser origin and API isolation checks passed");
