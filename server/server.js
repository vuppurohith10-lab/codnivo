import { allowedPost } from "./request-policy.js";
import { readFileSync, writeFileSync } from "node:fs";
import {
  progressKeys,
  validateProgress,
  studentProfile,
  sealProgress,
  openProgress,
} from "./progress-store.js";
import express from "express";
import helmet from "helmet";
import { isIP } from "node:net";
import { rateLimit, ipKeyGenerator } from "express-rate-limit";
import { DatabaseSync } from "node:sqlite";
import {
  randomBytes,
  randomInt,
  scrypt,
  timingSafeEqual,
  createHash,
  createHmac,
} from "node:crypto";
import { promisify } from "node:util";
import { OAuth2Client } from "google-auth-library";
import nodemailer from "nodemailer";

const env = process.env,
  port = Number(env.PORT || 3000),
  prod = env.NODE_ENV === "production";
const app = express(),
  db = new DatabaseSync(env.DB_PATH || "codnivo.sqlite");
if (prod) app.set("trust proxy", "loopback");
const clientId = /^[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(
  env.GOOGLE_CLIENT_ID,
)
  ? env.GOOGLE_CLIENT_ID
  : undefined;
const google = new OAuth2Client(clientId);
const smtp =
  env.SMTP_HOST &&
  nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: +env.SMTP_PORT || 587,
    secure: env.SMTP_PORT === "465",
    requireTLS: env.SMTP_PORT !== "465",
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
  });
const devOTP = !prod && !smtp && env.DEV_OTP === "true";
db.exec(`CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,email TEXT UNIQUE,name TEXT,password TEXT,google TEXT UNIQUE,progress TEXT);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,user INTEGER,expires INTEGER);
CREATE TABLE IF NOT EXISTS resets(user INTEGER PRIMARY KEY,digest TEXT,expires INTEGER,tries INTEGER);
CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires);
CREATE INDEX IF NOT EXISTS sessions_by_user ON sessions(user);
CREATE INDEX IF NOT EXISTS resets_expiry ON resets(expires);`);
const sql = (q) => db.prepare(q),
  token = () => randomBytes(32).toString("hex"),
  secret = token();
const hash = (t) => createHash("sha256").update(t).digest("hex");
function safeEqual(a, b) {
  const ba = Buffer.from(String(a ?? ""));
  const bb = Buffer.from(String(b ?? ""));
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}
const digest = (id, otp) =>
  createHmac("sha256", secret)
    .update(id + ":" + otp)
    .digest("hex");
const maxScrypt = Math.min(
  4,
  Math.max(1, Math.floor(Number(env.MAX_SCRYPT)) || 2),
);
let activeScrypt = 0;
const scryptWaiters = [];
function acquireScrypt() {
  if (activeScrypt < maxScrypt) {
    activeScrypt++;
    return Promise.resolve();
  }
  return new Promise((resolve) => scryptWaiters.push(resolve));
}
function releaseScrypt() {
  const next = scryptWaiters.shift();
  if (next) next();
  else activeScrypt--;
}
async function passwordHash(p, salt = token()) {
  if (scryptWaiters.length >= 16) throw new Error("Server busy");
  await acquireScrypt();
  try {
    const key = await promisify(scrypt)(p, salt, 64, {
      N: 131072,
      r: 8,
      p: 1,
      maxmem: 160 * 1024 * 1024,
    });
    return salt + ":" + key.toString("hex");
  } finally {
    releaseScrypt();
  }
}
const cookie = { httpOnly: true, sameSite: "lax", secure: prod, path: "/" },
  lifetime = 604800000;
// Local development keeps its own key beside the local SQLite file. Never
// generate a replacement for a missing production secret.
function storageConfig() {
  if (prod || env.PROGRESS_KEY) return env;
  if (env.DB_PATH === ":memory:")
    return { PROGRESS_KEY: randomBytes(32).toString("base64") };
  const path = (env.DB_PATH || "codnivo.sqlite") + ".progress-key";
  try {
    writeFileSync(path, randomBytes(32).toString("base64"), {
      flag: "wx",
      mode: 0o600,
    });
  } catch (e) {
    if (e.code !== "EEXIST") throw e;
  }
  return { PROGRESS_KEY: readFileSync(path, "utf8").trim() };
}
const ring = await progressKeys(storageConfig());
const profile = (u) =>
  studentProfile(u, ring, (sealed, id, original) =>
    sql("UPDATE users SET progress=? WHERE id=? AND progress=?").run(
      sealed,
      id,
      original,
    ),
  );
app.use(
  helmet({
    crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
    crossOriginResourcePolicy: { policy: "same-origin" },
    hsts: prod
      ? { maxAge: 31536000, includeSubDomains: true, preload: true }
      : false,
    frameguard: { action: "deny" },
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
    contentSecurityPolicy: {
      directives: {
        "default-src": ["'self'"],
        "script-src": [
          "'self'",
          "'wasm-unsafe-eval'",
          "https://accounts.google.com",
          "https://nap5k.com",
          "https://n6wxm.com",
        ],
        "style-src": [
          "'self'",
          "'unsafe-inline'",
          "https://accounts.google.com",
        ],
        "img-src": [
          "'self'",
          "data:",
          "blob:",
          "https:",
        ],
        "font-src": ["'self'", "data:"],
        "worker-src": ["'self'", "blob:"],
        "frame-src": ["'self'", "https://accounts.google.com", "https:"],
        "connect-src": ["'self'", "https:"],
        "frame-ancestors": ["'none'"],
        "object-src": ["'none'"],
        "base-uri": ["'none'"],
        "form-action": ["'self'"],
        "upgrade-insecure-requests": prod ? [] : null,
      },
    },
  }),
);
app.use((req, res, next) => {
  res.set(
    "Permissions-Policy",
    "accelerometer=(), autoplay=(self), camera=(self), clipboard-read=(), clipboard-write=(self), display-capture=(), encrypted-media=(), fullscreen=(self), geolocation=(), gyroscope=(), hid=(), magnetometer=(), microphone=(), midi=(), payment=(), picture-in-picture=(), publickey-credentials-get=(), screen-wake-lock=(), serial=(), sync-xhr=(), usb=(), xr-spatial-tracking=()",
  );
  res.set("Origin-Agent-Cluster", "?1");
  res.set("X-DNS-Prefetch-Control", "off");
  res.set("X-Permitted-Cross-Domain-Policies", "none");
  res.set("X-Download-Options", "noopen");
  next();
});
app.use(
  "/clang",
  express.static("node_modules/@live-codes/clang-wasm/assets", {
    maxAge: "7d",
  }),
);
app.get("/.well-known/security.txt", (req, res) =>
  res.sendFile(".well-known/security.txt", { root: "dist", dotfiles: "allow" }),
);
app.get(["/syllabus", "/syllabus/"], (_req, res) =>
  res.sendFile("syllabus.html", { root: "dist" }),
);
// Isolate the embedded Raspberry Pi Pyodide simulator to /pi-lab with COOP/COEP
// while keeping the main LMS origin safe for Google Sign-In and strict CSP.
app.use("/pi-lab", (req, res, next) => {
  res.set("Cross-Origin-Opener-Policy", "same-origin");
  res.set("Cross-Origin-Embedder-Policy", "require-corp");
  res.set("Cross-Origin-Resource-Policy", "same-origin");
  res.set("X-Frame-Options", "SAMEORIGIN");
  res.set("Permissions-Policy", "camera=(self), autoplay=(self), microphone=(), geolocation=(), payment=(), usb=(), display-capture=(), serial=(), hid=(), clipboard-read=()");
  res.set(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; worker-src 'self' blob:; connect-src 'self' blob:; frame-ancestors 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; script-src-attr 'none'",
  );
  if (/^\/assets\/python\.worker-[\w-]+\.js$/.test(req.path))
    res.set("Content-Security-Policy", "default-src 'none'; script-src 'self' 'unsafe-eval' 'wasm-unsafe-eval' blob:; connect-src 'self' blob:; worker-src 'none'");
  next();
});
app.use(["/syllabus", "/learn"], (_req, res, next) => {
  res.set(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self' 'wasm-unsafe-eval' https://accounts.google.com https://static.cloudflareinsights.com https://nap5k.com https://n6wxm.com; style-src 'self' 'unsafe-inline' https://accounts.google.com; img-src 'self' data: blob: https:; font-src 'self' data:; worker-src 'self' blob:; frame-src 'self' https://accounts.google.com https:; connect-src 'self' https:; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; script-src-attr 'none'; form-action 'self'" +
      (prod ? "; upgrade-insecure-requests" : ""),
  );
  next();
});
app.use("/security", (_req, res, next) => {
  res.set("Referrer-Policy", "no-referrer");
  res.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), display-capture=(), payment=(), usb=()");
  next();
});
app.use(express.static("dist", { extensions: ["html"], redirect: false }));
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "private, no-store, no-transform");
  res.set("X-Robots-Tag", "noindex, nofollow");
  res.set(
    "Permissions-Policy",
    "accelerometer=(), camera=(), clipboard-read=(), display-capture=(), geolocation=(), gyroscope=(), hid=(), magnetometer=(), microphone=(), midi=(), payment=(), serial=(), usb=()",
  );
  res.set("Cross-Origin-Opener-Policy", "same-origin");
  res.set("Cross-Origin-Resource-Policy", "same-origin");
  res.set("Origin-Agent-Cluster", "?1");
  res.set(
    "Content-Security-Policy",
    "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  );
  res.set("Referrer-Policy", "no-referrer");
  next();
});
app.use("/api", (req, res, next) => {
  if (
    req.method === "POST" &&
    (!req.is("application/json") || req.headers["x-codnivo"] !== "1")
  )
    return res.sendStatus(403);
  if (
    req.method === "POST" &&
    !allowedPost(
      req.get("sec-fetch-site"),
      req.get("origin"),
      req.protocol + "://" + req.get("host"),
    )
  )
    return res.sendStatus(403);
  next();
});
app.use("/api", express.json({ limit: "12kb" }), (req, res, next) => {
  if (req.method === "POST" && (!req.body || Array.isArray(req.body)))
    return res.status(400).json({ error: "Expected a JSON object." });
  const rawSid = req.headers.cookie?.match(
    /(?:^|;\s*)sid=([a-f0-9]{64})(?:;|$)/,
  )?.[1];
  req.sid = rawSid ? hash(rawSid) : null;
  req.user = req.sid
    ? sql(
        "SELECT users.* FROM sessions JOIN users ON users.id=sessions.user WHERE token=? AND expires>?",
      ).get(req.sid, Date.now())
    : undefined;
  next();
});
app.get("/api/me", async (req, res) =>
  res.json({
    user: req.user ? await profile(req.user) : undefined,
    progressEncryption: true,
    google: clientId,
    reset: !!smtp || devOTP,
  }),
);
app.post("/api/progress", async (req, res) => {
  if (!req.user) return res.sendStatus(401);
  const value = validateProgress(req.body);
  if (!value) return res.sendStatus(400);
  await openProgress(ring, req.user.id, req.user.progress);
  const sealed = await sealProgress(ring, req.user.id, value);
  const result = sql(
    "UPDATE users SET progress=? WHERE id=? AND EXISTS (SELECT 1 FROM sessions WHERE token=? AND user=users.id AND expires>?)",
  ).run(sealed, req.user.id, req.sid, Date.now());
  if (!result.changes) return res.sendStatus(401);
  res.json({});
});
app.post("/api/logout-all", (req, res) => {
  if (!req.user) return res.status(401).json({ error: "Sign in again." });
  sql("DELETE FROM sessions WHERE user=?").run(req.user.id);
  res.clearCookie("sid", cookie).json({});
});
app.post("/api/logout", (req, res) => {
  if (req.sid) sql("DELETE FROM sessions WHERE token=?").run(req.sid);
  res.clearCookie("sid", cookie).json({});
});
const limit = (max, minutes) =>
  rateLimit({
    limit: max,
    keyGenerator(req) {
      // Caddy overwrites X-Forwarded-For. Only accept the original visitor
      // address from a Pages proxy authenticated with our shared secret.
      const visitor = req.get("x-codnivo-client");
      if (
        env.ACCOUNT_PROXY_SECRET &&
        safeEqual(req.get("x-codnivo-proxy"), env.ACCOUNT_PROXY_SECRET) &&
        isIP(visitor)
      )
        return ipKeyGenerator(visitor);
      return ipKeyGenerator(req.ip);
    },
    windowMs: minutes * 60000,
    message: { error: "Too many attempts. Please try again later." },
  });
app.use("/api/forgot", limit(5, 15));
app.post("/api/tutor", limit(12, 10), async (req, res) => {
  if (
    req.get("x-codnivo-forwarded") ||
    env.NODE_ENV === "test" ||
    env.OFFLINE_TUTOR === "true"
  )
    return res.json({ offline: true });
  // In production on a standalone Node server, never forward back to self.
  const rawTarget = env.TUTOR_URL;
  if (!rawTarget) return res.json({ offline: true });
  try {
    const target = new URL(rawTarget);
    const reqHost = String(req.headers.host || "")
      .split(":")[0]
      .toLowerCase();
    if (
      target.protocol !== "https:" ||
      target.hostname.toLowerCase() === reqHost ||
      ["127.0.0.1", "localhost", "[::1]"].includes(
        target.hostname.toLowerCase(),
      )
    )
      return res.json({ offline: true });
    const response = await fetch(target.toString(), {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(21000),
      headers: {
        "Content-Type": "application/json",
        "X-Codnivo": "1",
        "X-Codnivo-Forwarded": "1",
      },
      body: JSON.stringify(req.body),
    });
    if (!response.headers.get("content-type")?.includes("application/json"))
      return res.json({ offline: true });
    res.status(response.status).json(await response.json());
  } catch {
    res.json({ offline: true });
  }
});
app.post("/api/:action", limit(25, 10), async (req, res) => {
  const action = req.params.action;
  const fail = (error) => res.status(400).json({ error });
  let { email, password, name, otp, credential } = req.body || {};
  async function login(u) {
    const user = await profile(u);
    const raw = token();
    sql("DELETE FROM sessions WHERE expires<=? OR token=?").run(
      Date.now(),
      req.sid || "",
    );
    sql("DELETE FROM resets WHERE expires<=?").run(Date.now());
    sql("INSERT INTO sessions VALUES(?,?,?)").run(
      hash(raw),
      u.id,
      Date.now() + lifetime,
    );
    res.cookie("sid", raw, { ...cookie, maxAge: lifetime }).json({ user });
  }
  if (action === "google") {
    if (!clientId) return fail("Google sign-in is not configured.");
    if (typeof credential !== "string" || !credential)
      return fail("Google verification failed.");
    const ticket = await google
      .verifyIdToken({ idToken: credential, audience: clientId })
      .catch(() => null);
    const g = ticket?.getPayload();
    if (!g?.email_verified || !g.email || !g.sub)
      return fail("Google verification failed.");
    email = g.email.toLowerCase();
    const existing = sql("SELECT * FROM users WHERE google=?").get(g.sub);
    if (existing) return login(existing);
    if (sql("SELECT id FROM users WHERE email=?").get(email))
      return fail("Please sign in with your existing password.");
    const displayName = String(g.name || email)
      .trim()
      .slice(0, 60);
    sql("INSERT OR IGNORE INTO users(email,name,google) VALUES(?,?,?)").run(
      email,
      displayName || email.slice(0, 60),
      g.sub,
    );
    const created = sql("SELECT * FROM users WHERE google=?").get(g.sub);
    if (!created) return fail("Please sign in with your existing password.");
    return login(created);
  }
  email = String(email || "")
    .trim()
    .toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 254)
    return fail("Enter a valid email.");
  const find = () => sql("SELECT * FROM users WHERE email=?").get(email);
  const u = find();
  if (action === "forgot") {
    if (!smtp && !devOTP)
      return fail("Email delivery has not been configured.");
    if (u?.password) {
      const now = Date.now(),
        old = sql("SELECT * FROM resets WHERE user=?").get(u.id);
      if (!old || old.expires < now + 540000) {
        const code = String(randomInt(100000, 1000000));
        sql("INSERT OR REPLACE INTO resets VALUES(?,?,?,5)").run(
          u.id,
          digest(u.id, code),
          now + 600000,
        );
        if (devOTP) console.log("Local reset code:", code);
        else
          smtp
            .sendMail({
              from: env.SMTP_FROM || env.SMTP_USER,
              to: { address: email },
              subject: "Codnivo password reset",
              text:
                "Your Codnivo code is " + code + ". It expires in 10 minutes.",
            })
            .catch(() => console.error("SMTP delivery failed"));
      }
    }
    return res.json({});
  }
  if (
    typeof password !== "string" ||
    password.length < 10 ||
    password.length > 256
  )
    return fail("Use 10–256 characters for your password.");
  if (action === "signup") {
    if (typeof name !== "string" || !name.trim() || name.length > 60)
      return fail("Enter your name.");
    const encoded = await passwordHash(password);
    const created = sql(
      "INSERT OR IGNORE INTO users(email,name,password) VALUES(?,?,?)",
    ).run(email, name.trim(), encoded);
    if (!created.changes) return fail("Account unavailable. Try signing in.");
    return login(find());
  }
  if (action === "login") {
    const encoded = await passwordHash(password, u?.password?.split(":")[0]);
    if (
      !u?.password ||
      !safeEqual(encoded, u.password) ||
      find()?.password !== encoded
    )
      return fail("Incorrect email or password.");
    return login(u);
  }
  if (action === "reset") {
    const bad = () => fail("Invalid or expired code.");
    const now = Date.now();
    const attempt =
      u &&
      typeof otp === "string" &&
      /^\d{6}$/.test(otp) &&
      sql(
        "UPDATE resets SET tries=tries-1 WHERE user=? AND tries>0 AND expires>? RETURNING digest",
      ).get(u.id, now);
    if (!attempt) return bad();
    if (!safeEqual(attempt.digest, digest(u.id, otp))) return bad();
    const encoded = await passwordHash(password);
    if (
      !sql("DELETE FROM resets WHERE user=? AND digest=? AND expires>?").run(
        u.id,
        attempt.digest,
        Date.now(),
      ).changes
    )
      return bad();
    sql("UPDATE users SET password=? WHERE id=?").run(encoded, u.id);
    sql("DELETE FROM sessions WHERE user=?").run(u.id);
    return res.json({});
  }
  res.sendStatus(404);
});
app.use((err, req, res, next) =>
  res
    .status(
      err.type === "entity.too.large"
        ? 413
        : err.type === "entity.parse.failed"
          ? 400
          : 500,
    )
    .json({ error: "Unable to complete request." }),
);
app.listen(port, "127.0.0.1", () => console.log("http://127.0.0.1:" + port));
