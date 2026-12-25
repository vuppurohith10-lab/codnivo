import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { generateKeyPair, exportJWK, SignJWT } from "jose";
import { onRequest as admin } from "../functions/api/admin.js";
import { onRequest as account } from "../functions/api/[action].js";
import { initializeAccounts } from "../server/cloud-accounts.js";
const db = new DatabaseSync(":memory:");
const env = {
  GOOGLE_CLIENT_ID: "test.apps.googleusercontent.com",
  ADMIN_GOOGLE_EMAIL: "example@gmail.com",
  PROGRESS_KEY: btoa(
    String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))),
  ),
  AI: {},
  CODNIVO_DB: {
    prepare(sql) {
      let args = [];
      return {
        bind(...values) {
          args = values;
          return this;
        },
        first() {
          return db.prepare(sql).get(...args);
        },
        run() {
          return db.prepare(sql).run(...args);
        },
      };
    },
    batch(items) {
      return items.map((i) => i.run());
    },
  },
};
const origin = "https://codnivo.in";
const request = (body, cookie = "", from = origin, path = "admin") =>
  new Request(origin + "/api/" + path, {
    method: "POST",
    headers: {
      origin: from,
      "Content-Type": "application/json",
      "X-Codnivo": "1",
      cookie,
    },
    body: JSON.stringify(body),
  });
const call = (action, cookie, credential, from, config = env) =>
  admin({
    request: request({ action, credential }, cookie, from),
    env: config,
  });
const cookieOf = (r) => r.headers.get("set-cookie").split(";")[0];
const live = globalThis.fetch;
try {
  const { publicKey, privateKey } = await generateKeyPair("RS256");
  const key = await exportJWK(publicKey);
  globalThis.fetch = async (url) => {
    assert.equal(String(url), "https://www.googleapis.com/oauth2/v3/certs");
    return Response.json({ keys: [{ ...key, kid: "sample" }] });
  };
  const idToken = (nonce, extra = {}) =>
    new SignJWT({
      sub: "test-only",
      email: env.ADMIN_GOOGLE_EMAIL,
      email_verified: true,
      nonce,
      ...extra,
    })
      .setProtectedHeader({ alg: "RS256", kid: "sample" })
      .setIssuedAt()
      .setExpirationTime("4m")
      .setAudience(env.GOOGLE_CLIENT_ID)
      .setIssuer("https://accounts.google.com")
      .sign(privateKey);

  assert.equal(
    (await call("overview", "", "", "https://other.example")).status,
    403,
  );
  assert.equal(
    (await call("overview", "", "", origin, { ...env, ADMIN_GOOGLE_EMAIL: "" }))
      .status,
    503,
  );
  await initializeAccounts(env.CODNIVO_DB);
  const student = await account({
    env,
    request: request(
      {
        email: env.ADMIN_GOOGLE_EMAIL,
        name: "Student",
        password: "unique-example-password",
      },
      "",
      origin,
      "signup",
    ),
    params: { action: "signup" },
  });
  assert.equal(student.status, 200);
  assert.equal((await student.json()).user.owner, undefined);
  const dayEnd = (Math.floor(Date.now() / 86400000) + 1) * 86400000;
  db.prepare(
    "INSERT INTO attempts VALUES('chat-one',?,17),('chat-two',?,4),('chat-old',?,5)",
  ).run(dayEnd, dayEnd, dayEnd - 86400000);
  db.exec(
    "INSERT INTO sessions VALUES('expired',1,0,1),('revoked',1,7,9999999999999)",
  );
  const gate = await call("overview", cookieOf(student));
  assert.equal(gate.status, 401);
  const { nonce, ...fields } = await gate.json();
  assert.deepEqual(fields, { client: env.GOOGLE_CLIENT_ID });
  const challenge = cookieOf(gate);
  for (const extra of [
    { email: "other@gmail.com" },
    { email_verified: false },
    { nonce: "different" },
    { azp: "other" },
  ]) {
    assert.equal(
      (await call("login", challenge, await idToken(nonce, extra))).status,
      403,
    );
  }
  const valid = await idToken(nonce);
  const session = await call("login", challenge, valid);
  assert.equal(session.status, 200);
  assert.match(
    session.headers.get("set-cookie"),
    /HttpOnly; Secure; SameSite=Strict; Max-Age=900/,
  );
  const cookie = cookieOf(session);
  assert.equal((await call("login", challenge, valid)).status, 403);
  const stats = await (await call("overview", cookie)).json();
  assert.deepEqual(stats.accounts, {
    total: 1,
    google: 0,
    password: 1,
    saved: 0,
  });
  assert.deepEqual(stats.sessions, { total: 1, accounts: 1 });
  assert.deepEqual(stats.usage, { requests: 21, blocked: 5 });
  assert.deepEqual(stats.security, {
    encryption: true,
    ai: true,
    reset: false,
  });
  assert.deepEqual(Object.keys(stats).sort(), [
    "accounts",
    "expires",
    "now",
    "security",
    "sessions",
    "usage",
  ]);
  assert.equal(
    (
      await call("overview", cookie, "", origin, {
        ...env,
        ADMIN_GOOGLE_EMAIL: "changed@gmail.com",
      })
    ).status,
    401,
  );
  assert.equal((await call("logout", cookie)).status, 200);
  assert.equal((await call("overview", cookie)).status, 401);
  assert.equal((await call("login", challenge, valid)).status, 403);
  const otherGate = await call("overview", "");
  const fresh = await call(
    "login",
    cookieOf(otherGate),
    await idToken((await otherGate.json()).nonce),
  );
  assert.equal(fresh.status, 200);
  db.exec("UPDATE owner_sessions SET expires=0");
  assert.equal((await call("overview", cookieOf(fresh))).status, 401);
  console.log(
    "Admin verification, session expiry, revocation and private aggregate totals passed",
  );
} finally {
  globalThis.fetch = live;
  db.close();
}
