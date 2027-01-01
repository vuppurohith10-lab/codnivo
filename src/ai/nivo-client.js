import { containsCredential } from "./tutor-policy.js";
// Capture only when the learner asks. The preview is editable before sending.
const SENSITIVE_LINE =
  /\bWiFi\.(begin|softAP)\s*\(|password|passwd|passphrase|secret|ssid|token|api[_-]?key|auth[_-]?key|private[_-]?key|bearer\s+[a-z0-9._-]+|sk-[a-z0-9_-]{12,}|ghp_[a-z0-9]{20,}|AIza[0-9a-z_-]{20,}|xox[baprs]-[a-z0-9-]+|resend[_-]?api|otp[_-]?secret|progress[_-]?key/i;

export function snapshotText(input) {
  const { code = "", diagnostic = "", signals = "" } =
    typeof input === "string"
      ? { code: input }
      : input && typeof input === "object"
        ? input
        : {};
  const raw = [
    signals && "Virtual wiring and readings\n" + signals,
    diagnostic && "Diagnostic\n" + diagnostic.slice(0, 480),
    code && "Editor\n" + code,
  ]
    .filter(Boolean)
    .join("\n\n");
  const clean = raw.replace(/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/g, "// Private key omitted")
    .split("\n")
    .map((line) => (SENSITIVE_LINE.test(line) || containsCredential(line) ? "// Sensitive line omitted" : line))
    .join("\n");
  return clean.length > 3200
    ? clean.slice(0, 3160) + "\n// Preview shortened"
    : clean;
}

// Network chunks can split a UTF-8 character, a line or an event.
export async function streamAnswer(body, update) {
  const reader = body.pipeThrough(new TextDecoderStream()).getReader();
  let pending = "",
    text = "";
  function line(value) {
    if (!value.startsWith("data:")) return false;
    const data = value.slice(5).trim();
    if (data === "[DONE]") return true;
    if (!data) return false;
    const event = JSON.parse(data);
    if (event.error || event.errors?.length) throw Error("Stream interrupted");
    const part = event.response ?? event.choices?.[0]?.delta?.content;
    if (typeof part === "string" && part) {
      if (text.length + part.length > 16000) throw Error("Reply exceeds limit");
      text += part;
      update(text);
    }
    return false;
  }
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) {
        line(pending);
        break;
      }
      const rows = (pending + value).split("\n");
      pending = rows.pop();
      if (pending.length > 65536) throw Error("Event too large");
      if (rows.some(line)) break;
    }
    if (!text.trim()) throw Error("Empty reply");
    return text;
  } finally {
    reader.cancel().catch(() => {});
  }
}
