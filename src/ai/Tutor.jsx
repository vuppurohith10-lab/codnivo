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
import { containsCredential } from "./tutor-policy.js";
import { streamAnswer } from "./nivo-client.js";
import { useSandbox } from "./SandboxProjects.jsx";
import { detectProjectRequest, buildSandboxProject, buildWizardSpec, PART_NAMES, fieldError } from "./project-builder.js";
import { allowedPlan, wantsPlan } from "./project-proposals.js";
import { applyProposal, diverged, revisionFor } from "./project-revisions.js";
import { inspection, inspectRequest, repairHint } from "./project-results.js";
import { readTiming } from "./project-timing.js";
import { localRecipe, planBlink } from "./workspace-agent.js";
import "./nivo.css";
const isMac =
  typeof navigator !== "undefined" &&
  /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);
const names = {
  os: "Operating Systems",
  c: "C17",
  stm32: "STM32 Nucleo",
  git: "Git & GitHub",
  java: "Java 21",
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
      : ["python", "rpi", "java", "git", "os"].includes(item.track)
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
function CircuitResults({ checks, result }) {
  return (
    <section className="nivoChecks" aria-label="Circuit test results">
      <strong role="status">{result}</strong>
      {checks.length > 0 && (
        <table>
          <thead>
            <tr><th scope="col">Test input</th><th scope="col">Observed</th></tr>
          </thead>
          <tbody>
            {checks.map(({ input, expected, observed, passed }, index) => (
              <tr key={index}>
                <th scope="row">{input}</th>
                <td>
                  {passed ? <Check aria-label="Passed" /> : <X aria-label="Failed" />}
                  {observed}
                  {!passed && <small>Expected {expected}</small>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <small>Simulated in a separate copy. Your circuit controls stay unchanged.</small>
    </section>
  );
}

function ProjectWizard({ spec: initial, onCancel, pendingForm }) {
  const { create } = useSandbox();
  const [spec, setSpec] = useState(initial);
  const defaults = (next) => Object.fromEntries(next.fields.map(f => [f.key, f.value]));
  const [values, setValues] = useState(() => defaults(initial));
  const [touched, setTouched] = useState({ interval: true });
  const [err, setErr] = useState("");
  const root = useRef(null);
  const hardware = spec.kind === "hardware";
  const invalid = spec.fields.find(f => fieldError(f, values[f.key]));
  React.useImperativeHandle(pendingForm, () => (question) => {
    if (invalid && !(invalid.key === "interval" && readTiming(question)))
      throw Error("Check " + invalid.label + " before changing this plan.");
    return {
      ...spec, title: values.title,
      fields: spec.fields.map(f=>({...f,value:f.type === "number" ? Number(values[f.key]) : values[f.key]})),
    };
  });
  useEffect(() => {
    root.current?.querySelector("select, input")?.focus({ preventScroll: true });
    root.current?.scrollIntoView({ block: "start" });
  }, []);
  function switchBoard(track) {
    const next = buildWizardSpec(track, spec.title, spec.parts, spec.prompt);
    const updated = defaults(next);
    for (const f of spec.fields) {
      if (f.key === "potPin" || !(f.key in updated)) continue;
      const other = next.fields.find(x => x.key === f.key);
      updated[f.key] = f.max !== other.max && f.min === 0 && !fieldError(f, values[f.key])
        ? Math.round(values[f.key] * other.max / f.max) : values[f.key];
    }
    setSpec(next);
    setValues(updated);
    setErr("");
    setTouched({ interval: true });
  }
  function submit(run = false) {
    if (invalid) {
      setTouched(Object.fromEntries(spec.fields.map(f => [f.key, true])));
      const control = root.current.querySelector('[name="' + invalid.key + '"]');
      control?.focus();
      control?.scrollIntoView({ block: "center" });
      return;
    }
    try {
      create(spec.track, buildSandboxProject(spec, values), run);
    } catch (error) {
      setErr(error.message || "Could not create this project.");
    }
  }
  return (
    <div ref={root} className="nivoWizard" role="region" aria-label="Configure AI project">
      <div className="nivoWizardHead">
        <Sparkles aria-hidden="true" />
        <strong>{initial.revision ? "Review a new version" : hardware ? "Configure circuit" : names[spec.track] + " project"}</strong>
      </div>
      {initial.suggested && <strong>AI suggestion · Review the selected template</strong>}
      {initial.changes?.length > 0 && <ul className="nivoChanges" aria-label="Proposed changes">
        {initial.changes.map(change => <li key={change}>{change}</li>)}
      </ul>}
      <p className="nivoWizardHint">{initial.revision
        ? "I’ll regenerate the starter in a separate project. Your current draft stays saved."
        : "Check the values below. Your new project will be saved separately on this device."}</p>
      {initial.changed && <strong role="status">I found manual changes. The new version uses the starter settings and leaves those edits in the original.</strong>}
      {hardware && <>
        <label className="nivoWizardField">
          <span>Simulator</span>
          <select value={spec.track} onChange={e => switchBoard(e.target.value)}>
            {["arduino","esp32","pico","stm32","rpi"].map(id => <option key={id} value={id}>{names[id]}</option>)}
          </select>
        </label>
        <div className="nivoWizardParts">
          {spec.parts.map(p => <span key={p}>{p === "pot" && spec.track === "rpi" ? "Potentiometer · MCP3008" : PART_NAMES[p]}</span>)}
        </div>
      </>}
      <div className="nivoWizardFields">
        {spec.fields.map(f => {
          const message = touched[f.key] && fieldError(f, values[f.key]);
          const props = {
            name: f.key, value: values[f.key], "aria-invalid": !!message,
            onChange: e => {
              setValues({ ...values, [f.key]: e.target.value });
              setErr("");
            },
            onBlur: () => setTouched(prev => ({ ...prev, [f.key]: true })),
          };
          return <label key={f.key} className="nivoWizardField">
            <span>{f.label}</span>
            {f.type === "select" ? <select {...props}>
              {f.options.map(([val, text]) => <option key={val} value={val}>{text}</option>)}
            </select> : f.type === "textarea" ? <textarea {...props} rows={3} maxLength={500} /> :
              <input {...props} type={f.type} min={f.min} max={f.max} maxLength={f.maxLength || 60} />}
            {message && <small role="alert" className="nivoWizardErr">{message}</small>}
          </label>;
        })}
      </div>
      {err && <p className="nivoWizardErr" role="alert">{err}</p>}
      <div className="nivoWizardActions">
        <button type="button" className="nivoWizardCancel" onClick={onCancel}>Cancel</button>
        <button type="button" className="nivoWizardCancel" aria-label="Create &amp; Load Project" onClick={() => submit()}>
          Create &amp; load
        </button>
        <button type="button" className="nivoWizardCreate" onClick={() => submit(true)}>Create &amp; run</button>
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
  if (tab === "sandbox" && track === "git")
    return [[Sparkles, "Build a Git branch and merge project"], [ScanSearch, "Explain git status and git diff"]];
  if (tab === "sandbox" && track === "java")
    return [[Sparkles, "Make a temperature converter"], [Sparkles, "Create an addition calculator"]];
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
            : "Make a red LED blink every 500 ms",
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
      ["c", "python", "os", "git", "java"].includes(track)
        ? "Walk me through the code"
        : "Explain wiring & 3.3V/5V safety",
    ],
    [MessagesSquare, "Quiz me on this lesson"],
    [Lightbulb, "Give me an industry challenge for this module"],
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
    conversations = useRef(new Map()),
    activeTab = useRef(tab),
    pendingForm = useRef(),
    request = useRef(),
    pinned = useRef(true);
  const workspace = useSandbox();
  const sandbox = tab === "sandbox" && !!workspace.create;
  const title =
    lesson?.title || workspace.project?.title || project || (track === "c" ? "Compiler" : "3D sandbox");
  const canAttach = !!editor;
  const graded = tab === "coding" || tab === "quiz";
  function close() {
    open(false);
    const launcher = sandbox ? workspace.launcher : button;
    requestAnimationFrame(() => launcher.current?.focus({ preventScroll: true }));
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
  // Each lesson mounts a fresh tutor. Keep its tabs independent so switching
  // to graded work never carries over a lesson solution or an attachment.
  React.useLayoutEffect(() => {
    if (activeTab.current === tab) return;
    const pending = request.current;
    conversations.current.set(activeTab.current, {
      history: pending ? history.slice(0,-1) : history,
      draft: draft || pending?.question || "",
    });
    request.current = null;
    pending?.abort();
    activeTab.current = tab;
    const saved = conversations.current.get(tab);
    conversations.current.delete(tab);
    wait(false);
    stream("");
    attach(null);
    notify("");
    save(saved?.history || []);
    type(saved?.draft || "");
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
  }, [history, waiting, partial, opened, workspace.checks]);
  function showPlan(question, spec) {
    type("");
    notify("");
    pinned.current = false;
    save((prev) => [
      ...prev.filter(m => m.from !== "wizard").slice(-37),
      { from: "student", text: question, local: true },
      { from: "wizard", spec },
    ]);
  }
  async function send(value, direct = false) {
    const question = value.trim();
    if (request.current || !question || question.length > 900) return;

    if (containsCredential(question) || containsCredential(attachment)) {
      notify("This looks like a credential. Remove it before sending. Nothing was sent.");
      return;
    }
    // Sandbox-only AI Project Builder: detect project prompts & ask user for component values
    if (sandbox && attachment === null) {
      if (direct) {
        try {
          if (/^(?:please )?(?:test|retest|verify) (?:my |this |the )?(?:project|circuit|wiring|it)[.!]?$/i.test(question)) {
            const snapshot = editor?.inspect();
            if (pendingForm.current) {
              notify("Create the project first, or cancel the plan to test the open circuit.");
              return;
            }
            if (workspace.spec?.kind === "hardware" && track !== "rpi" && !workspace.blink) {
              if (diverged(workspace.project, snapshot)) {
                notify("This draft has manual edits. Use “Inspect my project” to review it, or “Restore starter” to test a separate copy.");
                return;
              }
              type("");
              notify("");
              pinned.current = true;
              save(prev => [...prev.slice(-37), {from:"student", text:question, local:true, test:true}]);
              workspace.testCircuit();
              return;
            }
          }
          if (inspectRequest(question)) {
            const text = inspection(workspace.project,editor?.inspect(),workspace.result);
            pinned.current = true;
            type("");
            notify("");
            save(prev=>[...prev.filter(m=>m.from !== "wizard").slice(-37),
              {from:"student",text:question,local:true},
              {from:"notes",reason:"Local inspection",text,local:true}]);
            return;
          }
          // A follow-up may arrive while the learner is still editing the form.
          // Keep their values and any cloud review requirement in the new plan.
          if (pendingForm.current && /^(?:please )?(?:add|remove|replace|set|change|switch|move|make it|try|use|run with|test with)\b/i.test(question)) {
            const current = pendingForm.current(question);
            const next = revisionFor(question,current,current.changed);
            if (next) return showPlan(question,{
              ...next, suggested:current.suggested, revision:current.revision,
              changes:[...new Set([...(current.changes || []),...next.changes])],
            });
          }
          const changed = workspace.spec && diverged(workspace.project,editor?.inspect());
          const plan = planBlink(question, track, workspace.blink);
          if (plan && !(changed && workspace.blink)) {
            workspace.create(plan.target, plan.seed, true, plan.blink);
            return;
          }
          const revision = revisionFor(question, workspace.spec, changed, workspace.result);
          if (revision) return showPlan(question,revision);
          if (plan) {
            const next = buildWizardSpec(plan.target,plan.seed.title,["led"]);
            for (const f of next.fields) f.value = plan.seed.blueprint.values[f.key];
            return showPlan(question,{...next,changed,revision:true});
          }
        } catch (error) {
          notify(error.message);
          return;
        }
      }
      const local = localRecipe(question,track);
      if (direct && local?.run) {
        try {
          workspace.create(local.spec.track,buildSandboxProject(local.spec),true);
        } catch (error) {
          notify(error.message);
        }
        return;
      }
      const spec = local?.spec || detectProjectRequest(question, track);
      if (spec) return showPlan(question,spec);
    }

    const snapshot = attachment?.trim() || "";
    const previous = history
      .filter((m) => !m.local && m.from !== "notes" && typeof m.text === "string" && !m.private && !containsCredential(m.text))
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
    if (sandbox && direct && attachment === null && wantsPlan(question)) {
      payload.propose = true;
      payload.history = [];
    }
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
        if (payload.propose && active() && data?.proposal) {
          if (!allowedPlan(data.proposal, track, question)) throw Error("Incompatible plan");
          const spec = applyProposal(data.proposal,workspace.spec,
            diverged(workspace.project,editor?.inspect()));
          if (!spec) throw Error("Unsupported plan");
          const timing = readTiming(question);
          const interval = spec.fields.find(f => f.key === "interval");
          if (timing && interval) interval.value = timing.ms;
          pinned.current = false;
          save([...next.filter(m=>m.from !== "wizard"),{from:"wizard",spec}]);
          return;
        }
        ({ text, related } = data);
        if (typeof text !== "string" || !text.trim() || text.length > 16000)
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
      if (payload.propose) {
        const example = track === "git" ? "Build a branch and merge project"
          : ["c", "java", "python"].includes(track) ? "Build a calculator" : "Build a TFT with a potentiometer";
        save([...next,{from:"notes", reason, text:"I couldn’t prepare a valid project plan. Your work is unchanged. Try a local starter such as “" + example + "”."}]);
      } else if (current.trim())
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
  const variation = repairHint(workspace.result) ? "Fix it" : workspace.blink ? "Add a button and make it green"
    : workspace.spec?.kind === "calculator" ? "Try 36 / 4"
    : workspace.spec?.parts.includes("ultrasonic") ? "Set the threshold to 40 cm"
    : workspace.spec?.parts.includes("pir") && workspace.spec?.parts.includes("buzzer") && track !== "rpi" ? "Set the buzzer to 1200 Hz"
    : workspace.spec?.parts.includes("button") ? "Replace the button with a potentiometer"
    : workspace.spec?.parts.includes("pot") ? "Set the threshold to 70%"
    : workspace.spec?.kind === "hardware" && !workspace.spec.parts.includes("led") ? "Add a red LED"
    : null;
  const last = history.at(-1);
  return createPortal(
    <div className={"tutor " + (opened ? "expanded" : "")}>
      {!sandbox && (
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
      )}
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
              conversations.current.clear();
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
                    ? workspace.spec ? "Continue this project" : "What are you building?"
                    : "What would you like to understand?"}
              </h3>
              <p>
                {graded
                  ? "I can help you reason through the problem one hint at a time."
                  : sandbox
                    ? workspace.spec
                      ? "I can check this project or build a variation. Each version is saved separately on this device."
                      : "Ask me to inspect this workspace or build and run a project. Each build opens a separate copy."
                    : "Start with the basics, trace this example or ask for a real-world test."}
              </p>
              {opened && sandbox && workspace.result && !workspace.checks && <div className="nivoRunSummary" role="status">
                {workspace.result}
                {repairHint(workspace.result) && <div>{repairHint(workspace.result)}</div>}
              </div>}
              {sandbox && <button onClick={() => send("Inspect my project",true)}><ScanSearch />Inspect my project<ArrowUpRight /></button>}
              {sandbox && workspace.checks && <button onClick={() => send("Test my circuit",true)}><RotateCcw />Test my circuit<ArrowUpRight /></button>}
              {sandbox && !workspace.spec && ["arduino","esp32","pico","stm32"].includes(track) && (
                <button onClick={() => send("Build and test a parking alarm",true)}><ScanSearch />Build and test a parking alarm<ArrowUpRight /></button>
              )}
              {sandbox && variation && <button onClick={() => send(variation,true)}><Sparkles />{variation}<ArrowUpRight /></button>}
              {sandbox && workspace.spec && <button onClick={() => send("Edit settings",true)}><Code2 />Edit settings<ArrowUpRight /></button>}
              {sandbox && workspace.blink && <button onClick={() => send("Make it faster", true)}><Sparkles />Make it faster<ArrowUpRight /></button>}
              {(sandbox && workspace.spec ? [] : quick).map(([Icon, q], i) => (
                <button
                  key={q}
                  onClick={() => (sandbox && i === 2 ? review(q) : send(q, true))}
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
                    key={"wiz-" + i + msg.spec.track + msg.spec.title + msg.spec.prompt}
                    spec={msg.spec}
                    pendingForm={pendingForm}
                    onCancel={() => {
                      pinned.current = true;
                      save((prev) =>
                        prev.map((m, idx) =>
                          idx === i
                            ? { from: "notes", reason: "Project builder", text: "Canceled — ask anytime to build another project." }
                            : m,
                        ),
                      );
                      requestAnimationFrame(() => field.current?.focus());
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
          {last?.test && !workspace.checks && (
            <div className="nivoRunSummary" role="status">
              {workspace.result || "Checks stopped. Ask me to test the project again."}
            </div>
          )}
          {opened && sandbox && workspace.checks && (!history.length || last?.local) && (
            <CircuitResults result={workspace.result} checks={workspace.checks} />
          )}
          {last?.local && workspace.spec && !waiting && !attachment && (
            <div className="nivoFollow">
              {["Edit settings", "Restore starter", variation].filter(Boolean).map(q=>(
                <button key={q} onClick={() => send(q,true)}>{q}</button>
              ))}
            </div>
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
        <form className={last?.from === "wizard" ? "nivoEditForm" : undefined}
          onSubmit={(e) => {
            e.preventDefault();
            send(draft, true);
          }}
        >
          {last?.from !== "wizard" && canAttach && attachment === null && (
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
              last?.from === "wizard" ? "Change this plan…" : sandbox ? "Ask about your project…" : "Ask a question…"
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
                send(draft, true);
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
            {last?.from === "wizard" ? "Review the settings before creating your copy." : "Replies use live AI when configured, or built-in course guides."}{" "}
            {lesson && (
              <a
                href={
                  track === "c" ? reference(lesson.id)[1] : lesson.reference?.[1] || "/syllabus/" + track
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
