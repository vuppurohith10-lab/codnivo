import { validGrades } from "./assessments.js";
import express from "express";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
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
import { lessons } from "./catalog.js";
const env = process.env,
  port = Number(env.PORT || 3000),
  prod = env.NODE_ENV === "production";
const app = express(),
  db = new DatabaseSync(env.DB_PATH || "codnivo.sqlite");
if (prod) app.set("trust proxy", "loopback");
const google = new OAuth2Client(env.GOOGLE_CLIENT_ID);
const smtp =
  env.SMTP_HOST &&
  nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: +env.SMTP_PORT || 587,
    secure: env.SMTP_PORT === "465",
    requireTLS: env.SMTP_PORT !== "465",
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
  });
const devOTP = !prod && !smtp && env.DEV_OTP === "true";
db.exec(`CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,email TEXT UNIQUE,name TEXT,password TEXT,google TEXT UNIQUE,progress TEXT);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,user INTEGER,expires INTEGER);
CREATE TABLE IF NOT EXISTS resets(user INTEGER PRIMARY KEY,digest TEXT,expires INTEGER,tries INTEGER);`);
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
async function passwordHash(p, salt = token()) {
  const key = await promisify(scrypt)(p, salt, 64, {
    N: 131072,
    r: 8,
    p: 1,
    maxmem: 160 * 1024 * 1024,
  });
  return salt + ":" + key.toString("hex");
}
const cookie = { httpOnly: true, sameSite: "lax", secure: prod, path: "/" },
  lifetime = 604800000;
const profile = (u) =>
  u && {
    name: u.name,
    email: u.email,
    progress: JSON.parse(u.progress || "null"),
  };
app.use(
  helmet({
    crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
    contentSecurityPolicy: {
      directives: {
        "script-src": [
          "'self'",
          "'wasm-unsafe-eval'",
          "https://accounts.google.com",
        ],
        "frame-src": ["https://accounts.google.com"],
        "connect-src": ["'self'", "https://accounts.google.com"],
        "upgrade-insecure-requests": prod ? [] : null,
      },
    },
  }),
);
app.use(
  "/clang",
  express.static("node_modules/@live-codes/clang-wasm/assets", {
    maxAge: "7d",
  }),
);
app.use(express.static("dist"));
app.use("/api", express.json({ limit: "12kb" }), (req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (
    req.method === "POST" &&
    (!req.is("application/json") || req.headers["x-codnivo"] !== "1")
  )
    return res.sendStatus(403);
  req.sid = hash(
    req.headers.cookie?.match(/(?:^|; )sid=([a-f0-9]{64})/)?.[1] || "",
  );
  req.user = sql(
    "SELECT users.* FROM sessions JOIN users ON users.id=sessions.user WHERE token=? AND expires>?",
  ).get(req.sid, Date.now());
  next();
});
app.get("/api/me", (req, res) =>
  res.json({
    user: profile(req.user),
    google: env.GOOGLE_CLIENT_ID,
    reset: !!smtp || devOTP,
  }),
);
app.post("/api/progress", (req, res) => {
  if (!req.user) return res.sendStatus(401);
  const { done, saved, current, grades = {}, tab = "lesson" } = req.body || {};
  const valid = (n) => Number.isInteger(n) && !!lessons[n];
  if (
    !valid(current) ||
    !validGrades(grades) ||
    !["lesson", "quiz", "coding"].includes(tab) ||
    ![done, saved].every(
      (a) => Array.isArray(a) && a.every(valid) && new Set(a).size === a.length,
    )
  )
    return res.sendStatus(400);
  sql("UPDATE users SET progress=? WHERE id=?").run(
    JSON.stringify({ done, saved, current, grades, tab }),
    req.user.id,
  );
  res.json({});
});
app.post("/api/logout", (req, res) => {
  sql("DELETE FROM sessions WHERE token=?").run(req.sid);
  res.clearCookie("sid", cookie).json({});
});
const limit = (max, minutes) =>
  rateLimit({
    limit: max,
    windowMs: minutes * 60000,
    message: { error: "Too many attempts. Please try again later." },
  });
app.use("/api/forgot", limit(5, 15));
app.post("/api/tutor", limit(12, 10), async (req, res) => {
  if (env.NODE_ENV === "test" || env.OFFLINE_TUTOR === "true")
    return res.json({ offline: true });
  try {
    const response = await fetch("https://codnivo.in/api/tutor", {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(21000),
      headers: { "Content-Type": "application/json", "X-Codnivo": "1" },
      body: JSON.stringify(req.body),
    });
    res.status(response.status).json(await response.json());
  } catch {
    res.json({ offline: true });
  }
});
app.post("/api/:action", limit(25, 10), async (req, res) => {
  const action = req.params.action;
  const fail = (error) => res.status(400).json({ error });
  let { email, password, name, otp, credential } = req.body || {};
  function login(u) {
    const raw = token();
    sql("DELETE FROM sessions WHERE expires<=? OR token=?").run(
      Date.now(),
      req.sid,
    );
    sql("INSERT INTO sessions VALUES(?,?,?)").run(
      hash(raw),
      u.id,
      Date.now() + lifetime,
    );
    res
      .cookie("sid", raw, { ...cookie, maxAge: lifetime })
      .json({ user: profile(u) });
  }
  if (action === "google") {
    if (!env.GOOGLE_CLIENT_ID) return fail("Google sign-in is not configured.");
    if (typeof credential !== "string" || !credential)
      return fail("Google verification failed.");
    const ticket = await google
      .verifyIdToken({ idToken: credential, audience: env.GOOGLE_CLIENT_ID })
      .catch(() => null);
    const g = ticket?.getPayload();
    if (!g?.email_verified) return fail("Google verification failed.");
    email = g.email.toLowerCase();
    const existing = sql("SELECT * FROM users WHERE google=?").get(g.sub);
    if (existing) return login(existing);
    if (sql("SELECT id FROM users WHERE email=?").get(email))
      return fail("Please sign in with your existing password.");
    sql("INSERT INTO users(email,name,google) VALUES(?,?,?)").run(
      email,
      g.name || email,
      g.sub,
    );
    return login(sql("SELECT * FROM users WHERE google=?").get(g.sub));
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
    const row = u && sql("SELECT * FROM resets WHERE user=?").get(u.id);
    const bad = () => fail("Invalid or expired code.");
    if (
      !row ||
      row.expires < Date.now() ||
      row.tries <= 0 ||
      typeof otp !== "string" ||
      !/^\d{6}$/.test(otp)
    )
      return bad();
    sql("UPDATE resets SET tries=tries-1 WHERE user=?").run(u.id);
    if (!safeEqual(row.digest, digest(u.id, otp))) return bad();
    const encoded = await passwordHash(password);
    if (
      !sql("DELETE FROM resets WHERE user=? AND digest=? AND expires>?").run(
        u.id,
        row.digest,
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
  res.status(500).json({ error: "Unable to complete request." }),
);
app.listen(port, "127.0.0.1", () => console.log("http://127.0.0.1:" + port));
