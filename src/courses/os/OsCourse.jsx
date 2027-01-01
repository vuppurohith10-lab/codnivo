import React, { useEffect, useState, useRef } from "react";
import {
  ChevronRight,
  Check,
  ArrowRight,
  ArrowLeft,
  RotateCcw,
  Play,
  Pause,
  StepForward,
  Terminal,
  ExternalLink,
  Cpu,
  CircuitBoard,
  AppWindow,
  Settings2,
  Folder,
  ShieldCheck,
  Layers,
  FileText,
} from "lucide-react";
import StudyNotes from "../../components/StudyNotes.jsx";
import { osModuleNotes } from "../../data/technical-notes.js";
import Tutor from "../../ai/Tutor.jsx";
import IndustryTrack from "../../components/IndustryTrack.jsx";
import ModuleCheck from "../../components/ModuleCheck.jsx";
import {
  osLessons,
  osModules,
  osSequence,
  sources,
  videoUrl,
  timecode,
} from "./os-course.js";
import { models } from "./models.js";
import { fieldNotes } from "./field-notes.js";
import "./os.css";

const piScripts = {
  0: "Blink a wired LED",
  2: "Traffic light",
  8: "Log changes",
  9: "Processes",
  10: "Process supervisor",
  12: "Blink a wired LED",
  14: "Log changes",
  72: "GPIO snapshot",
  78: "Deadline monitor",
  79: "Deadline monitor",
  81: "Log changes",
  82: "Process supervisor",
};

const icons = new Map([
  [models.boot, [CircuitBoard, Cpu, Settings2, Terminal]],
  [models.call, [AppWindow, Layers, ShieldCheck, FileText]],
  [models.links, [FileText, Folder, FileText]],
]);
function Model({ model, seconds }) {
  const [option, select] = useState(() => model.defaults?.[seconds] ?? 0),
    [step, setStep] = useState(0),
    [playing, play] = useState(false);
  const [together, setTogether] = useState(
    seconds === 15043 || seconds === 11200,
  );
  const frames = model.frames(option, together),
    last = frames.length - 1,
    frame = frames[step];
  const count = model.size ?? frame.cells.length;
  useEffect(() => {
    if (!playing) return;
    if (step === last) {
      play(false);
      return;
    }
    const timer = setTimeout(() => setStep((v) => v + 1), 1600);
    return () => clearTimeout(timer);
  }, [step, last, playing]);
  function seek(n) {
    play(false);
    setStep(n);
  }
  return (
    <section className="osModel" aria-label={model.name}>
      <div className="osLine">
        <strong>{model.name}</strong>
        {model.options ? (
          <select
            aria-label="Model setting"
            value={option}
            onChange={(e) => {
              select(Number(e.target.value));
              seek(0);
            }}
          >
            {model.options.map((v, i) => (
              <option key={v} value={i}>
                {v}
              </option>
            ))}
          </select>
        ) : (
          <span>
            Step {step + 1} / {frames.length}
          </span>
        )}
      </div>
      {model === models.timing && (
        <div className="osArrivals">
          <label>
            Arrival times
            <select
              value={together ? "same" : "spread"}
              onChange={(e) => {
                setTogether(e.target.value === "same");
                seek(0);
              }}
            >
              <option value="same">All at tick 0</option>
              <option value="spread">A at 0 · B at 1 · C at 2</option>
            </select>
          </label>
          {option === 5 && <small>Priority order is C, B, A.</small>}
          {option === 6 && (
            <small>
              B and C alternate in the high queue. A runs when both are absent.
            </small>
          )}
          {option === 7 && (
            <small>
              New arrivals join before the outgoing job returns to the queue.
            </small>
          )}
        </div>
      )}
      {model.hint && <small>{model.hint}</small>}
      <div className={"osCells" + (count === 10 ? " osTicks" : "")}>
        {Array.from({ length: count }, (_, i) => (
          <div
            key={i}
            data-focus={frame.focus === i}
            data-job={count === 10 ? frame.cells[i] : undefined}
          >
            {icons.has(model) &&
              React.createElement(icons.get(model)[i], { "aria-hidden": true })}
            {count === 10 && <small>{i}</small>}
            {frame.cells[i] ?? "·"}
          </div>
        ))}
      </div>
      <p aria-live="polite">{frame.info}</p>
      {frame.metrics && (
        <div className="osMetrics">
          {frame.metrics.map((m) => (
            <small key={m}>{m}</small>
          ))}
        </div>
      )}
      <div className="osControls">
        <button
          onClick={() => {
            if (step === last) setStep(0);
            play(!playing);
          }}
        >
          {playing ? <Pause /> : <Play />}
          {playing ? "Pause" : step === last ? "Replay" : "Play"}
        </button>
        <button disabled={step === last} onClick={() => seek(step + 1)}>
          <StepForward />
          Step
        </button>
        <input
          type="range"
          min={0}
          max={last}
          value={step}
          aria-label="Simulation step"
          onChange={(e) => seek(Number(e.target.value))}
        />
        <button aria-label="Reset simulation" onClick={() => seek(0)}>
          <RotateCcw />
        </button>
      </div>
    </section>
  );
}

function Machine({ lesson }) {
  const frame = useRef(null);
  const [url, launch] = useState("");
  const select = () =>
    frame.current?.contentWindow?.postMessage(
      { type: "codnivo:os-lesson", id: lesson.id },
      location.origin,
    );
  useEffect(select, [lesson.id]);
  return (
    <section className="osMachine">
      <div className="osLine">
        <strong>
          <Terminal />
          Linux workspace
        </strong>
        {url ? (
          <button
            onClick={() => {
              if (
                window.confirm(
                  "Close Linux and discard guest files and script edits?",
                )
              )
                launch("");
            }}
          >
            Close Linux
          </button>
        ) : (
          <button
            className="osPrimary"
            onClick={() => launch("/pi-lab/shell.html?lesson=" + lesson.id)}
          >
            <Play />
            Start Linux
          </button>
        )}
      </div>
      {url ? (
        <>
          <p>
            Files and script edits last while this workspace stays open.
            Switching lessons keeps Linux running.
          </p>
          {lesson.scriptDemo && (
            <p>
              {lesson.exercise} The script illustrates the concept in user
              space.
            </p>
          )}
          <iframe
            title="Linux and Bash console"
            ref={frame}
            src={url}
            onLoad={select}
          />
        </>
      ) : (
        <>
          <p>
            Medium · 256 MiB · Alpine Linux x86 with Bash. Temporary storage, no
            network. Choose Light (128 MiB) for smaller devices.
          </p>
          <button
            className="osLite"
            onClick={() =>
              launch("/pi-lab/shell.html?ram=128&lesson=" + lesson.id)
            }
          >
            Start Light instead
          </button>
          {!lesson.model && (
            <details
              className="osScript"
              key={lesson.id}
              open={lesson.seconds === undefined}
            >
              <summary>Preview Bash script</summary>
              <pre>
                <code>{lesson.code}</code>
              </pre>
            </details>
          )}
        </>
      )}
    </section>
  );
}

export default function OsCourse({ id, tab = "lesson", onOpen, progress, onProgress }) {
  const rail = useRef(null);
  useEffect(() => {
    const list = rail.current;
    const item = list.querySelector('[aria-current="step"]');
    if (
      item &&
      item.offsetHeight &&
      (item.offsetTop < list.scrollTop ||
        item.offsetTop + item.offsetHeight > list.scrollTop + list.clientHeight)
    ) {
      list.scrollTop = item.offsetTop - list.clientHeight / 2;
    }
  }, [id]);
  const index = osModules.findIndex((m) => m.ids.includes(id)),
    group = osModules[index],
    lesson = osLessons[id];
  const [question, correct, b, c, why] = lesson.q,
    answer = progress.answers?.[id];
  const options = [correct, b, c].map(
    (_, i) => [correct, b, c][(id * 2 + i + 1) % 3],
  );
  const number = (n) => String(n + 1).padStart(2, "0");
  const position = lesson.position;
  const stage =
    group.start !== undefined
      ? "Chapter " + (index + 1)
      : "Practical · " + group.name;
  useEffect(() => {
    const next = { ...progress, current: id };
    if (progress.current !== id) onProgress(next);
    try {
      localStorage.setItem("codnivo_os_progress", JSON.stringify(next));
    } catch {}
  }, [id, progress, onProgress]);
  function respond(value) {
    onProgress({
      ...progress,
      answers: { ...progress.answers, [id]: value },
      done:
        value === correct
          ? [...new Set([...progress.done, id])]
          : progress.done,
    });
  }
  return (
    <main className="osCourse">
      <div className="osRail" ref={rail}>
        <div className="osIdentity">
          <img src="/course-os.svg" alt="" />
          <div>
            <b>Operating Systems</b>
            <small>
              {progress.done.length} / {osLessons.length} checks passed
            </small>
          </div>
        </div>
        <progress
          aria-label="Course progress"
          value={progress.done.length}
          max={osLessons.length}
        />
        <select
          aria-label="Choose OS lesson"
          value={id}
          onChange={(e) => onOpen(Number(e.target.value), tab)}
        >
          {osModules.map((m) => (
            <optgroup key={m.name} label={m.name}>
              {m.items.map((l) => (
                <option value={l.id} key={l.id}>
                  {number(l.position)} · {l.title}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <div className="osList">
          {osModules.map((m) => (
            <details key={m.name} open={m === group}>
              <summary>
                <span>{m.name}</span>
                <small>
                  {m.ids.filter((n) => progress.done.includes(n)).length}/
                  {m.ids.length}
                </small>
              </summary>
              {m.items.map((l) => (
                <button
                  key={l.id}
                  onClick={() => onOpen(l.id, tab)}
                  aria-current={l.id === id ? "step" : undefined}
                >
                  <span>
                    {progress.done.includes(l.id) ? (
                      <Check aria-label="Passed" />
                    ) : (
                      number(l.position)
                    )}
                  </span>
                  {l.title}
                </button>
              ))}
            </details>
          ))}
        </div>
        <a target="_blank" rel="noreferrer" href="/syllabus/os">
          Full syllabus <ExternalLink />
        </a>
      </div>
      <div className="osLesson">
        <div className="osLine">
          <div className="osCrumb">
            {stage} <ChevronRight /> Lesson {number(position)} /{" "}
            {osLessons.length}
          </div>
          {lesson.seconds !== undefined && (
            <a
              className="osWatch"
              target="_blank"
              rel="noreferrer"
              href={videoUrl(lesson.seconds)}
            >
              <Play /> Video · {timecode(lesson.seconds)} <ExternalLink />
            </a>
          )}
        </div>
        <div className="osStudyTabs" role="group" aria-label="Module sections">
          <button type="button" aria-pressed={tab === "lesson"} onClick={() => onOpen(id, "lesson")}>
            <Layers aria-hidden="true" /> Lesson
          </button>
          <button type="button" aria-pressed={tab === "notes"} onClick={() => onOpen(id, "notes")}>
            <FileText aria-hidden="true" /> Notes
          </button>
        </div>
        <Tutor key={lesson.id} track="os" lesson={lesson} tab={tab} />
        {tab === "notes" && (
          <StudyNotes
            track="os"
            moduleIndex={index}
            modules={osModules}
            lesson={lesson}
            go={onOpen}
            note={osModuleNotes[index]}
          />
        )}
        {/* Keep a running Linux guest mounted while consulting the notes. */}
        <div hidden={tab === "notes"}>
        <h1>{lesson.title}</h1>
        <p>{lesson.plain}</p>
        <div className="osWorked">
          <b>Worked example</b>
          <p>{lesson.example}</p>
        </div>
        {fieldNotes[id] && (
          <details className="osField" key={"field-" + id}>
            <summary>In practice · {fieldNotes[id][0]}</summary>
            <p>{fieldNotes[id][1]}</p>
          </details>
        )}
        {lesson.model && (
          <Model
            key={id}
            seconds={lesson.seconds}
            model={models[lesson.model]}
          />
        )}
        {!lesson.scriptDemo && (
          <div className="osTask">
            <b>Try it</b> {lesson.exercise}
          </div>
        )}
        <Machine lesson={lesson} />
        {piScripts[id] && (
          <a
            className="osPiLink"
            target="_blank"
            rel="noreferrer"
            href={
              "/?page=compiler&track=rpi&bash=" +
              encodeURIComponent(piScripts[id])
            }
          >
            <CircuitBoard />
            Try in Pi Bash · {piScripts[id]} <ExternalLink />
          </a>
        )}
        <div className="osQuiz">
          <b>Quick check</b>
          <h2>{question}</h2>
          <div>
            {options.map((o) => (
              <button
                key={o}
                aria-pressed={answer === o}
                onClick={() => respond(o)}
              >
                {o}
              </button>
            ))}
          </div>
          <p role="status">
            {answer && (
              <>
                <strong>
                  {answer === correct ? "Correct. " : "Try again. "}
                </strong>
                {why}
              </>
            )}
          </p>
        </div>
        <ModuleCheck lesson={lesson} track="os" modules={osModules} index={index} go={onOpen} />
        <div className="osRefs">
          <b>Module references</b>
          {group.refs.map((k) => (
            <a target="_blank" rel="noreferrer" key={k} href={sources[k][1]}>
              {sources[k][0]} <ExternalLink />
            </a>
          ))}
          {group.refs.includes("pi") && (
            <a
              href="/?page=compiler&track=rpi"
              target="_blank"
              rel="noreferrer"
            >
              Open the Raspberry Pi simulator <ExternalLink />
            </a>
          )}
        </div>
        <IndustryTrack trackId="os" />
        <div className="osLine osNext">
          <button
            disabled={!position}
            onClick={() => onOpen(osSequence[position - 1].id)}
          >
            <ArrowLeft />
            Previous
          </button>
          {position < osSequence.length - 1 ? (
            <button
              className="osPrimary"
              onClick={() => onOpen(osSequence[position + 1].id)}
            >
              Next lesson <ArrowRight />
            </button>
          ) : (
            <a href="/?page=library&view=learning">
              My learning <ArrowRight />
            </a>
          )}
        </div>
        </div>
      </div>
    </main>
  );
}
