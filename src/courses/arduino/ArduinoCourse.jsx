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
import {
  arduinoStages,
  arduinoModules,
  arduinoLessons,
} from "./arduino-course.js";
import ArduinoLab from "../../simulators/hardware/ArduinoLab.jsx";
import Tutor from "../../ai/Tutor.jsx";
import StudyNotes from "../../components/StudyNotes.jsx";
import Celebration from "../../components/Celebration.jsx";
import { explainArduinoCode } from "../../simulators/hardware/arduino-explain.js";
import { arduinoModuleNotes } from "../../data/technical-notes.js";

const pad = (n) => String(n + 1).padStart(2, "0");
const STORAGE_KEY = "codnivo_arduino_progress";

function loadProgress() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (raw && typeof raw === "object") {
      return {
        current:
          Number.isInteger(raw.current) && arduinoLessons[raw.current]
            ? raw.current
            : 0,
        done: Array.isArray(raw.done)
          ? [...new Set(raw.done.filter((i) => Number.isInteger(i) && arduinoLessons[i]))]
          : [],
        saved: Array.isArray(raw.saved)
          ? [...new Set(raw.saved.filter((i) => Number.isInteger(i) && arduinoLessons[i]))]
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

function ArduinoQuiz({ lesson, userKey }) {
  const [question, answer, b, c] = lesson.q;
  const options = [b, c];
  options.splice(lesson.id % 3, 0, answer);
  const why = lesson.q[4];
  const [choice, setChoice] = useState(null);
  const correct = choice === answer;
  return (
    <section className="practice" aria-labelledby="ard-practice-heading">
      <h3 id="ard-practice-heading">Try it yourself</h3>
      <p id="ard-practice-question">{question}</p>
      <div className="answers" role="group" aria-labelledby="ard-practice-question">
        {options.map((opt, i) => {
          const selected = choice === opt;
          return (
            <button
              key={opt}
              aria-pressed={selected}
              className={selected ? (correct ? "right" : "wrong") : ""}
              onClick={() => {
                recordStudy(userKey, { ["arduino:" + lesson.id]: opt === answer });
                setChoice(opt);
              }}
            >
              <span>{selected ? (correct ? <Check aria-hidden="true" /> : <X aria-hidden="true" />) : "ABC"[i]}</span>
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

export default function ArduinoCourse({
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
    if (initialLessonId !== null && arduinoLessons[initialLessonId]) {
      return { ...base, current: initialLessonId };
    }
    return base;
  });
  useEffect(() => {
    if (initialLessonId !== null && arduinoLessons[initialLessonId]) {
      const targetMod = arduinoModules.find((m) =>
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
    const m = arduinoModules.find((mod) => mod.ids.includes(prog.current));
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

  const l = arduinoLessons[prog.current];
  const [liveCode, setLiveCode] = useState(l.code);
  useEffect(() => {
    setLiveCode(l.code);
  }, [l.id, l.code]);
  const explained = useMemo(() => explainArduinoCode(liveCode), [liveCode]);
  const mod = arduinoModules.find((m) => m.ids.includes(l.id)) || arduinoModules[0];
  const percent = Math.round((prog.done.length / arduinoLessons.length) * 1000) / 10;
  const isComplete = prog.done.length === arduinoLessons.length;
  const celebKey = "codnivo_celebrated_arduino:" + userKey;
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
      const target = outline.current?.querySelector(`[data-ard-mod="${idx}"]`);
      target?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
  }

  function go(id, nextTab = "lesson") {
    if (!arduinoLessons[id]) return;
    const targetMod = arduinoModules.find((m) => m.ids.includes(id));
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
        aria-label="Arduino course modules"
        className={drawer ? "visible" : ""}
      >
        <div className="progress">
          <h2>
            Arduino Uno R3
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
            {prog.done.length} of {arduinoLessons.length} lessons complete
            <span className="grow" />
            <b>{percent}%</b>
          </div>
          <div
            className="meter"
            role="progressbar"
            aria-label="Arduino course progress"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div style={{ transform: "scaleX(" + percent / 100 + ")", background: "#0ea5e9" }} />
          </div>
          <small>
            Beginner to advanced · {arduinoModules.length} modules · {arduinoLessons.length} labs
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
          <label htmlFor="ardModuleJump">All {arduinoModules.length} modules</label>
          <select
            id="ardModuleJump"
            aria-label="Jump to Arduino module"
            value=""
            onChange={(e) => jumpToModule(Number(e.target.value))}
          >
            <option value="" disabled>
              Jump to module
            </option>
            {arduinoModules.map((m) => (
              <option key={m.index} value={m.index}>
                {pad(m.index)} · {m.name}
              </option>
            ))}
          </select>
        </div>

        {arduinoModules.map((m, i) => (
          <React.Fragment key={m.index}>
            {arduinoModules[i - 1]?.stage !== m.stage && (
              <h3 className="stageHeading">
                Stage {m.stage + 1} · {arduinoStages[m.stage][0]}
              </h3>
            )}
            <div className="module" data-ard-mod={m.index}>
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
          {arduinoStages[mod.stage][1]}
          <a
            href="https://docs.arduino.cc/programming/language-reference/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Arduino Docs <ExternalLink aria-hidden="true" />
          </a>
          <a
            href="https://docs.arduino.cc/hardware/uno-rev3/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Arduino · Uno R3 <ExternalLink aria-hidden="true" />
          </a>
        </div>
      </aside>

      {!drawer && (
        <Tutor key={l.id} lesson={l} tab={tab} track="arduino" go={go} />
      )}
      <Celebration
        open={celebrate}
        courseName="Arduino & Embedded C"
        userName={userName}
        accent="arduino"
        stats={[
          [`${arduinoModules.length} / ${arduinoModules.length}`, "Modules"],
          [`${arduinoLessons.length} / ${arduinoLessons.length}`, "Labs"],
          ["100%", "Complete"],
        ]}
        onClose={() => setCelebrate(false)}
        onExplore={() => {
          setCelebrate(false);
          onExploreCourses?.();
        }}
      />

      <article key={"ard-article-" + l.id + "-" + tab}>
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
            aria-label="Arduino module sections"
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
            title={prog.saved.includes(l.id) ? "Remove bookmark" : "Bookmark lesson"}
            aria-label={prog.saved.includes(l.id) ? "Remove bookmark" : "Bookmark lesson"}
            onClick={() => toggleList("saved", l.id)}
          >
            <Bookmark
              aria-hidden="true"
              fill={prog.saved.includes(l.id) ? "currentColor" : "none"}
            />
          </button>
          <button
            title="Previous lesson"
            aria-label="Previous lesson"
            disabled={l.id === 0}
            onClick={() => go(l.id - 1, tab === "notes" ? "notes" : "lesson")}
          >
            <ChevronLeft aria-hidden="true" />
          </button>
          <button
            title="Next lesson"
            aria-label="Next lesson"
            disabled={l.id >= arduinoLessons.length - 1}
            onClick={() => go(l.id + 1, tab === "notes" ? "notes" : "lesson")}
          >
            <ChevronRight aria-hidden="true" />
          </button>
        </div>

        {tab === "notes" ? (
          <StudyNotes
            track="arduino"
            moduleIndex={mod.index}
            modules={arduinoModules}
            lesson={l}
            go={go}
            note={arduinoModuleNotes[mod.index]}
          />
        ) : tab === "quiz" ? (
          <ArduinoQuiz key={l.id} lesson={l} userKey={userKey} />
        ) : (
          <>
            <div className="hero ardHero">
              <Chip label="ATmega328P" />
              <div>
                <strong>
                  MODULE {pad(mod.index)} · LESSON {pad(l.id)}
                </strong>
                <h1>{l.title}</h1>
                <div className="meta">
                  <Clock3 aria-hidden="true" />{" "}
                  {Math.ceil((l.plain.length + l.code.length) / 500) + 2} min lab
                  <em />
                  <ChartNoAxesColumn aria-hidden="true" />{" "}
                  {[
                    "Beginner",
                    "Foundation",
                    "Intermediate",
                    "Sensors",
                    "Advanced",
                    "Capstone",
                  ][mod.stage]}
                </div>
              </div>
            </div>

            <ModuleCheck lesson={l} track="arduino" modules={arduinoModules} index={mod.index} go={go} />
            <h2>{l.heading}</h2>
            <p className="walkthrough">{l.plain}</p>

            <section className="keywords" aria-labelledby="ard-kw-heading">
              <h3 id="ard-kw-heading">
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

            <ArduinoLab key={l.id} lesson={l} onCodeChange={setLiveCode} />

            <section
              className="arduinoExplain"
              aria-labelledby="ard-explain-heading"
            >
              <div className="arduinoExplainHead">
                <h3 id="ard-explain-heading">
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

            <ArduinoQuiz key={l.id} lesson={l} userKey={userKey} />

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
            disabled={l.id >= arduinoLessons.length - 1}
            onClick={() => go(l.id + 1)}
          >
            Next lesson <ArrowRight aria-hidden="true" />
          </button>
        </div>
        <IndustryTrack trackId="arduino" />
      </article>
    </main>
  );
}
