// Owner access is separate from learner sign-in. No student role or password
// grants access. A fresh Google token must match a browser-bound challenge.
import { createRemoteJWKSet, jwtVerify } from "jose";
import { progressKeys } from "./progress-store.js";

const keys = createRemoteJWKSet(
  new URL("https://www.googleapis.com/oauth2/v3/certs"),
);
const hex = (bytes) =>
  Array.from(new Uint8Array(bytes), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
const random = () => hex(crypto.getRandomValues(new Uint8Array(32)));
const hash = async (text) =>
  hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
const seconds = 15 * 60;

export const adminSchema =
  "CREATE TABLE IF NOT EXISTS owner_sessions(nonce TEXT PRIMARY KEY, token TEXT UNIQUE, owner TEXT NOT NULL, expires INTEGER NOT NULL)";
export function ownerEmail(env) {
  const email = env.ADMIN_GOOGLE_EMAIL?.trim().toLowerCase();
  return /^[a-z0-9.]+@gmail\.com$/.test(email) ? email : null;
}
export function ownerStudent(env, student) {
  return Boolean(
    student?.google && student.email && student.email === ownerEmail(env),
  );
}
function cookie(request) {
  return request.headers
    .get("cookie")
    ?.match(/(?:^|;\s*)__Host-codnivo-admin=([a-f0-9]{64})(?:;|$)/)?.[1];
}
export async function endAdminSession(db, request, all = false) {
  // Keep consumed nonces until after the verification window.
  const raw = cookie(request);
  if (all)
    await db
      .prepare("UPDATE owner_sessions SET token=NULL WHERE token IS NOT NULL")
      .run();
  else if (raw)
    await db
      .prepare("UPDATE owner_sessions SET token=NULL WHERE token=?")
      .bind(await hash(raw))
      .run();
}
function reply(data, status = 200, token, ttl = 0) {
  const headers = new Headers({ "Cache-Control": "private, no-store" });
  if (token !== undefined)
    headers.set(
      "Set-Cookie",
      "__Host-codnivo-admin=" +
        token +
        "; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=" +
        ttl,
    );
  return Response.json(data, { status, headers });
}
const denied = () => reply({ error: "Owner verification required." }, 403);

async function verify(credential, audience) {
  const { payload } = await jwtVerify(credential, keys, {
    issuer: ["https://accounts.google.com", "accounts.google.com"],
    audience,
    algorithms: ["RS256"],
    maxTokenAge: "5m",
    requiredClaims: ["exp", "iat", "email", "sub", "nonce"],
  });
  return payload;
}

export async function adminRequest(request, env, body, initialize) {
  const db = env.CODNIVO_DB,
    owner = ownerEmail(env),
    client = env.GOOGLE_CLIENT_ID;
  const raw = cookie(request);
  if (
    !db ||
    env.ACCOUNT_ORIGIN ||
    !owner ||
    !/^[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(client)
  )
    return reply({ error: "Owner access unavailable." }, 503);
  const now = Date.now();
  const identity = await hash(owner + ":" + client);
  if (body.action === "logout") {
    if (raw) {
      await initialize(db);
      await endAdminSession(db, request);
    }
    return reply({}, 200, "");
  }
  if (body.action === "login") {
    if (!raw || typeof body.credential !== "string" || !body.credential)
      return denied();
    await initialize(db);
    const ip = await hash(
      "admin:" + (request.headers.get("cf-connecting-ip") || "local"),
    );
    const limit = await db
      .prepare(
        "INSERT INTO attempts VALUES(?,?,1) ON CONFLICT(ip) DO UPDATE SET hits=CASE WHEN expires<=? THEN 1 ELSE hits+1 END, expires=CASE WHEN expires<=? THEN excluded.expires ELSE expires END RETURNING hits",
      )
      .bind(ip, now + 900000, now, now)
      .first();
    if (limit.hits > 10)
      return reply({ error: "Try again in 15 minutes." }, 429);
    const google = await verify(body.credential, client).catch(() => null);
    const nonce = await hash("challenge:" + raw);
    if (
      google?.email_verified !== true ||
      google.email?.toLowerCase() !== owner ||
      !google.sub ||
      google.nonce !== nonce ||
      (google.azp && google.azp !== client)
    )
      return denied();
    const session = random();
    const token = await hash(session);
    await db
      .prepare("DELETE FROM owner_sessions WHERE expires<=?")
      .bind(now)
      .run();
    const accepted = await db
      .prepare(
        "INSERT OR IGNORE INTO owner_sessions(nonce,token,owner,expires) VALUES(?,?,?,?) RETURNING expires",
      )
      .bind(nonce, token, identity, now + seconds * 1000)
      .first();
    return accepted ? reply({}, 200, session, seconds) : denied();
  }
  if (body.action !== "overview") return reply({}, 400);
  let active;
  if (raw) {
    await initialize(db);
    active = await db
      .prepare(
        "SELECT expires FROM owner_sessions WHERE token=? AND owner=? AND expires>?",
      )
      .bind(await hash(raw), identity, now)
      .first();
  }
  if (!active) {
    const challenge = random();
    return reply(
      { client, nonce: await hash("challenge:" + challenge) },
      401,
      challenge,
      300,
    );
  }
  const [accounts, sessions, usage] = await Promise.all([
    db
      .prepare(
        "SELECT COUNT(*) AS total,COUNT(google) AS google,COUNT(password) AS password,COUNT(progress) AS saved FROM students",
      )
      .first(),
    db
      .prepare(
        "SELECT COUNT(*) AS total,COUNT(DISTINCT t.student) AS accounts FROM sessions t JOIN students s ON t.student=s.id AND t.version=s.version WHERE t.expires>?",
      )
      .bind(now)
      .first(),
    db
      .prepare(
        "SELECT COALESCE(SUM(hits),0) AS requests,COALESCE(SUM(MAX(hits-12,0)),0) AS blocked FROM attempts WHERE ip GLOB 'chat-*' AND expires=?",
      )
      .bind((Math.floor(now / 86400000) + 1) * 86400000)
      .first(),
  ]);
  const encryption = await progressKeys(env).then(
    () => true,
    () => false,
  );
  const reset = [env.RESEND_API_KEY, env.OTP_FROM, env.OTP_SECRET].every(
    (v) => typeof v === "string" && v.trim().length > 0,
  );
  return reply({
    accounts,
    sessions,
    usage,
    security: { encryption, reset, ai: Boolean(env.AI) },
    now,
    expires: active.expires,
  });
}
