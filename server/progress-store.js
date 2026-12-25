import { validGrades } from "../src/courses/c/assessments.js";
import { lessons } from "../src/courses/c/catalog.js";

export function validateProgress(body) {
  const { current, done, saved, grades = {}, tab = "lesson" } = body || {};
  const valid = (id) => Number.isInteger(id) && !!lessons[id];
  if (
    !valid(current) ||
    !validGrades(grades) ||
    !["lesson", "notes", "quiz", "coding"].includes(tab) ||
    ![done, saved].every(
      (a) =>
        Array.isArray(a) &&
        a.length <= lessons.length &&
        a.every(valid) &&
        new Set(a).size === a.length,
    )
  )
    return null;
  return { current, done, saved, grades, tab };
}

const encode = (text) => new TextEncoder().encode(text);
const b64 = (bytes) => btoa(String.fromCharCode(...bytes));
const from64 = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
const prefix = "gcm1.";
let cached;
async function importKey(value) {
  if (typeof value !== "string" || !/^[A-Za-z0-9+/]{43}=$/.test(value))
    throw Error("Missing or invalid progress key");
  const raw = from64(value);
  const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
  const id = b64(
    new Uint8Array(await crypto.subtle.digest("SHA-256", raw)).slice(0, 12),
  );
  return { key, id };
}
export async function progressKeys({
  PROGRESS_KEY: current,
  PROGRESS_PREVIOUS_KEY: previous,
}) {
  if (cached && cached.current === current && cached.previous === previous)
    return cached.ring;
  const ring = await Promise.all([
    importKey(current),
    ...(previous ? [importKey(previous)] : []),
  ]);
  cached = { current, previous, ring };
  return ring;
}
const algorithm = (iv, student, id) => ({
  name: "AES-GCM",
  iv,
  tagLength: 128,
  additionalData: encode("codnivo:progress:gcm1:" + student + ":" + id),
});
export async function sealProgress(ring, student, value) {
  const { id, key } = ring[0];
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    algorithm(iv, student, id),
    key,
    encode(JSON.stringify(value)),
  );
  return prefix + id + "." + b64(iv) + "." + b64(new Uint8Array(encrypted));
}
export async function openProgress(ring, student, raw) {
  if (raw == null) return { value: null };
  if (!raw.startsWith(prefix)) {
    const value = validateProgress(JSON.parse(raw));
    if (!value) throw Error("Invalid legacy progress");
    return { value, upgrade: true };
  }
  const fields = raw.split(".");
  const [, id, nonce, data] = fields;
  const item = ring.find((k) => k.id === id);
  if (fields.length !== 4 || !item || from64(nonce).length !== 12)
    throw Error("Progress key or record unavailable");
  const clear = await crypto.subtle.decrypt(
    algorithm(from64(nonce), student, id),
    item.key,
    from64(data),
  );
  const value = validateProgress(JSON.parse(new TextDecoder().decode(clear)));
  if (!value) throw Error("Invalid saved progress");
  return { value, upgrade: id !== ring[0].id };
}

// Only replace the exact version read, so migration can't overwrite a concurrent save.
export async function studentProfile(u, ring, replace) {
  if (!u) return null;
  const { value, upgrade } = await openProgress(ring, u.id, u.progress);
  if (upgrade)
    await replace(await sealProgress(ring, u.id, value), u.id, u.progress);
  return { name: u.name, email: u.email, progress: value };
}
