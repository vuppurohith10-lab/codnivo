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
import { rpiStages, rpiModules, rpiLessons } from "./rpi-course.js";
import RpiLab from "./RpiLab.jsx";
import Tutor from "../../ai/Tutor.jsx";
import StudyNotes from "../../components/StudyNotes.jsx";
import Celebration from "../../components/Celebration.jsx";
import { explainRpiCode } from "./rpi-explain.js";
import { rpiModuleNotes } from "../../data/technical-notes.js";
import { useNivoEditor } from "../../ai/NivoEditor.jsx";
import "../../styles/rpi.css";

const pad = (n) => String(n + 1).padStart(2, "0");
const STORAGE_KEY = "codnivo_rpi_progress";
const STAGE_LEVELS = [
  "Beginner",
  "Foundation",
  "Sensors",
  "Displays & Buses",
  "Computer Vision",
  "AI Capstone",
];

function loadProgress() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (raw && typeof raw === "object") {
      return {
        current:
          Number.isInteger(raw.current) && rpiLessons[raw.current]
            ? raw.current
            : 0,
        done: Array.isArray(raw.done)
          ? [...new Set(raw.done.filter((i) => Number.isInteger(i) && rpiLessons[i]))]
          : [],
        answers:
          raw.answers && typeof raw.answers === "object" ? raw.answers : {},
        saved: Array.isArray(raw.saved)
          ? [...new Set(raw.saved.filter((i) => Number.isInteger(i) && rpiLessons[i]))]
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
  const has = (type) => Array.isArray(lesson.parts) && lesson.parts.includes(type);
  return (
    <>
      {lesson.id === 0 && (
        <div className="picoGuide rpiGuide">
          <strong>Your first Raspberry Pi 4 run</strong>
          <ol>
            <li>
              The <b>Raspberry Pi 4 3D Simulator</b> loads directly below — zero board, SD card,
              or sign-in required.
            </li>
            <li>
              Select <b>{lesson.simExample}</b> inside the simulator and click <b>Run</b>.
            </li>
            <li>
              Watch both the 3D J8 40-pin header and the live terminal output update together.
            </li>
          </ol>
        </div>
      )}
      <details className="picoGuide rpiGuide">
        <summary>Using a real Raspberry Pi 4 · setup &amp; 3.3V wiring safety</summary>
        <p>
          The browser runs Python in WebAssembly and offers a separate x86 Linux lab. On a physical Pi running Raspberry Pi OS, each GPIO pin
          operates strictly at <b>3.3V logic</b> and is <b>not 5V tolerant</b>. Shut down
          cleanly (<code>sudo poweroff</code>) before unplugging power and disconnect
          power while wiring.
        </p>
        <ul>
          <li>
            Always verify <b>BCM GPIO numbers</b> vs physical 1–40 header positions on{" "}
            <a href="https://pinout.xyz/" target="_blank" rel="noopener noreferrer">
              Pinout.xyz
            </a>
            . Never mix <code>GPIO.BOARD</code> and <code>GPIO.BCM</code> in one script.
          </li>
          {has("led") && (
            <li>
              Wire a <b>330 Ω series resistor</b> between the GPIO pin and every external
              LED anode; connect the shorter cathode leg to GND.
            </li>
          )}
          {has("button") && (
            <li>
              Connect push buttons between GPIO and GND. <code>gpiozero.Button</code>{" "}
              enables the internal pull-up resistor automatically so presses read LOW.
            </li>
          )}
          {has("ultrasonic") && (
            <li>
              <b>Critical 5V warning:</b> HC-SR04 <code>ECHO</code> outputs 5V! Use a
              resistor voltage divider (e.g., 1 kΩ + 2 kΩ) to step it down to ~3.3V before
              connecting to GPIO 17.
            </li>
          )}
          {has("servo") && (
            <li>
              Power SG90 servos from a separate regulated 5V supply and connect its GND
              to Raspberry Pi GND so motor current spikes do not brown out the Pi.
            </li>
          )}
          {has("i2c") && (
            <li>
              Enable I²C via <code>sudo raspi-config</code> → Interface Options → I2C.
              All I²C devices share <b>GPIO 2 (SDA)</b> and <b>GPIO 3 (SCL)</b> using
              unique 7-bit addresses (BME280 <code>0x76</code>, BH1750 <code>0x23</code>,
              SSD1306 <code>0x3C</code>, LCD1602 <code>0x27</code>, MPU6050 <code>0x68</code>).
            </li>
          )}
          {has("lcd") && (
            <li>
              Many LCD1602 PCF8574 backpacks run at 5V — place a bidirectional 3.3V ↔ 5V
              I²C level shifter on SDA and SCL when wiring to a real Pi 4.
            </li>
          )}
          {has("spi") && (
            <li>
              Enable SPI via <code>sudo raspi-config</code> → Interface Options → SPI.
              SPI0 uses <b>MOSI GPIO 10</b>, <b>MISO GPIO 9</b>, <b>SCLK GPIO 11</b>,
              <b>CE0 GPIO 8</b>, and <b>CE1 GPIO 7</b>.
            </li>
          )}
          {has("adc") && (
            <li>
              Power the MCP3008 from <b>3.3V</b> (not 5V) so its MISO line returns safe
              3.3V logic back to the Raspberry Pi.
            </li>
          )}
          {has("neopixel") && (
            <li>
              WS2812B rings pull high peak current on bright white — power from an external
              5V supply sharing GND with the Pi and keep DIN level-shifted cleanly.
            </li>
          )}
          {has("camera") && (
            <li>
              Seat the CSI ribbon cable carefully with power OFF. In the browser simulator,
              choose <b>Virtual scene</b> or <b>Sample photo</b> if you have no webcam.
            </li>
          )}
        </ul>
      </details>
    </>
  );
}

function RpiQuiz({ lesson, choice, onChoice }) {
  const [question, answer, b, c, why] = lesson.q;
  const options = [b, c];
  options.splice(lesson.id % 3, 0, answer);
  const correct = choice === answer;
  return (
    <section className="practice" aria-labelledby="rpi-practice-heading">
      <h3 id="rpi-practice-heading">Try it yourself</h3>
      <p id="rpi-practice-question">{question}</p>
      <div className="answers" role="group" aria-labelledby="rpi-practice-question">
        {options.map((opt, i) => {
          const selected = choice === opt;
          return (
            <button
              key={opt}
              type="button"
              aria-pressed={selected}
              className={selected ? (correct ? "right" : "wrong") : ""}
              onClick={() => onChoice(opt)}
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
        {choice !== null && choice !== undefined && (
          <p className={correct ? "right" : "wrong"}>
            <b>{correct ? "Correct!" : "Try again."}</b>{" "}
            {correct ? why : "Check the wiring safety notes or official reference below."}
          </p>
        )}
      </div>
      <div className="practiceLinks">
        <a href={lesson.reference[1]} target="_blank" rel="noopener noreferrer">
          {lesson.reference[0]} <ExternalLink aria-hidden="true" />
        </a>
        {choice !== null && choice !== undefined && (
          <button type="button" onClick={() => onChoice(null)}>
            <RotateCcw aria-hidden="true" />
            Reset
          </button>
        )}
      </div>
    </section>
  );
}

export default function RpiCourse({
  initialLessonId = null,
  initialTab = "lesson",
  userName = "",
  userKey = "guest",
  onLessonChange,
  onTabChange,
  onProgress,
  onExploreCourses,
}) {
  const [prog, setProg] = useState(() => {
    const base = loadProgress();
    if (
      initialLessonId !== null &&
      Number.isInteger(initialLessonId) &&
      rpiLessons[initialLessonId]
    ) {
      return { ...base, current: initialLessonId };
    }
    return base;
  });
  const [openMod, setOpenMod] = useState(() => {
    const m = rpiModules.find((mod) => mod.ids.includes(prog.current));
    return m ? m.index : 0;
  });
  const [drawer, setDrawer] = useState(false);
  const [tab, setTab] = useState(() =>
    initialTab === "notes" || initialTab === "quiz" ? initialTab : "lesson",
  );
  const [celebrate, setCelebrate] = useState(false);
  const outline = useRef(null);
  const headingRef = useRef(null);

  useEffect(() => {
    if (
      initialLessonId !== null &&
      Number.isInteger(initialLessonId) &&
      rpiLessons[initialLessonId]
    ) {
      const targetMod = rpiModules.find((m) => m.ids.includes(initialLessonId));
      if (targetMod) setOpenMod(targetMod.index);
      setProg((prev) =>
        prev.current === initialLessonId
          ? prev
          : { ...prev, current: initialLessonId },
      );
    }
  }, [initialLessonId]);

  useEffect(() => {
    setTab(initialTab === "notes" || initialTab === "quiz" ? initialTab : "lesson");
  }, [initialTab]);

  const l = rpiLessons[prog.current] || rpiLessons[0];
  useNivoEditor(() => ({
    code: l.code,
    signals: `Board: Raspberry Pi 4 Model B (3.3V logic)\nSimulator preset: ${l.simExample}\nPeripherals: ${l.parts.join(", ")}`,
  }));
  const mod = rpiModules.find((m) => m.ids.includes(l.id)) || rpiModules[0];
  const explained = useMemo(() => explainRpiCode(l.code), [l.code]);
  const percent =
    Math.round((prog.done.length / rpiLessons.length) * 1000) / 10;
  const quizScore = rpiLessons.filter(
    (item) => prog.answers[item.id] === item.q[1],
  ).length;
  const modQuizScore = mod.items.filter(
    (item) => prog.answers[item.id] === item.q[1],
  ).length;
  const isComplete = prog.done.length === rpiLessons.length;
  const celebKey = "codnivo_celebrated_rpi:" + userKey;

  useEffect(() => {
    saveProgress(prog);
    onProgress?.(prog);
  }, [prog, onProgress]);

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

  function jumpToModule(idx) {
    setOpenMod(idx);
    requestAnimationFrame(() => {
      const target = outline.current?.querySelector(`[data-rpi-mod="${idx}"]`);
      target?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
  }

  function go(id, nextTab = "lesson") {
    if (!rpiLessons[id]) return;
    const targetMod = rpiModules.find((m) => m.ids.includes(id));
    if (targetMod) setOpenMod(targetMod.index);
    setProg((prev) => ({ ...prev, current: id }));
    setTab(nextTab);
    onLessonChange?.(id, nextTab);
    setDrawer(false);
    requestAnimationFrame(() => headingRef.current?.focus({ preventScroll: true }));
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

  function setAnswer(lessonId, value) {
    if (value != null) recordStudy(userKey, { ["rpi:" + lessonId]: value === rpiLessons[lessonId].q[1] });
    setProg((prev) => {
      const nextAnswers = { ...prev.answers };
      if (value === null || value === undefined) delete nextAnswers[lessonId];
      else nextAnswers[lessonId] = value;
      return { ...prev, answers: nextAnswers };
    });
  }

  return (
    <main className="wrap">
      {drawer && (
        <button
          type="button"
          className="shade"
          aria-label="Dismiss course menu"
          onClick={() => setDrawer(false)}
        />
      )}
      <aside
        ref={outline}
        aria-label="Raspberry Pi 4 course modules"
        className={drawer ? "visible" : ""}
      >
        <div className="progress">
          <h2>
            Raspberry Pi 4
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
            {prog.done.length} of {rpiLessons.length} labs complete
            <span className="grow" />
            <b>{percent}%</b>
          </div>
          <div
            className="meter"
            role="progressbar"
            aria-label="Raspberry Pi 4 course progress"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div style={{ transform: "scaleX(" + percent / 100 + ")", background: "#be123c" }} />
          </div>
          <small>
            Beginner to advanced · {rpiModules.length} modules · {rpiLessons.length} labs
          </small>
          <small>
            Quiz score · {quizScore} / {rpiLessons.length} correct
          </small>
          <small>
            Module {pad(mod.index)} quiz · {modQuizScore} / {mod.items.length}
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
          <label htmlFor="rpiModuleJump">All {rpiModules.length} modules</label>
          <select
            id="rpiModuleJump"
            aria-label="Jump to Raspberry Pi 4 module"
            value=""
            onChange={(e) => jumpToModule(Number(e.target.value))}
          >
            <option value="" disabled>
              Jump to module
            </option>
            {rpiModules.map((m) => (
              <option key={m.index} value={m.index}>
                {pad(m.index)} · {m.name}
              </option>
            ))}
          </select>
        </div>

        {rpiModules.map((m, i) => (
          <React.Fragment key={m.index}>
            {rpiModules[i - 1]?.stage !== m.stage && (
              <h3 className="stageHeading">
                Stage {m.stage + 1} · {rpiStages[m.stage][0]}
              </h3>
            )}
            <div className="module" data-rpi-mod={m.index}>
              <button
                type="button"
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
                      type="button"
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
          {rpiStages[mod.stage][1]}
          <a
            href="https://www.raspberrypi.com/documentation/computers/raspberry-pi.html"
            target="_blank"
            rel="noopener noreferrer"
          >
            Raspberry Pi Docs <ExternalLink aria-hidden="true" />
          </a>
          <a
            href="https://gpiozero.readthedocs.io/en/stable/"
            target="_blank"
            rel="noopener noreferrer"
          >
            GPIO Zero Docs <ExternalLink aria-hidden="true" />
          </a>
          <a href="/syllabus/rpi">Raspberry Pi 4 Syllabus</a>
        </div>
      </aside>

      {!drawer && (
        <Tutor key={"rpi-" + l.id} lesson={l} tab={tab} track="rpi" go={go} />
      )}
      <Celebration
        open={celebrate}
        courseName="Raspberry Pi 4 & Linux Systems"
        userName={userName}
        accent="rpi"
        stats={[
          [`${rpiModules.length} / ${rpiModules.length}`, "Modules"],
          [`${rpiLessons.length} / ${rpiLessons.length}`, "Labs"],
          [`${quizScore} / ${rpiLessons.length}`, "Quiz score"],
        ]}
        onClose={() => setCelebrate(false)}
        onExplore={() => {
          setCelebrate(false);
          onExploreCourses?.();
        }}
      />

      <article key={"rpi-article-" + l.id + "-" + tab}>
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
            aria-label="Raspberry Pi module sections"
          >
            {["lesson", "notes", "quiz"].map((t) => (
              <button
                key={t}
                type="button"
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
            disabled={l.id >= rpiLessons.length - 1}
            onClick={() => go(l.id + 1, tab === "notes" ? "notes" : "lesson")}
          >
            <ChevronRight aria-hidden="true" />
          </button>
        </div>

        {tab === "notes" ? (
          <StudyNotes
            track="rpi"
            moduleIndex={mod.index}
            modules={rpiModules}
            lesson={l}
            go={go}
            note={rpiModuleNotes[mod.index]}
          />
        ) : tab === "quiz" ? (
          <RpiQuiz
            key={l.id}
            lesson={l}
            choice={prog.answers[l.id] ?? null}
            onChoice={(val) => setAnswer(l.id, val)}
          />
        ) : (
          <>
            <div className="hero rpiHero">
              <Chip label="BCM2711" />
              <div>
                <strong>
                  PI 4 · MODULE {pad(mod.index)} · LAB {pad(l.id)}
                </strong>
                <h1 ref={headingRef} tabIndex={-1}>
                  {l.title}
                </h1>
                <div className="meta">
                  <Clock3 aria-hidden="true" />{" "}
                  {Math.ceil((l.plain.length + l.code.length) / 500) + 2} min lab
                  <em />
                  <ChartNoAxesColumn aria-hidden="true" />{" "}
                  {STAGE_LEVELS[mod.stage]}
                </div>
              </div>
            </div>

            <ModuleCheck lesson={l} track="rpi" modules={rpiModules} index={mod.index} go={go} />
            <h2>{l.heading}</h2>
            <p className="walkthrough">{l.plain}</p>

            <BoardGuide lesson={l} />

            <section className="keywords" aria-labelledby="rpi-kw-heading">
              <h3 id="rpi-kw-heading">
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

            <details className="rpiBashGuide">
              <summary>Try Bash with this circuit</summary>
              <p>Open <b>Linux</b> below. Wait for Ready, select <b>Processes</b> and press <b>Run Bash</b>. Run twice. The script gets a new process ID each time while its parent shell stays open.</p>
              <p>With an LED wired, stop Python and select <b>Blink a wired LED</b>. Run the script and choose <b>Watch in 3D</b>. Change the sleep interval to see how timing changes. The x86 guest controls virtual LEDs using simulator helpers.</p>
              <a href="/?page=os&lesson=72" target="_blank" rel="noreferrer">Explore how short button presses can be missed</a>
            </details>

            <RpiLab key={"rpi-lab-" + l.id} exampleName={l.simExample} code={l.code} />

            <section
              className="arduinoExplain"
              aria-labelledby="rpi-explain-heading"
            >
              <div className="arduinoExplainHead">
                <h3 id="rpi-explain-heading">
                  <MessageSquareText aria-hidden="true" />
                  Code explained in simple words
                </h3>
                <button
                  type="button"
                  className="arduinoExplainAiBtn"
                  onClick={() =>
                    askNivo(
                      "Explain this Raspberry Pi script, its pin wiring, and any 3.3V safety notes.",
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

            <RpiQuiz
              key={l.id}
              lesson={l}
              choice={prog.answers[l.id] ?? null}
              onChoice={(val) => setAnswer(l.id, val)}
            />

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
          <button
            type="button"
            className="complete"
            onClick={() => toggleList("done", l.id)}
          >
            <Check aria-hidden="true" />
            {prog.done.includes(l.id) ? "Completed" : "Mark as complete"}
          </button>
          <button
            type="button"
            className="orange"
            disabled={l.id >= rpiLessons.length - 1}
            onClick={() => go(l.id + 1)}
          >
            Next lab <ArrowRight aria-hidden="true" />
          </button>
        </div>
        <IndustryTrack trackId="rpi" />
      </article>
    </main>
  );
}
