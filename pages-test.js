import { onRequest } from "./functions/api/[action].js";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
const port = 3287;
const server = spawn(process.execPath, ["server.js"], {
  env: { ...process.env, DB_PATH: ":memory:", PORT: String(port) },
});
const nativeFetch = globalThis.fetch;
try {
  await once(server.stdout, "data");
  // Stand in for the TLS origin, keeping the real Node API and database.
  const env = { ACCOUNT_ORIGIN: "https://api.example.test" };
  globalThis.fetch = (url, options) => {
    assert.equal(new URL(url).origin, env.ACCOUNT_ORIGIN);
    return nativeFetch("http://127.0.0.1:" + port + new URL(url).pathname, {
      ...options,
      duplex: "half",
    });
  };
  let cookie = "";
  function call(action, data, config = env) {
    const request = new Request("https://learn.example.test/api/" + action, {
      method: data ? "POST" : "GET",
      headers: { "x-codnivo": "1", "content-type": "application/json", cookie },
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
  console.log("Pages account proxy passed");
} finally {
  globalThis.fetch = nativeFetch;
  server.kill();
}
