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
