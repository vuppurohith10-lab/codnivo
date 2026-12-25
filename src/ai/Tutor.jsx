import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Sparkles,
  X,
  ArrowUp,
  BookOpen,
  Trash2,
  Check,
  Copy,
  Square,
  Paperclip,
  ArrowUpRight,
  RotateCcw,
  Lightbulb,
  Code2,
  ScanSearch,
  MessagesSquare,
} from "lucide-react";
import { reference } from "../courses/c/catalog.js";
import { useCurrentEditor } from "./NivoEditor.jsx";
import { streamAnswer } from "./nivo-client.js";
import { detectProjectRequest, buildSandboxProject } from "./project-builder.js";
import "./nivo.css";
const isMac =
  typeof navigator !== "undefined" &&
  /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);
const names = {
  c: "C17",
  arduino: "Arduino Uno R3",
  esp32: "ESP32",
  pico: "Raspberry Pi Pico",
  python: "Python 3",
  rpi: "Raspberry Pi 4",
};

function Inline({ text }) {
  return text.split(/(`[^`\n]+`|\*\*[^*\n]+\*\*)/g).map((part, i) => {
    if (i % 2 === 0) return part;
    return part[0] === "`" ? (
      <code key={i}>{part.slice(1, -1)}</code>
    ) : (
      <strong key={i}>{part.slice(2, -2)}</strong>
    );
  });
}
function Code({ text }) {
  const [label, setLabel] = useState("Copy");
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);
  const match = text.match(/^([\w+#.-]*)\s*\n/);
  const code = match ? text.slice(match[0].length).replace(/\n$/, "") : text;
  return (
    <div className="nivoCode">
      <div>
        <span>{match?.[1] || "Code"}</span>
        <button
          type="button"
          aria-label="Copy code block"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(code);
              setLabel("Copied");
            } catch {
              setLabel("Select and copy");
            }
            clearTimeout(timer.current);
            timer.current = setTimeout(() => setLabel("Copy"), 1800);
          }}
        >
          {label === "Copied" ? <Check /> : <Copy />}
          {label}
        </button>
      </div>
      <pre tabIndex={0}>{code}</pre>
    </div>
  );
}
const Bubble = React.memo(function Bubble({ text }) {
  return text
    .split("```")
    .map((part, i) =>
      i % 2 ? (
        <Code key={i} text={part} />
      ) : (
        <Inline key={i} text={part.replace(/^#{1,4} (.+)$/gm, "**$1**")} />
      ),
    );
});
function Resource({ item }) {
  if (!item || !Object.hasOwn(names, item.track) || !Number.isInteger(item.id))
    return null;
  const href =
    item.track === "c"
      ? "/?lesson=" + item.id
      : item.track === "python" || item.track === "rpi"
        ? `/?page=${item.track}&lesson=${item.id}`
        : "/?page=" + item.track + "&lab=" + item.id;
  return (
    <a
      href={href}
      className="nivoResource"
      target="_blank"
      rel="noopener noreferrer"
    >
      <BookOpen />
      <span>
        {names[item.track]} · {item.title}
      </span>
      <ArrowUpRight />
    </a>
  );
}
function ProjectWizard({ spec, onCreate, onCancel }) {
  const [values, setValues] = useState(() =>
    Object.fromEntries(spec.fields.map((f) => [f.key, f.value])),
  );
  const [err, setErr] = useState("");
  function update(key, val) {
    setValues((prev) => ({ ...prev, [key]: val }));
    setErr("");
  }
  function submit(e) {
    e?.preventDefault?.();
    try {
      const project = buildSandboxProject(spec, values);
      onCreate(project, values);
    } catch (error) {
      setErr(error?.message || "Could not create project with those values.");
    }
  }
  return (
    <div className="nivoWizard" role="region" aria-label="Configure AI project">
      <div className="nivoWizardHead">
        <Sparkles aria-hidden="true" />
        <strong>Configure {names[spec.track]} Project</strong>
      </div>
      {spec.parts?.length > 0 && (
        <div className="nivoWizardParts">
          {spec.parts.map((p) => (
            <span key={p}>{p.toUpperCase()}</span>
          ))}
        </div>
      )}
      <p className="nivoWizardHint">
        Enter your preferred component values below, then create and load the project directly into your sandbox.
      </p>
      <div className="nivoWizardFields">
        {spec.fields.map((f) => (
          <label key={f.key} className="nivoWizardField">
            <span>{f.label}</span>
            {f.type === "select" ? (
              <select
                value={values[f.key]}
                onChange={(e) => update(f.key, e.target.value)}
              >
                {f.options.map(([val, lbl]) => (
                  <option key={val} value={val}>{lbl}</option>
                ))}
              </select>
            ) : (
              <input
                type={f.type}
                min={f.min}
                max={f.max}
                value={values[f.key]}
                onChange={(e) =>
                  update(f.key, f.type === "number" ? Number(e.target.value) : e.target.value)
                }
              />
            )}
          </label>
        ))}
      </div>
      {err && <p className="nivoWizardErr" role="alert">{err}</p>}
      <div className="nivoWizardActions">
        <button type="button" className="nivoWizardCancel" onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className="nivoWizardCreate" onClick={submit}>
          <Sparkles aria-hidden="true" />
          Create &amp; Load Project
        </button>
      </div>
    </div>
  );
}

function promptsFor(track, tab) {
  if (tab === "coding" || tab === "quiz")
    return [
      [Lightbulb, "Give me a hint"],
      [ScanSearch, "How can I check my reasoning?"],
    ];
  if (tab === "notes")
    return [
      [Lightbulb, "Summarize these notes"],
      [ScanSearch, "Common mistakes to avoid"],
      [MessagesSquare, "Quiz me on this lesson"],
    ];
  if (tab === "sandbox")
    return [
      [
        Sparkles,
        track === "c"
          ? "Make a student grade tracker"
          : track === "python"
            ? "Make an interactive calculator"
            : "Make a project with TFT LCD and potentiometer",
      ],
      [
        Sparkles,
        track === "c"
          ? "Build a temperature converter"
          : track === "python"
            ? "Create a PyQt5 control panel"
            : "Build a weather station with BME280 and OLED",
      ],
      [
        ScanSearch,
        track === "c" || track === "python"
          ? "Help me debug my program"
          : "Help me check my wiring",
      ],
    ];
  return [
    [Lightbulb, "Explain this lesson simply"],
    [
      Code2,
      track === "c" || track === "python"
        ? "Walk me through the code"
        : "Explain wiring & 3.3V/5V safety",
    ],
    [MessagesSquare, "Quiz me on this lesson"],
  ];
}
export default function Tutor({ lesson, tab, track = "c", project }) {
  const [opened, open] = useState(false),
    [history, save] = useState([]),
    [draft, type] = useState(""),
    [waiting, wait] = useState(false),
    [partial, stream] = useState(""),
    [attachment, attach] = useState(null),
    [notice, notify] = useState("");
  const editor = useCurrentEditor(),
    chat = useRef(),
    field = useRef(),
    button = useRef(),
    request = useRef(),
    pinned = useRef(true);
  const sandbox = tab === "sandbox";
  const title =
    lesson?.title || project || (track === "c" ? "Compiler" : "3D sandbox");
  const canAttach = !!editor;
  const graded = tab === "coding" || tab === "quiz";
  function close() {
    open(false);
    requestAnimationFrame(() => button.current?.focus({ preventScroll: true }));
  }
  function stop() {
    const pending = request.current;
    if (!pending) return;
    request.current = null;
    pending.abort();
    wait(false);
    stream("");
    save((list) => list.slice(0, -1));
    type((value) => value || pending.question);
    if (tab === pending.tab) attach(pending.attachment);
  }
  function review(question) {
    if (request.current) return;
    const value = editor?.();
    if (value) {
      attach(value);
      notify("");
    } else notify("Open a sketch or program to attach code.");
    if (question) type(question);
  }
  useEffect(
    () => () => {
      const pending = request.current;
      request.current = null;
      pending?.abort();
    },
    [],
  );
  useEffect(() => {
    attach(null);
    notify("");
  }, [tab]);
  useEffect(() => {
    if (opened) field.current?.focus({ preventScroll: true });
    const keys = (e) => {
      if (e.key === "Escape" && opened) close();
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (opened) close();
        else open(true);
      }
    };
    document.addEventListener("keydown", keys);
    return () => document.removeEventListener("keydown", keys);
  }, [opened]);
  useEffect(() => {
    const ask = (e) => {
      const q = e.detail?.question;
      open(true);
      if (typeof q !== "string" || !q.trim() || request.current) return;
      if (e.detail.review) review(q);
      else if (attachment || draft) type(q.slice(0, 900));
      else send(q);
    };
    window.addEventListener("codnivo:ask-nivo", ask);
    return () => window.removeEventListener("codnivo:ask-nivo", ask);
  });
  useEffect(() => {
    if (!opened || !pinned.current) return;
    chat.current.scrollTop = chat.current.scrollHeight;
  }, [history, waiting, partial, opened]);
  async function send(value) {
    const question = value.trim();
    if (request.current || !question || question.length > 900) return;

    // Sandbox-only AI Project Builder: detect project prompts & ask user for component values
    if (sandbox && !attachment) {
      const spec = detectProjectRequest(question, track);
      if (spec) {
        type("");
        notify("");
        pinned.current = true;
        save((prev) => [
          ...prev.slice(-37),
          { from: "student", text: question },
          { from: "wizard", spec },
        ]);
        return;
      }
    }

    const snapshot = attachment?.trim() || "";
    const previous = history
      .filter((m) => m.from !== "notes" && !m.private)
      .slice(-4)
      .map(({ from, text }) => ({ from, text: text.slice(0, 650) }));
    const payload = {
      lesson: lesson?.id ?? 0,
      track,
      tab,
      question,
      history: previous,
      ...(snapshot ? { attachment: snapshot } : {}),
    };
    while (previous.length && new Blob([JSON.stringify(payload)]).size > 12288)
      previous.shift();
    const body = JSON.stringify(payload);
    if (new Blob([body]).size > 12288) {
      notify("Shorten the code preview before sending.");
      return;
    }
    const next = [
      ...history.slice(-39),
      { from: "student", text: question, private: !!snapshot },
    ];
    const controller = new AbortController();
    controller.question = question;
    controller.attachment = attachment;
    controller.tab = tab;
    request.current = controller;
    const active = () => request.current === controller;
    pinned.current = true;
    save(next);
    wait(true);
    type("");
    notify("");
    stream("");
    attach(null);
    let response,
      frame = 0,
      current = "",
      reason = "AI unavailable";
    const timer = setTimeout(() => controller.abort(), 30000);
    try {
      response = await fetch("/api/tutor", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-codnivo": "1",
          accept: "text/event-stream, application/json",
        },
        body,
        signal: controller.signal,
      });
      if (!response.ok) {
        if (response.status === 429) reason = "AI request limit reached";
        if (response.status === 413) reason = "Message too large";
        throw Error("Unavailable");
      }
      let text, related;
      if (response.headers.get("content-type")?.includes("text/event-stream")) {
        related = JSON.parse(
          decodeURIComponent(response.headers.get("x-nivo-lesson") || "null"),
        );
        text = await streamAnswer(response.body, (value) => {
          current = value;
          if (!frame && active())
            frame = requestAnimationFrame(() => {
              if (active()) stream(current);
              frame = 0;
            });
        });
      } else {
        const data = await response.json();
        if (data?.offline) {
          reason = "Nivo Instant Guide";
          throw Error("Offline");
        }
        ({ text, related } = data);
        if (typeof text !== "string" || !text.trim())
          throw Error("Empty response");
      }
      if (active())
        save([
          ...next,
          { from: "assistant", text, related, private: !!snapshot },
        ]);
    } catch {
      if (!active()) return;
      if (controller.signal.aborted) reason = "AI took too long";
      if (current.trim())
        save([
          ...next,
          {
            from: "assistant",
            text: current,
            reason: "Reply interrupted",
            retry: question,
            private: !!snapshot,
          },
        ]);
      else {
        let note;
        try {
          const { studyNotes } = await import("./tutor.js");
          note = studyNotes(lesson, question, track, tab);
        } catch {}
        if (active())
          save([
            ...next,
            {
              from: "notes",
              reason,
              retry: question,
              related: note,
              text: note?.text || "Reconnect and try your question again.",
              private: !!snapshot,
            },
          ]);
      }
    } finally {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      if (active()) {
        request.current = null;
        stream("");
        wait(false);
      }
    }
  }
  const quick = promptsFor(track, tab);
  const last = history.at(-1);
  return createPortal(
    <div className={"tutor " + (opened ? "expanded" : "")}>
      <button
        ref={button}
        className="askNivo"
        aria-expanded={opened}
        aria-controls="nivo"
        onClick={() => open(true)}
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
          <span className="nivoAvatar">
            <img src="/nivo.webp" alt="" />
          </span>
          <div className="nivoName">
            <b>Nivo AI</b>
            <span>
              {names[track]} ·{" "}
              {graded ? "Hints only" : sandbox ? "Workbench" : "Course tutor"}
            </span>
          </div>
          <span className="grow" />
          <button
            disabled={!history.length && !draft && !attachment}
            title="Clear conversation"
            aria-label="Clear conversation"
            onClick={() => {
              stop();
              save([]);
              type("");
              attach(null);
              notify("");
              field.current?.focus();
            }}
          >
            <Trash2 />
          </button>
          <button title="Close tutor" aria-label="Close tutor" onClick={close}>
            <X />
          </button>
        </div>
        <div className="chatLesson">
          <BookOpen />
          {title}
        </div>
        <div
          className="chatBody"
          role="log"
          ref={chat}
          aria-live="polite"
          aria-busy={waiting}
          onScroll={(e) => {
            const el = e.currentTarget;
            pinned.current =
              el.scrollHeight - el.scrollTop - el.clientHeight < 64;
          }}
        >
          {!history.length && attachment === null && (
            <div className="nivoIntro">
              <h3>
                {graded
                  ? "Let’s find the next step."
                  : sandbox
                    ? "What are you building?"
                    : "What would you like to understand?"}
              </h3>
              <p>
                {graded
                  ? "I can help you reason through the problem one hint at a time."
                  : sandbox
                    ? "Share a question or attach a snapshot to check your work."
                    : "Ask about C, Python, Arduino, ESP32, Pico, Pi 4, SPI, I²C or TFT LCD."}
              </p>
              {quick.map(([Icon, q], i) => (
                <button
                  key={q}
                  onClick={() => (sandbox && i === 2 ? review(q) : send(q))}
                >
                  <Icon />
                  {q}
                  <ArrowUpRight />
                </button>
              ))}
            </div>
          )}
          {history.map(
            (msg, i) => {
              if (msg.from === "wizard") {
                return (
                  <ProjectWizard
                    key={"wiz-" + i}
                    spec={msg.spec}
                    onCancel={() =>
                      save((prev) =>
                        prev.map((m, idx) =>
                          idx === i
                            ? { from: "notes", reason: "Project builder", text: "Canceled — ask anytime to build another project." }
                            : m,
                        ),
                      )
                    }
                    onCreate={(project) => {
                      window.dispatchEvent(
                        new CustomEvent("codnivo:apply-project", {
                          detail: { track, project },
                        }),
                      );
                      const summaryLines = [
                        `**Created & loaded: ${project.title}**`,
                        project.parts?.length
                          ? `Components wired (${project.parts.length}): ${project.parts.map((p) => `\`${p.label}\``).join(", ")}`
                          : "",
                        track === "rpi"
                          ? "Click **Download .json** in the Raspberry Pi panel to import straight into `/pi-lab/`, or copy the starter code."
                          : "Your code is loaded in the sandbox — click **Start** / **Run code** to test it live!",
                      ]
                        .filter(Boolean)
                        .join("\n\n");
                      save((prev) =>
                        prev.map((m, idx) =>
                          idx === i
                            ? { from: "assistant", text: summaryLines }
                            : m,
                        ),
                      );
                    }}
                  />
                );
              }
              const { from, text, related, reason, retry, private: attached } = msg;
              return (
              <div className={"bubble " + from} key={i}>
                {from === "student" && attached && (
                  <small>
                    <Paperclip /> Code snapshot
                  </small>
                )}
                {reason && (
                  <b>
                    {reason}
                    {from === "notes" && related ? " · Course notes" : ""}
                  </b>
                )}
                {from === "student" ? text : <Bubble text={text} />}
                {related && <Resource item={related} />}
                {retry && (
                  <button
                    className="nivoRetry"
                    disabled={waiting}
                    onClick={() => {
                      type(retry);
                      field.current?.focus();
                      if (attached)
                        notify("Attach a new snapshot to include code again.");
                    }}
                  >
                    <RotateCcw /> Edit and retry
                  </button>
                )}
              </div>
              );
            },
          )}
          {waiting &&
            (partial ? (
              <div className="bubble assistant">
                <Bubble text={partial} />
              </div>
            ) : (
              <div className="nivoThinking" role="status">
                <Sparkles /> Thinking…
              </div>
            ))}
          {last?.from === "assistant" &&
            last.private &&
            !waiting &&
            attachment === null && (
              <div className="nivoFollow">
                <small>The snapshot and this reply aren’t shared again.</small>
                {canAttach && (
                  <button onClick={() => review()}>
                    <Paperclip /> Review a new snapshot
                  </button>
                )}
              </div>
            )}
          {last?.from === "assistant" &&
            !waiting &&
            attachment === null &&
            !last.private &&
            !last.reason && (
              <div className="nivoFollow">
                {(graded
                  ? ["Give me another hint"]
                  : ["Make it simpler", "How do I test it?"]
                ).map((q) => (
                  <button key={q} onClick={() => send(q)}>
                    {q}
                  </button>
                ))}
              </div>
            )}
        </div>
        {attachment !== null && (
          <div
            className={
              history.length ? "nivoPreview" : "nivoPreview fullPreview"
            }
          >
            <div>
              <b>Review before sending</b>
              <button
                aria-label="Remove attachment"
                title="Remove attachment"
                onClick={() => attach(null)}
              >
                <X />
              </button>
            </div>
            <textarea
              aria-label="Code preview"
              spellCheck={false}
              maxLength={3200}
              value={attachment}
              onChange={(e) => attach(e.target.value)}
            />
            <small>
              Remove private details. Only this snapshot will be attached.
            </small>
          </div>
        )}
        {notice && (
          <div role="status" className="nivoNotice">
            {notice}
          </div>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(draft);
          }}
        >
          {canAttach && attachment === null && (
            <button
              type="button"
              className="nivoAttach"
              title="Attach code"
              aria-label="Attach code"
              disabled={waiting}
              onClick={() => review()}
            >
              <Paperclip />
            </button>
          )}
          <textarea
            ref={field}
            id="nivo-question"
            name="question"
            rows={2}
            maxLength={900}
            aria-label="Ask Nivo"
            placeholder={
              sandbox ? "Ask about your project…" : "Ask a question…"
            }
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
          {waiting ? (
            <button
              key="stop"
              type="button"
              aria-label="Stop response"
              onClick={(event) => {
                event.preventDefault();
                stop();
              }}
            >
              <Square fill="currentColor" />
            </button>
          ) : (
            <button
              key="send"
              type="submit"
              disabled={!draft.trim()}
              aria-label="Send question"
            >
              <ArrowUp />
            </button>
          )}
        </form>
        <div className="nivoFooterMeta">
          <small>
            Replies use live AI when configured, or built-in course guides.{" "}
            {lesson && (
              <a
                href={
                  track === "c" ? reference(lesson.id)[1] : lesson.reference[1]
                }
                target="_blank"
                rel="noopener noreferrer"
              >
                Lesson source
              </a>
            )}
          </small>
          {draft.length > 600 && (
            <small aria-live="polite">{draft.length}/900</small>
          )}
        </div>
      </section>
    </div>,
    document.body,
  );
}
