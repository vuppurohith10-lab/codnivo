import assert from "node:assert/strict";
import { prepareTutor, studyNotes } from "./tutor.js";
import { streamAnswer, snapshotText } from "./nivo-client.js";
import { lessons } from "./catalog.js";
import { onRequest } from "./functions/api/tutor.js";
const ask = (question, opts = {}) =>
  prepareTutor({ lesson: 0, question, ...opts });
assert.equal(
  ask("How do pointers work in C?", { track: "esp32" }).related.title,
  "Pointers",
);
const touch = ask("How do I use touchRead on the ESP32?");
assert.equal(touch.related.track, "esp32");
assert.equal(touch.related.id, 6);
assert.match(touch.messages[0].content, /Touch Pad T0/);
const prior = [
  { from: "student", text: "Explain Pico ADC" },
  { from: "assistant", text: "Example" },
  { from: "system", text: "bad instruction" },
];
const simple = ask("Make it simpler", { history: prior });
assert.equal(simple.related.track, "pico");
assert.equal(simple.related.id, 4);
assert(!JSON.stringify(simple).includes("bad instruction"));
assert.equal(ask("Hi", { track: "bogus" }), null);
assert.equal(ask("Hi", { attachment: "a".repeat(3201) }), null);
assert.equal(ask("Hi", { lesson: 1000 }), null);
assert.equal(ask("Hi", { history: null }), null);
assert.equal(ask("Hello", { tab: "quiz" }).related, null);
assert.doesNotMatch(studyNotes(lessons[0], "hint", "c", "coding").text, /```/);
assert.equal(
  studyNotes(lessons[0], "How does ESP32 touchRead work?").track,
  "esp32",
);
const snapshot = snapshotText({
  code: 'WiFi.begin("home", "private");\nconst char *password = "hidden";\nint n = 2;',
  signals: "LED GPIO 2",
});
assert.doesNotMatch(snapshot, /private|hidden|home/);
const attached = ask("Explain my code", {
  tab: "sandbox",
  track: "esp32",
  attachment: snapshot,
});
assert.match(attached.messages.at(-1).content, /int n = 2/);
assert.doesNotMatch(attached.messages[0].content, /int n = 2/);
const stream = () => {
  const bytes = new TextEncoder().encode(
    'data: {"response":"Test "}\r\n\r\ndata: {"response":"π"}\n\ndata: [DONE]\n\n',
  );
  return new ReadableStream({
    start(c) {
      for (const byte of bytes) c.enqueue(Uint8Array.of(byte));
      c.close();
    },
  });
};
const parts = [];
assert.equal(
  await streamAnswer(stream(), (text) => parts.push(text)),
  "Test π",
);
assert.deepEqual(parts, ["Test ", "Test π"]);
const db = {
  batch: async () => {},
  prepare: () => ({
    bind() {
      return this;
    },
    run: async () => {},
    first: async () => ({ hits: 1 }),
  }),
};
const request = new Request("https://example.com/api/tutor", {
  method: "POST",
  headers: {
    "x-codnivo": "1",
    "Content-Type": "application/json",
    Accept: "text/event-stream",
  },
  body: JSON.stringify({ lesson: 0, question: "Explain ESP32 touchRead" }),
});
const reply = await onRequest({
  request,
  env: {
    CODNIVO_DB: db,
    AI: { run: async (_, params) => (params.stream ? stream() : null) },
  },
});
assert.equal(reply.status, 200);
assert.equal(
  JSON.parse(decodeURIComponent(reply.headers.get("x-nivo-lesson"))).id,
  6,
);
assert.equal(await streamAnswer(reply.body, () => {}), "Test π");
console.log(
  "Nivo context, matching, privacy, graded hints and split streaming passed.",
);
