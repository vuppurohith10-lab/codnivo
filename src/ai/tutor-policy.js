// Shared by the composer, Pages and the optional standalone tutor proxy.
// Reject likely credentials rather than transmitting a partially redacted key.
const credential =
  /-----BEGIN [A-Z ]*PRIVATE KEY-----|\b(?:sk-[a-z0-9_-]{12,}|gh[pousr]_[a-z0-9]{20,}|github_pat_[a-z0-9_]{20,}|AIza[0-9a-z_-]{20,}|xox[baprs]-[a-z0-9-]+|AKIA[A-Z0-9]{16}|eyJ[\w-]{10,}\.[\w-]{8,}\.[\w-]{8,})|(?:bearer|authorization:?\s*basic)\s+[a-z0-9+._/=-]{8,}|(?:password|passwd|secret|token|api[_-]?key|private[_-]?key|progress[_-]?key)["']?\s*[:=]\s*["']?[^\s"']{4,}|WiFi\.(?:begin|softAP)\s*\(\s*["'][^"']+["']\s*,\s*["']/i;
export const containsCredential = (text) =>
  typeof text === "string" && credential.test(text);

export function safeTutorPayload(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return false;
  const {
    question,
    attachment = "",
    history = [],
    track = "c",
    tab = "lesson",
  } = body;
  return (
    Object.keys(body).every((key) =>
      [
        "lesson",
        "track",
        "tab",
        "question",
        "attachment",
        "history",
        "propose",
      ].includes(key),
    ) &&
    (body.propose === undefined ||
      (body.propose === true &&
        tab === "sandbox" &&
        !attachment &&
        history?.length === 0)) &&
    Number.isInteger(body.lesson) &&
    body.lesson >= 0 &&
    [
      "c",
      "python",
      "java",
      "git",
      "arduino",
      "esp32",
      "pico",
      "stm32",
      "rpi",
      "os",
    ].includes(track) &&
    ["lesson", "notes", "quiz", "coding", "sandbox"].includes(tab) &&
    typeof question === "string" &&
    question.trim().length > 0 &&
    question.length <= 900 &&
    !containsCredential(question) &&
    typeof attachment === "string" &&
    attachment.length <= 3200 &&
    !containsCredential(attachment) &&
    Array.isArray(history) &&
    history.length <= 4 &&
    history.every(
      (m) =>
        m &&
        ["student", "assistant"].includes(m.from) &&
        typeof m.text === "string" &&
        m.text.length <= 650 &&
        !containsCredential(m.text) &&
        Object.keys(m).every((k) => k === "from" || k === "text"),
    )
  );
}
