import { promptFor } from "../../tutor.js";
const json = (data, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
export async function onRequest({ request, env }) {
  if (
    request.method !== "POST" ||
    request.headers.get("x-codnivo") !== "1" ||
    !request.headers.get("content-type")?.startsWith("application/json")
  )
    return json({}, 403);
  if (!env.AI || !env.CODNIVO_DB) return json({}, 503);
  if (Number(request.headers.get("content-length")) > 12288)
    return json({}, 413);
  try {
    const body = await request.text();
    const messages = body.length < 12288 && promptFor(JSON.parse(body) || {});
    if (!messages) return json({}, 400);
    const now = Date.now(),
      ip = request.headers.get("cf-connecting-ip") || "local";
    const bucket = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(
        "tutor-" + ip + "-" + Math.floor(now / 86400000),
      ),
    );
    const key = "chat-" + Array.from(new Uint8Array(bucket)).join("-");
    const count = await env.CODNIVO_DB.prepare(
      "INSERT INTO attempts VALUES(?,?,1) ON CONFLICT(ip) DO UPDATE SET hits=CASE WHEN expires<=? THEN 1 ELSE hits+1 END, expires=CASE WHEN expires<=? THEN excluded.expires ELSE expires END RETURNING hits",
    )
      .bind(key, now + 600000, now, now)
      .first();
    if (count.hits > 12) return json({}, 429);
    const result = await env.AI.run(
      "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
      { messages, max_tokens: 420, temperature: 0.3 },
    );
    return result?.response ? json({ text: result.response }) : json({}, 503);
  } catch {
    return json({}, 503);
  }
}
