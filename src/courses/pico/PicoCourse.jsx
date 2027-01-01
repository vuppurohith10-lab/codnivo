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
import { picoStages, picoModules, picoLessons } from "./pico-course.js";
import ArduinoLab from "../../simulators/hardware/ArduinoLab.jsx";
import Tutor from "../../ai/Tutor.jsx";
import StudyNotes from "../../components/StudyNotes.jsx";
import Celebration from "../../components/Celebration.jsx";
import { explainArduinoCode } from "../../simulators/hardware/arduino-explain.js";
import { picoModuleNotes } from "../../data/technical-notes.js";

const pad = (n) => String(n + 1).padStart(2, "0");
const STORAGE_KEY = "codnivo_pico_progress";

function loadProgress() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (raw && typeof raw === "object") {
      return {
        current:
          Number.isInteger(raw.current) && picoLessons[raw.current]
            ? raw.current
            : 0,
        done: Array.isArray(raw.done)
          ? [
              ...new Set(
                raw.done.filter((i) => Number.isInteger(i) && picoLessons[i]),
              ),
            ]
          : [],
        answers:
          raw.answers && typeof raw.answers === "object" ? raw.answers : {},
        saved: Array.isArray(raw.saved)
          ? [
              ...new Set(
                raw.saved.filter((i) => Number.isInteger(i) && picoLessons[i]),
              ),
            ]
          : [],
      };
    }
  } catch {}
  return { current: 0, done: [], saved: [], answers: {} };
}

function saveProgress(p) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {}
}

function BoardGuide({ lesson }) {
  const has = (type) => lesson.parts.some((p) => p.type === type);
  return (
    <>
      {lesson.id === 0 && (
        <div className="picoGuide">
          <strong>Your first run</strong>
          <ol>
            <li>
              Use the simulator below. No board, software installation or
              sign-in is required.
            </li>
            <li>
              Press Start, then check the Serial Monitor under the code. It
              shows messages from your sketch.
            </li>
            <li>
              Press Stop, change the greeting inside the quotation marks and run
              it again.
            </li>
          </ol>
        </div>
      )}
      <details className="picoGuide">
        <summary>Using a real Pico · setup and wiring</summary>
        <p>
          These sketches use Arduino C++ on an original Pico or Pico H. The
          browser models selected functions. Its clock, temperature and timings
          are simulated.
        </p>
        <ol>
          <li>
            Install Arduino IDE. Under Preferences, add{" "}
            <code>
              https://github.com/earlephilhower/arduino-pico/releases/download/global/package_rp2040_index.json
            </code>{" "}
            to Additional Boards Manager URLs.
          </li>
          <li>
            In Boards Manager install the Raspberry Pi Pico/RP2040/RP2350
            package by Earle Philhower. Select Raspberry Pi Pico.
          </li>
          <li>
            Copy the sketch into the IDE. For the first upload, hold BOOTSEL
            while connecting the Pico with a USB data cable, then release it.
            Select the USB board and upload. Open Serial Monitor if the sketch
            prints messages.
          </li>
        </ol>
        <p>
          Disconnect power before wiring. The GP number in code is a GPIO name,
          not the physical pin number. Check the pin map below. Keep signals at
          3.3 V or lower and connect grounds together.
        </p>
        <ul>
          {lesson.parts.some(
            (p) => (p.type === "led" && p.pin !== 25) || p.type === "rgb",
          ) && (
            <li>
              Use a separate 330 Ω series resistor for each external LED
              channel. For RGB, use a common cathode connected to ground.
            </li>
          )}
          {has("button") && (
            <li>
              Wire the button between its GPIO and ground. The internal pull-up
              makes a pressed button read LOW.
            </li>
          )}
          {has("pot") && (
            <li>
              Connect the dial ends to 3V3 and GND. Connect the center pin to
              GP26, physical pin 31.
            </li>
          )}
          {has("lcd") && (
            <li>
              Use a 3.3 V-compatible I²C interface on GP4 and GP5. A 5 V
              backpack needs a bidirectional level shifter. The simulator
              diagram omits this protection. Install a compatible
              LiquidCrystal_I2C library and check the address.
            </li>
          )}
          {has("ultrasonic") && (
            <li>
              Use a voltage divider on the 5 V ECHO signal. Put one 10 kΩ
              resistor between ECHO and GP6 and a second between GP6 and ground.
              See the{" "}
              <a
                href="https://learn.adafruit.com/distance-measurement-ultrasound-hcsr04/connect-the-sensor"
                target="_blank"
                rel="noreferrer"
              >
                sensor guide
              </a>
              .
            </li>
          )}
          {has("servo") && (
            <li>
              Use a servo that accepts 3.3 V control signals. Give it a separate
              supply rated for the motor and connect the supply ground to Pico
              ground. The simulated supply is illustrative.
            </li>
          )}
          {has("dht22") && (
            <li>
              Install the Adafruit DHT sensor library and its dependencies. Use
              a 3.3 V data pull-up on GP2. Allow at least two seconds between
              measurements.
            </li>
          )}
          {lesson.parts.every((p) => p.pin === 25) && (
            <li>
              No external wiring is needed. GP25 drives the built-in LED on the
              original non-wireless Pico.
            </li>
          )}
        </ul>
        <a
          href="https://arduino-pico.readthedocs.io/en/latest/install.html"
          target="_blank"
          rel="noreferrer"
        >
          Board setup guide
        </a>{" "}
        ·{" "}
        <a
          href="https://www.raspberrypi.com/documentation/microcontrollers/pico-series.html"
          target="_blank"
          rel="noreferrer"
        >
          Official Pico pinout
        </a>
      </details>
    </>
  );
}
function PicoQuiz({ lesson, choice, onChoice }) {
  const [question, answer, b, c] = lesson.q;
  const options = [b, c];
  options.splice(lesson.id % 3, 0, answer);
  const why = lesson.q[4];
  const setChoice = onChoice;
  const correct = choice === answer;
  return (
    <section className="practice" aria-labelledby="pico-practice-heading">
      <h3 id="pico-practice-heading">Try it yourself</h3>
      <p id="pico-practice-question">{question}</p>
      <div
        className="answers"
        role="group"
        aria-labelledby="pico-practice-question"
      >
        {options.map((opt, i) => {
          const selected = choice === opt;
          return (
            <button
              key={opt}
              aria-pressed={selected}
              className={selected ? (correct ? "right" : "wrong") : ""}
              onClick={() => setChoice(opt)}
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
            <b>{correct ? "Correct!" : "Try again."}</b> {why}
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

export default function PicoCourse({
  initialLessonId = null,
  initialTab = "lesson",
  onTabChange,
  userName = "",
  userKey = "guest",
  onLessonChange,
  onProgress,
  onExploreCourses,
}) {
  const [prog, setProg] = useState(() => {
    const base = loadProgress();
    if (initialLessonId !== null && picoLessons[initialLessonId]) {
      return { ...base, current: initialLessonId };
    }
    return base;
  });
  useEffect(() => {
    if (initialLessonId !== null && picoLessons[initialLessonId]) {
      const targetMod = picoModules.find((m) =>
        m.ids.includes(initialLessonId),
      );
      if (targetMod) setOpenMod(targetMod.index);
      setTab(["notes", "quiz"].includes(initialTab) ? initialTab : "lesson");
      setProg((prev) =>
        prev.current === initialLessonId
          ? prev
          : { ...prev, current: initialLessonId },
      );
    }
  }, [initialLessonId, initialTab]);
  const [openMod, setOpenMod] = useState(() => {
    const m = picoModules.find((mod) => mod.ids.includes(prog.current));
    return m ? m.index : 0;
  });
  const [drawer, setDrawer] = useState(false);
  const [tab, setTab] = useState(
    ["notes", "quiz"].includes(initialTab) ? initialTab : "lesson",
  );
  const [celebrate, setCelebrate] = useState(false);
  const outline = useRef(null);

  const l = picoLessons[prog.current];
  const [liveCode, setLiveCode] = useState(l.code);
  useEffect(() => {
    try {
      setLiveCode(localStorage.getItem("pico_code_" + l.id) ?? l.code);
    } catch {
      setLiveCode(l.code);
    }
  }, [l.id, l.code]);
  const explained = useMemo(
    () => explainArduinoCode(liveCode, "pico"),
    [liveCode],
  );
  const mod = picoModules.find((m) => m.ids.includes(l.id)) || picoModules[0];
  const percent =
    Math.round((prog.done.length / picoLessons.length) * 1000) / 10;
  const quizScore = picoLessons.filter(
    (item) => prog.answers[item.id] === item.q[1],
  ).length;
  const quiz = (
    <PicoQuiz
      key={l.id}
      lesson={l}
      choice={prog.answers[l.id] ?? null}
      onChoice={(value) => {
        if (value != null) recordStudy(userKey, { ["pico:" + l.id]: value === l.q[1] });
        setProg((prev) => ({
          ...prev,
          answers: { ...prev.answers, [l.id]: value },
        }));
      }}
    />
  );
  const isComplete = prog.done.length === picoLessons.length;
  const celebKey = "codnivo_celebrated_pico:" + userKey;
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
    onProgress?.(prog);
  }, [prog, onProgress]);

  function jumpToModule(idx) {
    setOpenMod(idx);
    requestAnimationFrame(() => {
      const target = outline.current?.querySelector(`[data-pico-mod="${idx}"]`);
      target?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
  }

  function go(id, nextTab = "lesson") {
    if (!picoLessons[id]) return;
    const targetMod = picoModules.find((m) => m.ids.includes(id));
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
        aria-label="Raspberry Pi Pico course modules"
        className={drawer ? "visible" : ""}
      >
        <div className="progress">
          <h2>
            Pi Pico (RP2040)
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
            {prog.done.length} of {picoLessons.length} labs complete
            <span className="grow" />
            <b>{percent}%</b>
          </div>
          <div
            className="meter"
            role="progressbar"
            aria-label="Pi Pico course progress"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div style={{ transform: "scaleX(" + percent / 100 + ")", background: "#059669" }} />
          </div>
          <small>
            RP2040 · {picoModules.length} modules · {picoLessons.length} labs
          </small>
          <small>
            Quiz score · {quizScore} / {picoLessons.length} correct
          </small>
          <small>
            Module {pad(mod.index)} quiz ·{" "}
            {
              mod.items.filter((item) => prog.answers[item.id] === item.q[1])
                .length
            }{" "}
            / {mod.items.length}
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
          <label htmlFor="picoModuleJump">
            All {picoModules.length} modules
          </label>
          <select
            id="picoModuleJump"
            aria-label="Jump to Pi Pico module"
            value=""
            onChange={(e) => jumpToModule(Number(e.target.value))}
          >
            <option value="" disabled>
              Jump to module
            </option>
            {picoModules.map((m) => (
              <option key={m.index} value={m.index}>
                {pad(m.index)} · {m.name}
              </option>
            ))}
          </select>
        </div>

        {picoModules.map((m, i) => (
          <React.Fragment key={m.index}>
            {picoModules[i - 1]?.stage !== m.stage && (
              <h3 className="stageHeading">
                Stage {m.stage + 1} · {picoStages[m.stage][0]}
              </h3>
            )}
            <div className="module" data-pico-mod={m.index}>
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
          {picoStages[mod.stage][1]}
          <a
            href="https://arduino-pico.readthedocs.io/en/latest/"
            target="_blank"
            rel="noopener noreferrer"
          >
            arduino-pico Docs <ExternalLink aria-hidden="true" />
          </a>
          <a
            href="https://datasheets.raspberrypi.com/pico/pico-datasheet.pdf"
            target="_blank"
            rel="noopener noreferrer"
          >
            Raspberry Pi · Pico datasheet <ExternalLink aria-hidden="true" />
          </a>
        </div>
      </aside>

      {!drawer && (
        <Tutor key={l.id} lesson={l} tab={tab} track="pico" go={go} />
      )}
      <Celebration
        open={celebrate}
        courseName="Raspberry Pi Pico (RP2040)"
        userName={userName}
        accent="arduino"
        stats={[
          [`${picoModules.length} / ${picoModules.length}`, "Modules"],
          [`${picoLessons.length} / ${picoLessons.length}`, "Labs"],
          ["100%", "Complete"],
        ]}
        onClose={() => setCelebrate(false)}
        onExplore={() => {
          setCelebrate(false);
          onExploreCourses?.();
        }}
      />

      <article key={"pico-article-" + l.id + "-" + tab}>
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
            aria-label="Pi Pico module sections"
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
            title={
              prog.saved.includes(l.id) ? "Remove bookmark" : "Bookmark lab"
            }
            aria-label={
              prog.saved.includes(l.id) ? "Remove bookmark" : "Bookmark lab"
            }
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
            onClick={() =>
              l.id === picoLessons.length - 1
                ? onExploreCourses()
                : go(l.id + 1, tab === "notes" ? "notes" : "lesson")
            }
          >
            <ChevronRight aria-hidden="true" />
          </button>
        </div>

        {tab === "notes" ? (
          <StudyNotes
            track="pico"
            moduleIndex={mod.index}
            modules={picoModules}
            lesson={l}
            go={go}
            note={picoModuleNotes[mod.index]}
          />
        ) : tab === "quiz" ? (
          quiz
        ) : (
          <>
            <div className="hero picoHero">
              <Chip label="RP2040" />
              <div>
                <strong>
                  PI PICO · MODULE {pad(mod.index)} · LAB {pad(l.id)}
                </strong>
                <h1>{l.title}</h1>
                <div className="meta">
                  <Clock3 aria-hidden="true" />{" "}
                  {Math.ceil((l.plain.length + l.code.length) / 500) + 2} min
                  lab
                  <em />
                  <ChartNoAxesColumn aria-hidden="true" />{" "}
                  {
                    [
                      "Beginner",
                      "GPIO",
                      "ADC & PWM",
                      "Sensors",
                      "Advanced",
                      "RP2040 Capstone",
                    ][mod.stage]
                  }
                </div>
              </div>
            </div>

            <ModuleCheck lesson={l} track="pico" modules={picoModules} index={mod.index} go={go} />
            <h2>{l.heading}</h2>
            <p className="walkthrough">{l.plain}</p>

            <section className="keywords" aria-labelledby="pico-kw-heading">
              <h3 id="pico-kw-heading">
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

            <BoardGuide lesson={l} />
            <ArduinoLab
              key={"pico-" + l.id}
              board="pico"
              lesson={l}
              onCodeChange={setLiveCode}
            />

            <section
              className="arduinoExplain"
              aria-labelledby="pico-explain-heading"
            >
              <div className="arduinoExplainHead">
                <h3 id="pico-explain-heading">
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

            {quiz}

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
            onClick={() =>
              l.id === picoLessons.length - 1
                ? onExploreCourses()
                : go(l.id + 1)
            }
          >
            {l.id === picoLessons.length - 1 ? "Explore courses" : "Next lab"}{" "}
            <ArrowRight aria-hidden="true" />
          </button>
        </div>
        <IndustryTrack trackId="pico" />
      </article>
    </main>
  );
}
