import { adminSchema, ownerStudent, endAdminSession } from "./admin-access.js";
import { createRemoteJWKSet, jwtVerify } from "jose";
import {
  progressKeys,
  validateProgress,
  studentProfile,
  sealProgress,
  openProgress,
} from "./progress-store.js";

const keys = createRemoteJWKSet(
  new URL("https://www.googleapis.com/oauth2/v3/certs"),
);
const bytes = (s) => new TextEncoder().encode(s);
const hex = (b) =>
  Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join(
    "",
  );
const random = () => hex(crypto.getRandomValues(new Uint8Array(32)));
const digest = async (s) =>
  hex(await crypto.subtle.digest("SHA-256", bytes(s)));
function safeEqual(a, b) {
  const ba = bytes(String(a ?? ""));
  const bb = bytes(String(b ?? ""));
  if (ba.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ba.length; i++) diff |= ba[i] ^ bb[i];
  return diff === 0;
}
const lifetime = 604800;
const schema = [
  adminSchema,
  "CREATE TABLE IF NOT EXISTS students(id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL,name TEXT NOT NULL,google TEXT UNIQUE,salt TEXT,password TEXT,progress TEXT,version INTEGER NOT NULL DEFAULT 0,otp TEXT,expires INTEGER,tries INTEGER)",
  "CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, student INTEGER, version INTEGER,expires INTEGER)",
  "CREATE INDEX IF NOT EXISTS expiry ON sessions(expires)",
  "CREATE TABLE IF NOT EXISTS attempts(ip TEXT PRIMARY KEY,expires INTEGER,hits INTEGER)",
  "CREATE INDEX IF NOT EXISTS deadlines ON attempts(expires)",
];
const initialized = new WeakMap();
async function passwordHash(password, salt) {
  const key = await crypto.subtle.importKey(
    "raw",
    bytes(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  return hex(
    await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        hash: "SHA-256",
        salt: bytes(salt),
        iterations: 100000,
      },
      key,
      256,
    ),
  );
}
function reply(data, status = 200, cookie) {
  const headers = { "Cache-Control": "private, no-store" };
  if (cookie !== undefined)
    headers["Set-Cookie"] =
      "__Host-codnivo=" +
      cookie +
      "; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=" +
      (cookie ? lifetime : 0);
  return Response.json(data, { status, headers });
}
const fail = (error, status = 400) => reply({ error }, status);
export async function initializeAccounts(db) {
  if (!initialized.has(db)) {
    initialized.set(
      db,
      Promise.resolve(db.batch(schema.map((s) => db.prepare(s)))).catch(
        (error) => {
          initialized.delete(db);
          throw error;
        },
      ),
    );
  }
  await initialized.get(db);
}
export async function accounts({ request, env, params, waitUntil }, body) {
  const db = env.CODNIVO_DB,
    action = params.action,
    now = Date.now();
  // Guests need only public client configuration. Avoid hitting D1 on anonymous page loads.
  const reset = [env.RESEND_API_KEY, env.OTP_FROM, env.OTP_SECRET].every(
    (value) => typeof value === "string" && value.trim().length > 0,
  );
  const google = /^[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(
    env.GOOGLE_CLIENT_ID,
  )
    ? env.GOOGLE_CLIENT_ID
    : undefined;
  const config = { google, reset };
  const sid = request.headers
    .get("cookie")
    ?.match(/(?:^|;\s*)__Host-codnivo=([a-f0-9]{64})(?:;|$)/)?.[1];
  if (action === "me" && !sid)
    return reply({
      user: null,
      ...config,
      progressEncryption: await progressKeys(env).then(
        () => true,
        () => false,
      ),
    });
  await initializeAccounts(db);
  const sql = (s, ...args) => db.prepare(s).bind(...args);
  const get = (s, ...args) => sql(s, ...args).first();
  const token = sid && (await digest(sid));
  const current = () =>
    token
      ? get(
          "SELECT s.id,s.name,s.email,s.google,s.progress,s.version FROM students s JOIN sessions t ON t.student=s.id AND t.version=s.version WHERE t.token=? AND t.expires>?",
          token,
          now,
        )
      : null;
  async function profile(user) {
    const result = await studentProfile(
      user,
      await progressKeys(env),
      (sealed, id, original) =>
        sql(
          "UPDATE students SET progress=? WHERE id=? AND progress=?",
          sealed,
          id,
          original,
        ).run(),
    );
    if (ownerStudent(env, user)) result.owner = true;
    return result;
  }
  if (action === "me")
    return reply({
      user: await profile(await current()),
      ...config,
      progressEncryption: true,
    });
  if (action === "logout-all") {
    // Advance the session version in one statement, conditional on a current session.
    const revoked =
      token &&
      (await get(
        "UPDATE students SET version=version+1 WHERE (id,version)=(SELECT student,version FROM sessions WHERE token=? AND expires>?) RETURNING id,email,google",
        token,
        Date.now(),
      ));
    if (!revoked) return fail("Sign in again.", 401);
    await endAdminSession(db, request, ownerStudent(env, revoked));
    return reply({}, 200, "");
  }
  if (action === "logout") {
    await endAdminSession(db, request);
    if (token) await sql("DELETE FROM sessions WHERE token=?", token).run();
    return reply({}, 200, "");
  }
  if (action === "progress") {
    const student = await current();
    if (!student) return fail("Sign in again.", 401);
    const value = validateProgress(body);
    if (!value) return fail("Invalid progress.");
    const ring = await progressKeys(env);
    await openProgress(ring, student.id, student.progress);
    const updated = await get(
      "UPDATE students SET progress=? WHERE id=? AND version=? AND EXISTS (SELECT 1 FROM sessions WHERE token=? AND student=students.id AND version=students.version AND expires>?) RETURNING id",
      await sealProgress(ring, student.id, value),
      student.id,
      student.version,
      token,
      Date.now(),
    );
    if (!updated) return fail("Sign in again.", 401);
    return reply({});
  }
  const forgot = action === "forgot";
  if (Math.random() < 0.05) {
    await db.batch([
      sql("DELETE FROM attempts WHERE expires<=?", now),
      sql("DELETE FROM sessions WHERE expires<=?", now),
    ]);
  }
  const ip = await digest(
    (forgot ? "reset" : "login") +
      (request.headers.get("cf-connecting-ip") || "local"),
  );
  const limit = await get(
    "INSERT INTO attempts VALUES(?,?,1) ON CONFLICT(ip) DO UPDATE SET hits=CASE WHEN expires<=? THEN 1 ELSE hits+1 END, expires=CASE WHEN expires<=? THEN excluded.expires ELSE expires END RETURNING hits",
    ip,
    now + 900000,
    now,
    now,
  );
  if (limit.hits > (forgot ? 5 : 25))
    return fail("Too many attempts. Try again in 15 minutes.", 429);
  async function login(u) {
    const user = await profile(u);
    const session = random();
    const batch = [
      ...(token ? [sql("DELETE FROM sessions WHERE token=?", token)] : []),
      sql(
        "INSERT INTO sessions VALUES(?,?,?,?)",
        await digest(session),
        u.id,
        u.version,
        now + lifetime * 1000,
      ),
    ];
    await db.batch(batch);
    return reply({ user }, 200, session);
  }
  if (action === "google") {
    if (!google) return fail("Google sign-in is unavailable.");
    if (typeof body.credential !== "string" || !body.credential)
      return fail("Google verification failed.");
    const result = await jwtVerify(body.credential, keys, {
      issuer: ["https://accounts.google.com", "accounts.google.com"],
      audience: env.GOOGLE_CLIENT_ID,
      algorithms: ["RS256"],
      requiredClaims: ["exp", "sub", "email"],
    }).catch(() => null);
    const g = result?.payload;
    if (
      g?.email_verified !== true ||
      typeof g.email !== "string" ||
      !g.email ||
      typeof g.sub !== "string" ||
      !g.sub
    )
      return fail("Google verification failed.");
    await sql(
      "INSERT OR IGNORE INTO students(email,name,google) VALUES(?,?,?)",
      g.email.toLowerCase(),
      (String(g.name || "").trim() || g.email).slice(0, 60),
      g.sub,
    ).run();
    const student = await get("SELECT * FROM students WHERE google=?", g.sub);
    return student
      ? login(student)
      : fail("Use the original sign-in method for this account.");
  }
  const { password, name, otp } = body;
  const email = String(body.email || "")
    .trim()
    .toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 254)
    return fail("Enter a valid email.");
  const codeHash = async (code) => {
    const key = await crypto.subtle.importKey(
      "raw",
      bytes(env.OTP_SECRET),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
    return hex(
      await crypto.subtle.sign("HMAC", key, bytes(email + "|" + code)),
    );
  };
  if (forgot) {
    if (!reset) return fail("Email delivery is unavailable.");
    const code = String(
      100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000),
    );
    const digest = await codeHash(code);
    const row = await get(
      "UPDATE students SET otp=?, expires=?, tries=5 WHERE email=? AND password IS NOT NULL AND (expires IS NULL OR expires<=?) RETURNING id",
      digest,
      now + 600000,
      email,
      now + 540000,
    );
    if (row)
      waitUntil(
        fetch("https://api.resend.com/emails", {
          method: "POST",
          signal: AbortSignal.timeout(8000),
          redirect: "error",
          headers: {
            Authorization: "Bearer " + env.RESEND_API_KEY,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: env.OTP_FROM,
            to: [email],
            subject: "Codnivo password reset",
            text:
              "Your Codnivo code is " + code + ". It expires in 10 minutes.",
          }),
        })
          .then((r) => {
            if (!r.ok) throw new Error(String(r.status));
          })
          .catch(async (error) => {
            // Preserve a newer request if this one failed after a retry.
            const status = /^\d{3}$/.test(error.message)
              ? error.message
              : error.name;
            console.error("Reset email delivery failed", status);
            await sql(
              "UPDATE students SET otp=NULL, expires=NULL, tries=NULL WHERE id=? AND otp=? AND expires=?",
              row.id,
              digest,
              now + 600000,
            ).run();
          })
          .catch(() =>
            console.error("Could not invalidate undelivered reset code"),
          ),
      );
    return reply({});
  }
  if (
    typeof password !== "string" ||
    password.length < 10 ||
    password.length > 256
  )
    return fail("Use 10–256 characters for your password.");
  if (action === "login") {
    const salt =
      (await get("SELECT salt FROM students WHERE email=?", email))?.salt ||
      random();
    const student = await get(
      "SELECT * FROM students WHERE email=? AND password=?",
      email,
      await passwordHash(password, salt),
    );
    return student ? login(student) : fail("Incorrect email or password.");
  }
  const salt = random();
  if (action === "signup") {
    if (typeof name !== "string" || !name.trim() || name.length > 60)
      return fail("Enter your name.");
    const student = await get(
      "INSERT OR IGNORE INTO students(email,name,salt,password) VALUES(?,?,?,?) RETURNING *",
      email,
      name.trim(),
      salt,
      await passwordHash(password, salt),
    );
    return student
      ? login(student)
      : fail("Account unavailable. Try signing in.");
  }
  if (
    action === "reset" &&
    reset &&
    typeof otp === "string" &&
    /^\d{6}$/.test(otp)
  ) {
    const attempt = await get(
      "UPDATE students SET tries=tries-1 WHERE email=? AND tries>0 AND expires>? RETURNING id,otp",
      email,
      now,
    );
    const expected = await codeHash(otp);
    if (attempt && safeEqual(attempt.otp, expected)) {
      const changed = await get(
        "UPDATE students SET salt=?,password=?,version=version+1,otp=NULL,expires=NULL,tries=NULL WHERE id=? AND otp=? AND expires>? RETURNING id",
        salt,
        await passwordHash(password, salt),
        attempt.id,
        expected,
        Date.now(),
      );
      if (changed) return reply({});
    }
  }
  return fail("Invalid or expired code.");
}
