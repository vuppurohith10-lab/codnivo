import { onRequest as tutor } from "./functions/api/tutor.js";
import { DatabaseSync } from "node:sqlite";
import assert from "node:assert/strict";
import { onRequest } from "./functions/api/[action].js";
const db = new DatabaseSync(":memory:");
const env = {
  CODNIVO_DB: {
    prepare(query) {
      const statement = () => db.prepare(query);
      let args = [];
      return {
        bind(...params) {
          args = params;
          return this;
        },
        first() {
          return statement().get(...args);
        },
        run() {
          return statement().run(...args);
        },
      };
    },
    batch(stmts) {
      return stmts.map((stmt) => stmt.run());
    },
  },
  OTP_SECRET: "test",
  RESEND_API_KEY: "test",
  OTP_FROM: "test@example.com",
};
let cookie = "",
  code;
const live = globalThis.fetch;
globalThis.fetch = async (url, req) => {
  assert.equal(url, "https://api.resend.com/emails");
  code = JSON.parse(req.body).text.match(/\d{6}/)[0];
  return Response.json({});
};
async function call(action, data, status = 200) {
  const request = new Request("https://example.org/api/" + action, {
    method: data ? "POST" : "GET",
    headers: { "X-Codnivo": "1", "Content-Type": "application/json", cookie },
    body: JSON.stringify(data),
  });
  const res = await onRequest({
    env,
    request,
    params: { action },
    waitUntil: (p) => p,
  });
  const json = await res.json();
  assert.equal(res.status, status, action + ": " + json.error);
  if (res.headers.has("set-cookie"))
    cookie = res.headers.get("set-cookie").split(";")[0];
  return json;
}
try {
  const chat = (lesson) =>
    tutor({
      request: new Request("https://example.org/api/tutor", {
        method: "POST",
        headers: { "X-Codnivo": "1", "Content-Type": "application/json" },
        body: JSON.stringify({ lesson, question: "How does this work?" }),
      }),
      env,
    });
  env.AI = {
    run: async (_, params) => {
      assert.ok(params.messages[0].content.includes("Introduction to C"));
      return { response: "Test answer" };
    },
  };
  // First request to an empty database must work without an account visit.
  assert.equal((await chat(0)).status, 200);
  const expiry = db.prepare("SELECT expires FROM attempts").get().expires;
  assert.equal(expiry, (Math.floor(Date.now() / 86400000) + 1) * 86400000);
  const large = await tutor({
    env,
    request: new Request("https://example.org/api/tutor", {
      method: "POST",
      headers: { "x-codnivo": "1", "content-type": "application/json" },
      body: JSON.stringify({ lesson: 0, question: "界".repeat(4200) }),
    }),
  });
  assert.equal(large.status, 413);
  const account = {
    name: "Example",
    email: "example@example.com",
    password: "example-password",
  };
  assert.equal((await call("me")).user, null);
  await call("signup", account);
  await call("signup", account, 400);
  assert.equal((await call("me")).user.name, account.name);
  await call("progress", { current: 0, done: [0], saved: [11] });
  await call("progress", { current: -1, done: [], saved: [] }, 400);
  await call("logout", {});
  assert.equal((await call("me")).user, null);
  await call("login", { ...account, password: "incorrect-password" }, 400);
  assert.deepEqual((await call("login", account)).user.progress.saved, [11]);
  await call("forgot", account);
  await call("reset", { ...account, otp: "000000" }, 400);
  const changed = { ...account, password: "another-password", otp: code };
  await call("reset", changed);
  assert.equal((await call("me")).user, null);
  await call("reset", changed, 400);
  await call("login", account, 400);
  await call("login", changed);
  assert.equal((await chat(-7)).status, 400);
  assert.equal((await (await chat(0)).json()).text, "Test answer");
  for (let n = 2; n < 12; n++) await chat(0);
  assert.equal((await chat(0)).status, 429);
  console.log("Cloud account and AI handler checks passed");
} finally {
  globalThis.fetch = live;
  db.close();
}
