// No network calls. Use the real Pages handlers with a temporary SQLite D1 adapter.
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { createHash, randomBytes } from "node:crypto";
import { onRequest } from "../functions/api/[action].js";
import { onRequest as policy } from "../functions/api/_middleware.js";
import { progressKeys, openProgress, sealProgress } from "../server/progress-store.js";
const db = new DatabaseSync(":memory:");
let batches = 0;
const env = {
  PROGRESS_KEY: randomBytes(32).toString("base64"),
  CODNIVO_DB: {
    prepare(query) {
      let args = [];
      return {
        bind(...values) {
          args = values;
          return this;
        },
        first() {
          return db.prepare(query).get(...args);
        },
        run() {
          return db.prepare(query).run(...args);
        },
      };
    },
    batch(list) {
      batches++;
      return list.map((x) => x.run());
    },
  },
};
const stress = process.argv.includes("--stress");
const size = stress ? 5000 : 1000;
const concurrency = stress ? 100 : 25;
const samples = [];
async function call(cookie, data, status = 200) {
  const start = performance.now();
  const action = data ? "progress" : "me";
  const request = new Request("https://codnivo.in/api/" + action, {
    method: data ? "POST" : "GET",
    headers: { origin: "https://codnivo.in", "x-codnivo": "1", "content-type": "application/json", cookie },
    body: data ? JSON.stringify(data) : undefined,
  });
  const res = await policy({
    request,
    next: () => onRequest({ request, params: { action }, env }),
  });
  assert.equal(res.status, status);
  assert.match(res.headers.get("cache-control"), /no-store/);
  const json = await res.json();
  samples.push(performance.now() - start);
  return json;
}
try {
  assert.equal((await call("")).user, null);
  assert.equal(batches, 0);
  await Promise.all(
    Array.from({ length: 25 }, () => call("__Host-codnivo=" + "0".repeat(64))),
  );
  assert.equal(batches, 1);
  const create = db.prepare(
    "INSERT INTO students(id,email,name,progress) VALUES(?,?,?,?)",
  );
  const session = db.prepare("INSERT INTO sessions VALUES(?,?,0,?)");
  const users = Array.from({ length: size }, (_, i) => {
    const id = i + 1,
      name = "Learner " + id;
    const token = randomBytes(32).toString("hex");
    const legacy = {
      current: id % 70,
      done: [id % 30],
      saved: [],
      tab: "lesson",
      grades: {},
    };
    create.run(id, id + "@example.invalid", name, JSON.stringify(legacy));
    session.run(
      createHash("sha256").update(token).digest("hex"),
      id,
      Date.now() + 600000,
    );
    return { id, name, legacy, cookie: "__Host-codnivo=" + token };
  });
  const ring = await progressKeys(env);
  const first = users[0];
  const probe = await sealProgress(ring, first.id, first.legacy);
  assert.notEqual(probe, await sealProgress(ring, first.id, first.legacy));
  await assert.rejects(openProgress(ring, 2, probe));
  await assert.rejects(openProgress(ring, 1, probe.slice(0, -5) + "AAAAA"));
  await assert.rejects(progressKeys({}));
  await assert.rejects(progressKeys({ PROGRESS_KEY: "bad" }));
  const read = db.prepare("SELECT progress FROM students WHERE id=?");
  samples.length = 0;
  const start = performance.now();
  let cursor = 0;
  async function activeLearner() {
    while (cursor < users.length) {
      const { id, name, legacy, cookie } = users[cursor++];
      const before = (await call(cookie)).user;
      assert.equal(before.name, name);
      assert.deepEqual(before.progress, legacy);
      assert.match(read.get(id).progress, /^gcm1\./);
      const next = { ...legacy, saved: [id % 81], tab: "notes" };
      await call(cookie, next);
      const after = (await call(cookie)).user;
      assert.equal(after.name, name);
      assert.deepEqual(after.progress, next);
    }
  }
  await Promise.all(Array.from({ length: concurrency }, activeLearner));
  const elapsed = performance.now() - start;
  assert.equal(samples.length, size * 3);
  assert.equal(
    db
      .prepare(
        "SELECT count(*) AS n FROM students WHERE progress LIKE 'gcm1.%'",
      )
      .get().n,
    size,
  );
  samples.sort((a, b) => a - b);
  console.log(
    size.toLocaleString("en-US") +
      " fixture accounts, " +
      concurrency +
      " concurrent flows, " +
      samples.length +
      " successful local requests, " +
      Math.round(elapsed) +
      " ms total, p95 " +
      samples[Math.ceil(samples.length * 0.95) - 1].toFixed(1) +
      " ms",
  );
  const original = read.get(1).progress;
  env.PROGRESS_PREVIOUS_KEY = env.PROGRESS_KEY;
  env.PROGRESS_KEY = randomBytes(32).toString("base64");
  await call(first.cookie);
  const replaced = read.get(1).progress;
  assert.notEqual(original, replaced);
  delete env.PROGRESS_PREVIOUS_KEY;
  await call(first.cookie);
  const log = console.error;
  try {
    console.error = () => {};
    await call(users[1].cookie, null, 503);
    await call(users[1].cookie, users[1].legacy, 503);
  } finally {
    console.error = log;
  }
  assert.notEqual(read.get(2).progress, JSON.stringify(users[1].legacy));
  console.log(
    "Legacy migration, isolation, key rotation and missing-key handling passed",
  );
} finally {
  db.close();
}
