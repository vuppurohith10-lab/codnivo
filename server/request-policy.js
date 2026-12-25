import { z } from "zod";

const jsonObjectSchema = z.record(z.string(), z.unknown());

// Run before accessing D1, forwarding to an account origin or invoking Workers AI.
export function allowedPost(site, origin, target) {
  return (
    (!site || site === "same-origin" || site === "none") &&
    (origin == null || origin === target)
  );
}

const maxBytes = 12 * 1024;
const reject = (status, error) => ({
  error: Response.json(
    { error },
    { status, headers: { "Cache-Control": "no-store" } },
  ),
});

export async function readPost(request) {
  const h = request.headers;
  if (
    request.method !== "POST" ||
    !allowedPost(
      h.get("sec-fetch-site"),
      h.get("origin"),
      new URL(request.url).origin,
    ) ||
    h.get("x-codnivo") !== "1" ||
    h.get("content-type")?.split(";")[0].trim().toLowerCase() !==
      "application/json"
  )
    return reject(403, "Invalid request.");
  if (Number(h.get("content-length")) > maxBytes)
    return reject(413, "Request too large.");
  if (!request.body) return reject(400, "Missing request body.");
  const reader = request.body.getReader();
  try {
    const bytes = new Uint8Array(maxBytes);
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (size + value.byteLength > maxBytes) {
        reader.cancel().catch(() => {});
        return reject(413, "Request too large.");
      }
      bytes.set(value, size);
      size += value.byteLength;
    }
    const raw = new TextDecoder("utf-8", { fatal: true }).decode(
      bytes.subarray(0, size),
    );
    const parsed = jsonObjectSchema.safeParse(JSON.parse(raw));
    if (!parsed.success)
      return reject(400, "Expected a JSON object.");
    return { raw, body: parsed.data };
  } catch {
    return reject(400, "Invalid request body.");
  } finally {
    reader.releaseLock();
  }
}
