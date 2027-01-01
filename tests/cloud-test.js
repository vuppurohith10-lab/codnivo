import worker from "../deploy/redirect.js";
import { onRequest as tutor } from "../functions/api/tutor.js";
import { DatabaseSync } from "node:sqlite";
import assert from "node:assert/strict";
import { onRequest } from "../functions/api/[action].js";
const db = new DatabaseSync(":memory:");
const env = {
  PROGRESS_KEY: btoa(
    String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))),
  ),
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
const pending = [];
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
    waitUntil: (p) => pending.push(p),
  });
  await Promise.all(pending.splice(0));
  const json = await res.json();
  assert.equal(res.status, status, action + ": " + json.error);
  if (res.headers.has("set-cookie"))
    cookie = res.headers.get("set-cookie").split(";")[0];
  return json;
}
try {
  const alias = "https://codenivo.example.workers.dev";
  for (const path of ["/?lesson=12&tab=quiz", "//external.example/"]) {
    const result = worker.fetch(new Request(alias + path));
    assert.equal(result.headers.get("location"), "https://codnivo.in" + path);
  }
  assert.equal(
    worker.fetch(new Request(alias + "/api/login", { method: "POST" })).status,
    404,
  );
  assert.equal(worker.fetch(new Request("https://codnivo.in/")).status, 508);
  for (const key of ["RESEND_API_KEY", "OTP_SECRET", "OTP_FROM"]) {
    const value = env[key];
    env[key] = " ";
    assert.equal((await call("me")).reset, false);
    env[key] = value;
  }
  assert.equal((await call("me")).reset, true);
  env.GOOGLE_CLIENT_ID = "misplaced-secret";
  assert.equal((await call("me")).google, undefined);
  env.GOOGLE_CLIENT_ID = "1234-example.apps.googleusercontent.com";
  const config = await call("me");
  assert.equal(config.google, env.GOOGLE_CLIENT_ID);
  assert.equal(config.progressEncryption, true);
  assert.deepEqual(Object.keys(config).sort(), [
    "google",
    "progressEncryption",
    "reset",
    "user",
  ]);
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
  const ordinaryTutor = env.AI.run;
  const propose = async overrides => tutor({
    env,
    request: new Request("https://example.org/api/tutor",{
      method:"POST",headers:{"Content-Type":"application/json","X-Codnivo":"1","cf-connecting-ip":"192.0.2.2"},
      body: JSON.stringify({lesson:0,track:"arduino",tab:"sandbox",propose:true,question:"Plan a weather station",...overrides})
    })
  });
  let calls=0;
  env.AI.run=async (_,input)=>{
    calls++;
    assert.equal(input.stream,false);
    assert.equal(input.response_format.type,"json_schema");
    return {response:{choice:"esp32/climateDisplay",...(calls>1 ? {run:true} : {})}};
  };
  assert.equal((await propose({question:"Plan a project with api_key=example1234"})).status,400);
  assert.equal((await propose({tab:"quiz"})).status,400);
  assert.equal((await propose({attachment:"some editor contents"})).status,400);
  assert.equal(calls,0);
  assert.deepEqual((await (await propose({question:"Plan an ESP32 weather station"})).json()).proposal,{recipe:"climateDisplay",track:"esp32"});
  assert.equal((await (await propose({})).json()).proposal,null);
  assert.equal(calls,2);
  env.AI.run = async () => ({response:{choice:"git/branches",edits:[]}});
  assert.equal((await (await propose({track:"pico",question:"Plan a project with a motor arm"})).json()).proposal,null);
  env.AI.run = async (_, input) => {
    const schema = input.response_format.json_schema;
    assert.ok(schema.properties.choice.enum.includes("arduino/current"));
    assert.equal(schema.properties.edits.maxItems,4);
    return {response: {choice:"arduino/current",edits:["add/pot","add/led"]}};
  };
  assert.deepEqual((await (await propose({question:"Upgrade my project with a level indicator"})).json()).proposal,
    {recipe:"current",track:"arduino",edits:["add/pot","add/led"]});
  env.AI.run = async () => ({response:{choice:"arduino/current",edits:["add/camera"]}});
  assert.equal((await (await propose({})).json()).proposal,null);
  env.AI.run = ordinaryTutor;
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
  const accepted = globalThis.fetch;
  const log = console.error;
  const failures = [];
  try {
    console.error = (...args) => failures.push(args);
    for (const fail of [
      async () => new Response("", { status: 403 }),
      async () => {
        throw new DOMException("Timed out", "TimeoutError");
      },
    ]) {
      globalThis.fetch = fail;
      await call("forgot", account);
      assert.equal(db.prepare("SELECT otp FROM students").get().otp, null);
    }
  } finally {
    globalThis.fetch = accepted;
    console.error = log;
  }
  assert.deepEqual(
    failures.map((f) => f[1]),
    ["403", "TimeoutError"],
  );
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
  const first = cookie;
  cookie = "";
  await call("logout-all", {}, 401);
  await call("signup", { ...account, email: "other@example.com" });
  const other = cookie;
  cookie = "";
  await call("login", changed);
  const second = cookie;
  await call("logout-all", {});
  assert.equal(cookie, "__Host-codnivo=");
  cookie = other;
  assert.equal((await call("me")).user.email, "other@example.com");
  cookie = "";
  await call("login", changed);
  const fresh = cookie;
  for (cookie of [first, second]) {
    assert.equal((await call("me")).user, null);
    await call("logout-all", {}, 401);
    await call("progress", { current: 0, done: [], saved: [] }, 401);
  }
  cookie = fresh;
  assert.equal((await call("me")).user.email, account.email);
  console.log("Cloud account and AI handler checks passed");
} finally {
  globalThis.fetch = live;
  db.close();
}
