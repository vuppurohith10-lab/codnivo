import { promptFor } from "../../tutor.js";
const json = (data, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
const encoder = new TextEncoder();
const hex = (b) =>
  Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join(
    "",
  );
const initialized = new WeakSet();
export async function onRequest({ request, env }) {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none")
    return json({ error: "Cross-site requests are blocked." }, 403);
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).origin !== new URL(request.url).origin)
        return json({ error: "Cross-origin requests are blocked." }, 403);
    } catch {
      return json({ error: "Invalid request origin." }, 403);
    }
  }
  if (
    request.method !== "POST" ||
    request.headers.get("x-codnivo") !== "1" ||
    request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !==
      "application/json"
  )
    return json({ error: "Invalid request." }, 403);
  if (!env.AI || !env.CODNIVO_DB)
    return json({ error: "AI tutor is temporarily unavailable." }, 503);
  if (Number(request.headers.get("content-length")) > 12288)
    return json({}, 413);
  try {
    if (!initialized.has(env.CODNIVO_DB)) {
      await env.CODNIVO_DB.batch([
        env.CODNIVO_DB.prepare(
          "CREATE TABLE IF NOT EXISTS attempts(ip TEXT PRIMARY KEY,expires INTEGER,hits INTEGER)",
        ),
        env.CODNIVO_DB.prepare(
          "CREATE INDEX IF NOT EXISTS deadlines ON attempts(expires)",
        ),
      ]);
      initialized.add(env.CODNIVO_DB);
    }
    const body = await request.text();
    if (encoder.encode(body).length > 12288) return json({}, 413);
    let payload;
    try {
      payload = JSON.parse(body);
    } catch {
      return json({}, 400);
    }
    const messages = promptFor(payload || {});
    if (!messages) return json({}, 400);
    const now = Date.now(),
      dayMs = 86400000,
      ip = request.headers.get("cf-connecting-ip") || "local";
    const bucket = await crypto.subtle.digest(
      "SHA-256",
      encoder.encode("tutor-" + ip + "-" + Math.floor(now / dayMs)),
    );
    const key = "chat-" + hex(bucket);
    if (Math.random() < 0.05) {
      await env.CODNIVO_DB.prepare("DELETE FROM attempts WHERE expires<=?")
        .bind(now)
        .run();
    }
    const count = await env.CODNIVO_DB.prepare(
      "INSERT INTO attempts VALUES(?,?,1) ON CONFLICT(ip) DO UPDATE SET hits=CASE WHEN expires<=? THEN 1 ELSE hits+1 END, expires=CASE WHEN expires<=? THEN excluded.expires ELSE expires END RETURNING hits",
    )
      .bind(key, (Math.floor(now / dayMs) + 1) * dayMs, now, now)
      .first();
    if (count.hits > 12)
      return json(
        { error: "Daily AI tutor limit reached. Try again tomorrow." },
        429,
      );
    const result = await env.AI.run(
      "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
      { messages, max_tokens: 600, temperature: 0.3 },
    );
    return typeof result?.response === "string" && result.response
      ? json({ text: result.response })
      : json({ error: "AI tutor did not return a reply." }, 503);
  } catch {
    return json({ error: "AI tutor is temporarily unavailable." }, 503);
  }
}
