import ModuleCheck from "../../components/ModuleCheck.jsx";
import IndustryTrack from "../../components/IndustryTrack.jsx";
import { recordStudy } from "../../data/study.js";
import { Chip } from "../../components/HardwareArt.jsx";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Circle,
  Play,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Bookmark,
  BookOpen,
  Lightbulb,
  ExternalLink,
  ArrowRight,
  Clock3,
  ChartNoAxesColumn,
  PanelLeft,
  X,
  RotateCcw,
  FileText,
  GraduationCap,
  Sparkles,
  MessageSquareText,
  Award,
} from "lucide-react";
import { esp32Stages, esp32Modules, esp32Lessons } from "./esp32-course.js";
import ArduinoLab from "../../simulators/hardware/ArduinoLab.jsx";
import Tutor from "../../ai/Tutor.jsx";
import StudyNotes from "../../components/StudyNotes.jsx";
import Celebration from "../../components/Celebration.jsx";
import { explainArduinoCode } from "../../simulators/hardware/arduino-explain.js";
import { esp32ModuleNotes } from "../../data/technical-notes.js";

const pad = (n) => String(n + 1).padStart(2, "0");
const STORAGE_KEY = "codnivo_esp32_progress";

function loadProgress() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (raw && typeof raw === "object") {
      return {
        current:
          Number.isInteger(raw.current) && esp32Lessons[raw.current]
            ? raw.current
            : 0,
        done: Array.isArray(raw.done)
          ? [...new Set(raw.done.filter((i) => Number.isInteger(i) && esp32Lessons[i]))]
          : [],
        saved: Array.isArray(raw.saved)
          ? [...new Set(raw.saved.filter((i) => Number.isInteger(i) && esp32Lessons[i]))]
          : [],
      };
    }
  } catch {}
  return { current: 0, done: [], saved: [] };
}

function saveProgress(p) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {}
}

function Esp32Quiz({ lesson, userKey }) {
  const [question, answer, b, c] = lesson.q;
  const options = [b, c];
  options.splice(lesson.id % 3, 0, answer);
  const why = lesson.q[4];
  const [choice, setChoice] = useState(null);
  const correct = choice === answer;
  return (
    <section className="practice" aria-labelledby="esp-practice-heading">
      <h3 id="esp-practice-heading">Try it yourself</h3>
      <p id="esp-practice-question">{question}</p>
      <div className="answers" role="group" aria-labelledby="esp-practice-question">
        {options.map((opt, i) => {
          const selected = choice === opt;
          return (
            <button
              key={opt}
              aria-pressed={selected}
              className={selected ? (correct ? "right" : "wrong") : ""}
              onClick={() => {
                recordStudy(userKey, { ["esp32:" + lesson.id]: opt === answer });
                setChoice(opt);
              }}
            >
              <span>
                {selected ? (
                  correct ? (
                    <Check aria-hidden="true" />
                  ) : (
                    <X aria-hidden="true" />
                  )
                ) : (
                  "ABC"[i]
                )}
              </span>
              {opt}
            </button>
          );
        })}
      </div>
      <div role="status" aria-live="polite">
        {choice !== null && (
          <p className={correct ? "right" : "wrong"}>
            <b>{correct ? "Correct!" : "Try again."}</b>{" "}
            {correct ? why : "Check the wiring notes or reference below."}
          </p>
        )}
      </div>
      <div className="practiceLinks">
        <a href={lesson.reference[1]} target="_blank" rel="noopener noreferrer">
          {lesson.reference[0]} <ExternalLink aria-hidden="true" />
        </a>
        {choice !== null && (
          <button onClick={() => setChoice(null)}>
            <RotateCcw aria-hidden="true" />
            Reset
          </button>
        )}
      </div>
    </section>
  );
}

export default function Esp32Course({
  initialLessonId = null,
  initialTab = "lesson",
  userName = "",
  userKey = "guest",
  onLessonChange,
  onTabChange,
  onBookmarksChange,
  onExploreCourses,
}) {
  const [prog, setProg] = useState(() => {
    const base = loadProgress();
    if (initialLessonId !== null && esp32Lessons[initialLessonId]) {
      return { ...base, current: initialLessonId };
    }
    return base;
  });
  useEffect(() => {
    if (initialLessonId !== null && esp32Lessons[initialLessonId]) {
      const targetMod = esp32Modules.find((m) =>
        m.ids.includes(initialLessonId),
      );
      if (targetMod) setOpenMod(targetMod.index);
      setProg((prev) =>
        prev.current === initialLessonId
          ? prev
          : { ...prev, current: initialLessonId },
      );
    }
  }, [initialLessonId]);
  const [openMod, setOpenMod] = useState(() => {
    const m = esp32Modules.find((mod) => mod.ids.includes(prog.current));
    return m ? m.index : 0;
  });
  const [drawer, setDrawer] = useState(false);
  const [tab, setTab] = useState(() =>
    initialTab === "notes" || initialTab === "quiz" ? initialTab : "lesson",
  );
  useEffect(() => {
    setTab(initialTab === "notes" || initialTab === "quiz" ? initialTab : "lesson");
  }, [initialTab]);
  const [celebrate, setCelebrate] = useState(false);
  const outline = useRef(null);

  const l = esp32Lessons[prog.current];
  const [liveCode, setLiveCode] = useState(l.code);
  useEffect(() => {
    setLiveCode(l.code);
  }, [l.id, l.code]);
  const explained = useMemo(
    () => explainArduinoCode(liveCode, "esp32"),
    [liveCode],
  );
  const mod = esp32Modules.find((m) => m.ids.includes(l.id)) || esp32Modules[0];
  const percent = Math.round((prog.done.length / esp32Lessons.length) * 1000) / 10;
  const isComplete = prog.done.length === esp32Lessons.length;
  const celebKey = "codnivo_celebrated_esp32:" + userKey;
  useEffect(() => {
    if (!isComplete) return;
    try {
      if (localStorage.getItem(celebKey) === "1") return;
      localStorage.setItem(celebKey, "1");
    } catch {}
    setCelebrate(true);
  }, [isComplete, celebKey]);

  function askNivo(question, review = false) {
    window.dispatchEvent(
      new CustomEvent("codnivo:ask-nivo", { detail: { question, review } }),
    );
  }

  useEffect(() => {
    saveProgress(prog);
    onBookmarksChange?.(prog.saved);
  }, [prog, onBookmarksChange]);

  function jumpToModule(idx) {
    setOpenMod(idx);
    requestAnimationFrame(() => {
      const target = outline.current?.querySelector(`[data-esp-mod="${idx}"]`);
      target?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
  }

  function go(id, nextTab = "lesson") {
    if (!esp32Lessons[id]) return;
    const targetMod = esp32Modules.find((m) => m.ids.includes(id));
    if (targetMod) setOpenMod(targetMod.index);
    setProg((prev) => ({ ...prev, current: id }));
    setTab(nextTab);
    onLessonChange?.(id, nextTab);
    setDrawer(false);
    window.scrollTo(0, 0);
  }
  function toggleList(key, id) {
    if (key === "done" && !prog.done.includes(id)) recordStudy(userKey);
    setProg((prev) => ({
      ...prev,
      [key]: prev[key].includes(id)
        ? prev[key].filter((x) => x !== id)
        : [...prev[key], id],
    }));
  }

  return (
    <main className="wrap">
      {drawer && <button type="button" className="shade" aria-label="Dismiss course menu" onClick={() => setDrawer(false)} />}
      <aside
        ref={outline}
        aria-label="ESP32 course modules"
        className={drawer ? "visible" : ""}
      >
        <div className="progress">
          <h2>
            ESP32 DevKit V1
            <button
              className="mobile"
              title="Close menu"
              aria-label="Close course content"
              onClick={() => setDrawer(false)}
            >
              <X aria-hidden="true" />
            </button>
          </h2>
          <div className="row">
            {prog.done.length} of {esp32Lessons.length} labs complete
            <span className="grow" />
            <b>{percent}%</b>
          </div>
          <div
            className="meter"
            role="progressbar"
            aria-label="ESP32 course progress"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div style={{ transform: "scaleX(" + percent / 100 + ")", background: "#7c3aed" }} />
          </div>
          <small>
            Wi-Fi &amp; IoT · {esp32Modules.length} modules · {esp32Lessons.length} labs
          </small>
          {isComplete && (
            <button
              type="button"
              className="replayCongratsBtn"
              onClick={() => setCelebrate(true)}
            >
              <Award aria-hidden="true" />
              View congratulations
            </button>
          )}
        </div>

        <div className="modulePicker">
          <label htmlFor="espModuleJump">All {esp32Modules.length} modules</label>
          <select
            id="espModuleJump"
            aria-label="Jump to ESP32 module"
            value=""
            onChange={(e) => jumpToModule(Number(e.target.value))}
          >
            <option value="" disabled>
              Jump to module
            </option>
            {esp32Modules.map((m) => (
              <option key={m.index} value={m.index}>
                {pad(m.index)} · {m.name}
              </option>
            ))}
          </select>
        </div>

        {esp32Modules.map((m, i) => (
          <React.Fragment key={m.index}>
            {esp32Modules[i - 1]?.stage !== m.stage && (
              <h3 className="stageHeading">
                Stage {m.stage + 1} · {esp32Stages[m.stage][0]}
              </h3>
            )}
            <div className="module" data-esp-mod={m.index}>
              <button
                aria-expanded={openMod === m.index}
                onClick={() => setOpenMod(openMod === m.index ? -1 : m.index)}
              >
                <span className={mod.index === m.index ? "current" : ""}>
                  {pad(m.index)}
                </span>{" "}
                {m.name}
                <ChevronDown aria-hidden="true" />
              </button>
              {openMod === m.index && (
                <div className="items">
                  <p className="moduleGoal">{m.goal}</p>
                  {m.items.map((item) => (
                    <button
                      key={item.id}
                      className={item.id === l.id ? "selected" : ""}
                      aria-current={item.id === l.id ? "step" : undefined}
                      onClick={() => go(item.id, tab === "notes" ? "notes" : "lesson")}
                    >
                      {prog.done.includes(item.id) ? (
                        <Check aria-hidden="true" />
                      ) : item.id === l.id ? (
                        <span className="playing">
                          <Play aria-hidden="true" fill="currentColor" />
                        </span>
                      ) : (
                        <Circle aria-hidden="true" />
                      )}
                      {item.title}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </React.Fragment>
        ))}

        <div className="stageGoal">
          {esp32Stages[mod.stage][1]}
          <a
            href="https://docs.espressif.com/projects/arduino-esp32/en/latest/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Espressif Docs <ExternalLink aria-hidden="true" />
          </a>
          <a
            href="https://docs.espressif.com/projects/arduino-esp32/en/latest/api/gpio.html"
            target="_blank"
            rel="noopener noreferrer"
          >
            Espressif · ESP32 GPIO <ExternalLink aria-hidden="true" />
          </a>
        </div>
      </aside>

      {!drawer && (
        <Tutor key={l.id} lesson={l} tab={tab} track="esp32" go={go} />
      )}
      <Celebration
        open={celebrate}
        courseName="ESP32 & IoT"
        userName={userName}
        accent="arduino"
        stats={[
          [`${esp32Modules.length} / ${esp32Modules.length}`, "Modules"],
          [`${esp32Lessons.length} / ${esp32Lessons.length}`, "Labs"],
          ["100%", "Complete"],
        ]}
        onClose={() => setCelebrate(false)}
        onExplore={() => {
          setCelebrate(false);
          onExploreCourses?.();
        }}
      />

      <article key={"esp-article-" + l.id + "-" + tab}>
        <div className="crumb">
          <button
            className="mobile ardModulesBtn"
            title="Course content"
            aria-label="Course content"
            onClick={() => setDrawer(true)}
          >
            <PanelLeft aria-hidden="true" />
            <span>Modules</span>
          </button>
          <div
            className="moduleTabs ardModuleTabs"
            role="group"
            aria-label="ESP32 module sections"
          >
            {["lesson", "notes", "quiz"].map((t) => (
              <button
                key={t}
                aria-pressed={tab === t}
                onClick={() => {
                  setTab(t);
                  onTabChange?.(t);
                }}
              >
                {t === "lesson" ? (
                  <BookOpen aria-hidden="true" />
                ) : t === "notes" ? (
                  <FileText aria-hidden="true" />
                ) : (
                  <GraduationCap aria-hidden="true" />
                )}
                {t[0].toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>
          <div className="grow" />
          <button
            className={prog.saved.includes(l.id) ? "bookmarked" : ""}
            title={prog.saved.includes(l.id) ? "Remove bookmark" : "Bookmark lab"}
            aria-label={prog.saved.includes(l.id) ? "Remove bookmark" : "Bookmark lab"}
            onClick={() => toggleList("saved", l.id)}
          >
            <Bookmark
              aria-hidden="true"
              fill={prog.saved.includes(l.id) ? "currentColor" : "none"}
            />
          </button>
          <button
            title="Previous lab"
            aria-label="Previous lab"
            disabled={l.id === 0}
            onClick={() => go(l.id - 1, tab === "notes" ? "notes" : "lesson")}
          >
            <ChevronLeft aria-hidden="true" />
          </button>
          <button
            title="Next lab"
            aria-label="Next lab"
            disabled={l.id >= esp32Lessons.length - 1}
            onClick={() => go(l.id + 1, tab === "notes" ? "notes" : "lesson")}
          >
            <ChevronRight aria-hidden="true" />
          </button>
        </div>

        {tab === "notes" ? (
          <StudyNotes
            track="esp32"
            moduleIndex={mod.index}
            modules={esp32Modules}
            lesson={l}
            go={go}
            note={esp32ModuleNotes[mod.index]}
          />
        ) : tab === "quiz" ? (
          <Esp32Quiz key={l.id} lesson={l} userKey={userKey} />
        ) : (
          <>
            <div className="hero espHero">
              <Chip label="ESP32" />
              <div>
                <strong>
                  ESP32 · MODULE {pad(mod.index)} · LAB {pad(l.id)}
                </strong>
                <h1>{l.title}</h1>
                <div className="meta">
                  <Clock3 aria-hidden="true" />{" "}
                  {Math.ceil((l.plain.length + l.code.length) / 500) + 2} min lab
                  <em />
                  <ChartNoAxesColumn aria-hidden="true" />{" "}
                  {[
                    "Beginner",
                    "GPIO",
                    "Analog & Touch",
                    "Sensors",
                    "Advanced",
                    "Wi-Fi Capstone",
                  ][mod.stage]}
                </div>
              </div>
            </div>

            <ModuleCheck lesson={l} track="esp32" modules={esp32Modules} index={mod.index} go={go} />
            <h2>{l.heading}</h2>
            <p className="walkthrough">{l.plain}</p>

            <section className="keywords" aria-labelledby="esp-kw-heading">
              <h3 id="esp-kw-heading">
                <BookOpen aria-hidden="true" />
                Important keywords
              </h3>
              <dl>
                {Object.entries(l.keywords).map(([term, meaning]) => (
                  <div key={term}>
                    <dt>
                      <code>{term}</code>
                    </dt>
                    <dd>{meaning}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <div className="example">
              <h2>
                <span>
                  <Lightbulb aria-hidden="true" />
                </span>
                {l.example}
              </h2>
              <p>{l.detail}</p>
            </div>

            <ArduinoLab
              key={"esp-" + l.id}
              board="esp32"
              lesson={l}
              onCodeChange={setLiveCode}
            />

            <section
              className="arduinoExplain"
              aria-labelledby="esp-explain-heading"
            >
              <div className="arduinoExplainHead">
                <h3 id="esp-explain-heading">
                  <MessageSquareText aria-hidden="true" />
                  Code explained in simple words
                </h3>
                <button
                  type="button"
                  className="arduinoExplainAiBtn"
                  onClick={() =>
                    askNivo(
                      "Explain this sketch step by step and predict what I should see.",
                      true,
                    )
                  }
                >
                  <Sparkles aria-hidden="true" />
                  Ask Nivo AI
                </button>
              </div>
              <p className="arduinoExplainOverview">{explained.overview}</p>
              {explained.steps.length > 0 && (
                <ul className="arduinoExplainList">
                  {explained.steps.map((step, idx) => (
                    <li key={idx}>
                      <span className="arduinoExplainLine">L{step.line}</span>
                      <div>
                        <code className="arduinoExplainCode">{step.code}</code>
                        <span>{step.text}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {l.expected && (
              <details className="sample" open>
                <summary>What to expect</summary>
                <pre className="shell">{l.expected}</pre>
              </details>
            )}

            {l.exercise && (
              <div className="challenge">
                <Lightbulb aria-hidden="true" />
                <div>
                  <b>Change one thing</b>
                  <p>{l.exercise}</p>
                </div>
              </div>
            )}

            <Esp32Quiz key={l.id} lesson={l} userKey={userKey} />

            <a
              className="reference"
              href={l.reference[1]}
              target="_blank"
              rel="noopener noreferrer"
            >
              {l.reference[0]} <ExternalLink aria-hidden="true" />
            </a>
          </>
        )}

        <div className="actions">
          <button className="complete" onClick={() => toggleList("done", l.id)}>
            <Check aria-hidden="true" />
            {prog.done.includes(l.id) ? "Completed" : "Mark as complete"}
          </button>
          <button
            className="orange"
            disabled={l.id >= esp32Lessons.length - 1}
            onClick={() => go(l.id + 1)}
          >
            Next lab <ArrowRight aria-hidden="true" />
          </button>
        </div>
        <IndustryTrack trackId="esp32" />
      </article>
    </main>
  );
}
