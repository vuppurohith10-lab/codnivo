import {
  allowedPlan,
  plannerInput,
  proposalFor,
  wantsPlan,
} from "../../src/ai/project-proposals.js";
import { readPost } from "../../server/request-policy.js";
import { prepareTutor } from "../../src/ai/tutor.js";
const json = (data, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
const encoder = new TextEncoder();
const hex = (b) =>
  Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join(
    "",
  );
const initialized = new WeakSet();
export async function onRequest({ request, env }) {
  const input = await readPost(request);
  if (input.error) return input.error;
  if (!env.AI || !env.CODNIVO_DB)
    return json({ error: "AI tutor is temporarily unavailable." }, 503);
  try {
    const prepared = prepareTutor(input.body);
    if (!prepared) return json({}, 400);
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
    const model = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
    if (input.body.propose) {
      const { track, question } = input.body;
      if (!wantsPlan(question)) return json({}, 400);
      const result = await env.AI.run(model, plannerInput(track, question));
      const candidate = proposalFor(result?.response ?? result, track);
      const proposal = allowedPlan(candidate, track, question) ? candidate : null;
      return json({
        proposal,
        text: proposal
          ? "Review the suggested project."
          : "I could not match that to a supported build. Try naming the board and components, or ask for a design explanation.",
      });
    }
    const { messages, related } = prepared;
    const stream =
      request.headers.get("accept")?.includes("text/event-stream") === true;
    const result = await env.AI.run(model, {
      messages,
      stream,
      max_tokens: 750,
      temperature: 0.2,
    });
    if (stream && result instanceof ReadableStream) {
      return new Response(result, {
        headers: {
          "content-type": "text/event-stream; charset=utf-8",
          "cache-control": "no-store, no-transform",
          "x-nivo-lesson": encodeURIComponent(JSON.stringify(related)),
        },
      });
    }
    return typeof result?.response === "string" && result.response
      ? json({ text: result.response, related })
      : json({ error: "AI tutor did not return a reply." }, 503);
  } catch {
    return json({ error: "AI tutor is temporarily unavailable." }, 503);
  }
}
