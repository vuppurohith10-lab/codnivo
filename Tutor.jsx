import React, { useEffect, useRef, useState } from "react";
import { Sparkles, X, ArrowUp, BookOpen, Trash2 } from "lucide-react";
import { reference } from "./catalog.js";
const isMac =
  typeof navigator !== "undefined" &&
  /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);
function Inline({ text }) {
  return text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).map((part, i) => {
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2)
      return <code key={i}>{part.slice(1, -1)}</code>;
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4)
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}
function Bubble({ text }) {
  const parts = text.split("```");
  return parts.map((part, i) => {
    const isCodeBlock = i % 2 === 1 && i < parts.length - 1;
    if (isCodeBlock) return <pre key={i}>{part.replace(/^c?\n/i, "")}</pre>;
    return (
      <span key={i}>
        <Inline text={part} />
      </span>
    );
  });
}
export default function Tutor({ lesson, tab, track = "c", go }) {
  const [opened, set] = useState(false),
    [history, save] = useState([]),
    [draft, type] = useState(""),
    [waiting, wait] = useState(false);
  const chat = useRef(),
    field = useRef(),
    button = useRef(),
    request = useRef();
  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    if (opened) field.current.focus({ preventScroll: true });
    const keys = (e) => {
      if (e.key === "Escape" && opened) {
        set(false);
        button.current.focus({ preventScroll: true });
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        set((v) => !v);
      }
    };
    document.addEventListener("keydown", keys);
    return () => document.removeEventListener("keydown", keys);
  }, [opened]);
  useEffect(() => {
    const onExternalAsk = (e) => {
      const q = e.detail?.question;
      set(true);
      if (typeof q === "string" && q.trim()) {
        setTimeout(() => send(q.trim()), 40);
      }
    };
    window.addEventListener("codnivo:ask-nivo", onExternalAsk);
    return () => window.removeEventListener("codnivo:ask-nivo", onExternalAsk);
  });
  useEffect(() => {
    chat.current.scrollTop = chat.current.scrollHeight;
  }, [history, waiting, opened]);
  async function send(q) {
    if (waiting || !q.trim()) return;
    const question = q.trim(),
      next = [...history, { from: "student", text: question }];
    save(next);
    type("");
    wait(true);
    const controller = new AbortController();
    request.current = controller;
    const timer = setTimeout(() => controller.abort(), 23000);
    try {
      const result = await fetch("/api/tutor", {
        method: "POST",
        headers: { "content-type": "application/json", "x-codnivo": "1" },
        body: JSON.stringify({
          lesson: lesson.id,
          tab,
          track,
          question,
          history: history
            .slice(-4)
            .map(({ from, text }) => ({ from, text: text.slice(0, 650) })),
        }),
        signal: controller.signal,
      });
      const answer = await result.json();
      if (!result.ok || typeof answer.text !== "string") throw Error("offline");
      save([...next, { from: "assistant", text: answer.text }]);
    } catch {
      const { studyNotes } = await import("./tutor.js");
      save([...next, { from: "notes", ...studyNotes(lesson, question, track) }]);
    } finally {
      clearTimeout(timer);
      wait(false);
      field.current?.focus({ preventScroll: true });
    }
  }
  const prompts =
    track === "pico"
      ? [
          "Explain this Pi Pico code",
          "Difference between Uno, ESP32 & Pico",
          "Ask anything about C, Arduino, ESP32 or Pico",
        ]
      : track === "esp32"
        ? [
            "Explain this ESP32 code",
            "Difference between Uno & ESP32",
            "Ask anything about C, Arduino, ESP32 or Pico",
          ]
        : track === "arduino"
          ? [
              "Explain this Arduino code",
              "Explain wiring & pins in Uno R3",
              "Ask anything about C, Arduino, ESP32 or Pico",
            ]
          : tab === "coding"
            ? ["Give me a hint", "How can I test edge cases?"]
            : [
                "Explain this lesson simply",
                "How do pointers work in C?",
                "Define the key terms",
              ];
  return (
    <div className={"tutor " + (opened ? "expanded" : "")}>
      <button
        ref={button}
        className="askNivo"
        aria-expanded={opened}
        aria-controls="nivo"
        onClick={() => set(true)}
        inert={opened}
      >
        <Sparkles aria-hidden="true" />
        Ask Nivo AI<kbd>{isMac ? "⌘ K" : "Ctrl K"}</kbd>
      </button>
      <section
        className="chat"
        id="nivo"
        aria-label="Nivo AI tutor"
        inert={!opened}
      >
        <div className="chatHeader">
          <Sparkles aria-hidden="true" />
          <b>Nivo AI</b>
          <span className="grow" />
          <button
            disabled={waiting || !history.length}
            title="Clear conversation"
            aria-label="Clear conversation"
            onClick={() => save([])}
          >
            <Trash2 aria-hidden="true" />
          </button>
          <button
            title="Close tutor"
            aria-label="Close tutor"
            onClick={() => {
              set(false);
              button.current.focus({ preventScroll: true });
            }}
          >
            <X aria-hidden="true" />
          </button>
        </div>
        <div className="chatLesson">
          <BookOpen />
          {lesson.title}
        </div>
        <div className="chatBody" ref={chat} role="log" aria-live="polite">
          {!history.length && (
            <>
              <h3>Ask anything about the course</h3>
              <p>
                Not limited to this module — ask about any topic across C17,
                Arduino Uno R3, ESP32, or Raspberry Pi Pico.
              </p>
              {prompts.map((p) => (
                <button key={p} onClick={() => send(p)}>
                  {p}
                </button>
              ))}
            </>
          )}
          {history.map(({ from, text, id, title, track: noteTrack }, i) => (
            <div className={"bubble " + from} key={i}>
              {from === "notes" && <b>AI unavailable · Course notes</b>}
              <Bubble text={text} />
              {from === "notes" && (!noteTrack || noteTrack === track) && (
                <button
                  onClick={() => {
                    set(false);
                    go(id);
                  }}
                >
                  Open {title}
                </button>
              )}
            </div>
          ))}
          {waiting && <div role="status">Thinking…</div>}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(draft);
          }}
        >
          <textarea
            id="nivo-question"
            name="question"
            ref={field}
            aria-label="Ask Nivo"
            placeholder={
              track === "pico"
                ? "Ask anything about Pi Pico, ESP32, Arduino or C…"
                : track === "esp32"
                  ? "Ask anything about ESP32, Pico, Arduino or C…"
                  : track === "arduino"
                    ? "Ask anything about Arduino, ESP32, Pico or C…"
                    : "Ask anything about C, Arduino, ESP32 or Pico…"
            }
            maxLength={900}
            rows={2}
            value={draft}
            onChange={(e) => type(e.target.value)}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing
              ) {
                e.preventDefault();
                send(draft);
              }
            }}
          />
          <button
            disabled={waiting || !draft.trim()}
            aria-label="Send question"
          >
            <ArrowUp />
          </button>
        </form>
        <small>
          {history.some((h) => h.from === "notes")
            ? "Showing matching course notes when AI is unavailable. "
            : "Replies may use external AI. Omit private details. "}
          <a
            href={
              track === "arduino" || track === "esp32" || track === "pico"
                ? lesson.reference[1]
                : reference(lesson.id)[1]
            }
            target="_blank"
            rel="noopener noreferrer"
          >
            Check the lesson source
          </a>
        </small>
      </section>
    </div>
  );
}
