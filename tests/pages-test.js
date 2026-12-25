import { onRequest } from "../functions/api/[action].js";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
const port = 3287;
const server = spawn(process.execPath, ["server/server.js"], {
  env: {
    ...process.env,
    ACCOUNT_PROXY_SECRET: "proxy-test",
    TUTOR_URL: "https://127.0.0.1/api/tutor",
    DB_PATH: ":memory:",
    PORT: String(port),
  },
});
const nativeFetch = globalThis.fetch;
try {
  await once(server.stdout, "data");
  // Stand in for the TLS origin, keeping the real Node API and database.
  let ip = "192.0.2.4";
  const env = {
    ACCOUNT_PROXY_SECRET: "proxy-test",
    ACCOUNT_ORIGIN: "https://api.example.test",
  };
  globalThis.fetch = (url, options) => {
    assert.equal(new URL(url).origin, env.ACCOUNT_ORIGIN);
    assert.ok(options.signal);
    assert.equal(options.headers.get("x-forwarded-for"), ip);
    return nativeFetch("http://127.0.0.1:" + port + new URL(url).pathname, {
      ...options,
      duplex: "half",
    });
  };
  let cookie = "";
  function call(action, data, config = env) {
    const request = new Request("https://learn.example.test/api/" + action, {
      method: data ? "POST" : "GET",
      headers: {
        "cf-connecting-ip": ip,
        "x-codnivo": "1",
        "content-type": "application/json",
        cookie,
      },
      body: JSON.stringify(data),
    });
    return onRequest({ request, params: { action }, env: config });
  }
  assert.equal((await call("me", undefined, {})).status, 503);
  assert.equal((await call("unknown", {})).status, 404);
  const account = await call("signup", {
    email: "student@example.com",
    name: "Student",
    password: "example-test-only",
  });
  assert.equal(account.status, 200);
  cookie = account.headers.get("set-cookie").split(";")[0];
  assert.equal((await (await call("me")).json()).user.name, "Student");
  assert.equal((await call("logout", {})).status, 200);
  assert.equal((await (await call("me")).json()).user, undefined);
  assert.equal((await call("logout-all", {})).status, 401);
  const credentials = {
    email: "student@example.com",
    password: "example-test-only",
  };
  const first = (await call("login", credentials)).headers
    .get("set-cookie")
    .split(";")[0];
  cookie = (await call("login", credentials)).headers
    .get("set-cookie")
    .split(";")[0];
  assert.equal((await call("logout-all", {})).status, 200);
  assert.equal((await (await call("me")).json()).user, undefined);
  cookie = first;
  assert.equal((await (await call("me")).json()).user, undefined);
  const blocked = await nativeFetch(
    "http://127.0.0.1:" + port + "/api/logout",
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-codnivo": "1",
        origin: "https://other.example",
      },
      body: "{}",
    },
  );
  assert.equal(blocked.status, 403);
  for (let i = 0; i < 5; i++)
    assert.equal((await call("forgot", {})).status, 400);
  assert.equal((await call("forgot", {})).status, 429);
  ip = "192.0.2.5";
  assert.equal((await call("forgot", {})).status, 400);
  const self = await nativeFetch("http://127.0.0.1:" + port + "/api/tutor", {
    method: "POST",
    headers: { "content-type": "application/json", "x-codnivo": "1" },
    body: "{}",
  });
  assert.deepEqual(await self.json(), { offline: true });
  console.log("Pages account proxy and tutor checks passed");
} finally {
  globalThis.fetch = nativeFetch;
  server.kill();
}
