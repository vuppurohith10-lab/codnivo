import ModuleCheck from "../../components/ModuleCheck.jsx";
import IndustryTrack from "../../components/IndustryTrack.jsx";
import { recordStudy } from "../../data/study.js";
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
  PanelLeft,
  X,
  RotateCcw,
  FileText,
  GraduationCap,
  Sparkles,
  MessageSquareText,
  Star,
} from "lucide-react";
import {
  pythonStages,
  pythonModules,
  pythonLessons,
  pythonProjectsCount,
} from "./python-course.js";
import PythonLab from "./PythonLab.jsx";
import Tutor from "../../ai/Tutor.jsx";
import StudyNotes from "../../components/StudyNotes.jsx";
import Celebration from "../../components/Celebration.jsx";
import { explainPythonCode } from "./python-explain.js";
import { pythonModuleNotes } from "../../data/technical-notes.js";
import { useNivoEditor } from "../../ai/NivoEditor.jsx";
import "../../styles/python.css";

const pad = (n) => String(n + 1).padStart(2, "0");
const STORAGE_KEY = "codnivo_python_progress";

function loadProgress() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (raw && typeof raw === "object") {
      return {
        current:
          Number.isInteger(raw.current) && pythonLessons[raw.current]
            ? raw.current
            : 0,
        done: Array.isArray(raw.done)
          ? [
              ...new Set(
                raw.done.filter((i) => Number.isInteger(i) && pythonLessons[i]),
              ),
            ]
          : [],
        answers:
          raw.answers && typeof raw.answers === "object" ? raw.answers : {},
        saved: Array.isArray(raw.saved)
          ? [
              ...new Set(
                raw.saved.filter((i) => Number.isInteger(i) && pythonLessons[i]),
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

function PythonQuiz({ lesson, choice, onChoice }) {
  const [question, answer, b, c, why] = lesson.q;
  const options = [b, c];
  options.splice(lesson.id % 3, 0, answer);
  const correct = choice === answer;

  return (
    <section className="practice" aria-labelledby="python-quiz-heading">
      <div className="practiceTop">
        <strong id="python-quiz-heading">Quick check</strong>
        {choice !== undefined && (
          <button type="button" onClick={() => onChoice(undefined)}>
            <RotateCcw aria-hidden="true" />
            Reset
          </button>
        )}
      </div>
      <p>{question}</p>
      <div className="answers" role="group" aria-label="Answer choices">
        {options.map((opt, idx) => {
          const picked = choice === opt;
          const cls = picked ? (correct ? "correct" : "wrong") : "";
          return (
            <button
              key={opt}
              type="button"
              className={cls}
              aria-pressed={picked}
              onClick={() => onChoice(opt)}
            >
              <span>{["A", "B", "C"][idx]}</span>
              {opt}
            </button>
          );
        })}
      </div>
      <div role="status" className="practiceFeedback">
        {choice === undefined
          ? ""
          : correct
            ? `Correct! ${why}`
            : "Try again — check the key terms above."}
      </div>
      <a href={lesson.reference[1]} target="_blank" rel="noopener noreferrer">
        {lesson.reference[0]} <ExternalLink aria-hidden="true" />
      </a>
    </section>
  );
}

export default function PythonCourse({
  initialLessonId = 0,
  initialTab = "lesson",
  userName = "",
  userKey = "guest",
  onLessonChange,
  onTabChange,
  onProgress,
  onExploreCourses,
}) {
  const [prog, setProg] = useState(loadProgress);
  const [id, setId] = useState(() =>
    Number.isInteger(initialLessonId) && pythonLessons[initialLessonId]
      ? initialLessonId
      : prog.current,
  );
  const [tab, setTab] = useState(
    ["notes", "quiz"].includes(initialTab) ? initialTab : "lesson",
  );
  const [openMod, setOpenMod] = useState(() => {
    const mIdx = pythonModules.findIndex((m) => m.ids.includes(id));
    return mIdx >= 0 ? mIdx : 0;
  });
  const [drawer, setDrawer] = useState(false);
  const [search, setSearch] = useState("");
  const [liveCode, setLiveCode] = useState(() => pythonLessons[id]?.code || "");
  const [celebrate, setCelebrate] = useState(false);
  const outline = useRef(null);
  const headingRef = useRef(null);
  useNivoEditor(() => ({ code: liveCode }));

  const l = pythonLessons[id] || pythonLessons[0];
  const mod = pythonModules.find((m) => m.ids.includes(l.id)) || pythonModules[0];
  const mIdx = mod.index;
  const note = pythonModuleNotes[mIdx];
  const explained = useMemo(() => explainPythonCode(liveCode), [liveCode]);
  const percent =
    Math.round((prog.done.length / pythonLessons.length) * 1000) / 10;
  const complete = prog.done.length === pythonLessons.length;
  const celebKey = "codnivo_celebrated_python:" + userKey;

  useEffect(() => {
    if (
      Number.isInteger(initialLessonId) &&
      pythonLessons[initialLessonId] &&
      initialLessonId !== id
    ) {
      setId(initialLessonId);
      setLiveCode(pythonLessons[initialLessonId].code);
      const targetMod = pythonModules.findIndex((m) =>
        m.ids.includes(initialLessonId),
      );
      if (targetMod >= 0) setOpenMod(targetMod);
    }
  }, [initialLessonId]);

  useEffect(() => {
    if (["lesson", "notes", "quiz"].includes(initialTab) && initialTab !== tab) {
      setTab(initialTab);
    }
  }, [initialTab]);

  useEffect(() => {
    const next = { ...prog, current: id };
    saveProgress(next);
    onProgress?.(next);
  }, [id, prog.done, prog.saved, prog.answers]);

  useEffect(() => {
    if (!complete) return;
    try {
      if (localStorage.getItem(celebKey) === "1") return;
      localStorage.setItem(celebKey, "1");
    } catch {}
    setCelebrate(true);
  }, [complete, celebKey]);

  function go(nextId, nextTab = "lesson") {
    if (!pythonLessons[nextId]) return;
    setId(nextId);
    setLiveCode(pythonLessons[nextId].code);
    const targetMod = pythonModules.findIndex((m) => m.ids.includes(nextId));
    if (targetMod >= 0) setOpenMod(targetMod);
    setTab(nextTab);
    onLessonChange?.(nextId, nextTab);
    setDrawer(false);
    requestAnimationFrame(() => headingRef.current?.focus({ preventScroll: true }));
    window.scrollTo(0, 0);
  }

  function changeTab(nextTab) {
    setTab(nextTab);
    onTabChange?.(nextTab);
  }

  function toggleList(key, targetId) {
    if (key === "done" && !prog.done.includes(targetId)) recordStudy(userKey);
    setProg((prev) => {
      const has = prev[key].includes(targetId);
      const nextList = has
        ? prev[key].filter((x) => x !== targetId)
        : [...prev[key], targetId];
      const next = { ...prev, [key]: nextList };
      saveProgress(next);
      return next;
    });
  }

  function setAnswer(lessonId, choice) {
    if (choice != null) recordStudy(userKey, { ["python:" + lessonId]: choice === pythonLessons[lessonId].q[1] });
    setProg((prev) => {
      const nextAnswers = { ...prev.answers };
      if (choice === undefined) delete nextAnswers[lessonId];
      else nextAnswers[lessonId] = choice;
      const next = { ...prev, answers: nextAnswers };
      saveProgress(next);
      return next;
    });
  }

  function askNivo(question, review = false) {
    window.dispatchEvent(
      new CustomEvent("codnivo:ask-nivo", { detail: { question, review } }),
    );
  }

  const filteredModules = pythonModules
    .map((m) => ({
      ...m,
      visibleItems: search.trim()
        ? m.items.filter(
            (item) =>
              item.title.toLowerCase().includes(search.toLowerCase()) ||
              item.heading.toLowerCase().includes(search.toLowerCase()),
          )
        : m.items,
    }))
    .filter((m) => m.visibleItems.length > 0);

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
        aria-label="Python 3 course modules"
        className={drawer ? "visible" : ""}
      >
        <div className="progress">
          <h2>
            Python 3 Course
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
            {prog.done.length} of {pythonLessons.length} lessons complete
            <span className="grow" />
            <span>{percent}%</span>
          </div>
          <div
            className="meter"
            role="progressbar"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div style={{ transform: "scaleX(" + percent / 100 + ")" }} />
          </div>
          <input
            type="search"
            className="pySearch"
            placeholder="Search 77 lessons…"
            aria-label="Search Python lessons"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="modules">
          {filteredModules.map((m) => {
            const expanded = search.trim() ? true : openMod === m.index;
            return (
              <div className="module" key={m.index}>
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setOpenMod(expanded ? -1 : m.index)}
                >
                  <span>
                    {String(m.index + 1).padStart(2, "0")} · {m.name}
                  </span>
                  <ChevronDown
                    aria-hidden="true"
                    className={expanded ? "rot" : ""}
                  />
                </button>
                {expanded && (
                  <div className="lessons">
                    {m.visibleItems.map((item) => {
                      const isDone = prog.done.includes(item.id);
                      const active = item.id === l.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          className={active ? "active" : ""}
                          aria-current={active ? "true" : undefined}
                          onClick={() => go(item.id, tab === "notes" ? "notes" : "lesson")}
                        >
                          {isDone ? (
                            <Check className="done" aria-hidden="true" />
                          ) : (
                            <Circle aria-hidden="true" />
                          )}
                          <span>
                            {item.project && (
                              <Star className="pyStarIcon" aria-label="Project" />
                            )}
                            {pad(item.id)} · {item.title}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="asideFoot">
          <a href="/syllabus/python">Python syllabus</a> ·{" "}
          <a
            href="https://docs.python.org/3/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Python 3 Docs <ExternalLink aria-hidden="true" />
          </a>
        </div>
      </aside>

      {!drawer && <Tutor key={"python-" + l.id} lesson={l} tab={tab} track="python" go={go} />}
      <Celebration
        open={celebrate}
        courseName="Python 3 (Beginner to Advanced)"
        userName={userName}
        accent="python"
        stats={[
          [`${pythonModules.length} / ${pythonModules.length}`, "Modules"],
          [`${pythonLessons.length} / ${pythonLessons.length}`, "Lessons"],
          [`${pythonProjectsCount}`, "Projects"],
        ]}
        onClose={() => setCelebrate(false)}
        onExplore={() => {
          setCelebrate(false);
          onExploreCourses?.();
        }}
      />

      <article key={"python-article-" + l.id + "-" + tab}>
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
            aria-label="Python module sections"
          >
            {[
              ["lesson", BookOpen, "Lesson"],
              ["notes", FileText, "Notes"],
              ["quiz", GraduationCap, "Quiz"],
            ].map(([k, Icon, text]) => (
              <button
                key={k}
                type="button"
                aria-pressed={tab === k}
                onClick={() => changeTab(k)}
              >
                <Icon aria-hidden="true" />
                {text}
              </button>
            ))}
          </div>
          <div className="grow" />
          <button
            className={prog.saved.includes(l.id) ? "bookmarked" : ""}
            title={
              prog.saved.includes(l.id) ? "Remove bookmark" : "Bookmark lesson"
            }
            aria-label={
              prog.saved.includes(l.id) ? "Remove bookmark" : "Bookmark lesson"
            }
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
            onClick={() =>
              l.id === pythonLessons.length - 1
                ? onExploreCourses?.()
                : go(l.id + 1, tab === "notes" ? "notes" : "lesson")
            }
          >
            <ChevronRight aria-hidden="true" />
          </button>
        </div>

        {tab === "notes" ? (
          <StudyNotes
            track="python"
            moduleIndex={mIdx}
            modules={pythonModules}
            lesson={l}
            go={go}
            note={note}
          />
        ) : tab === "quiz" ? (
          <PythonQuiz
            lesson={l}
            choice={prog.answers[l.id]}
            onChoice={(choice) => setAnswer(l.id, choice)}
          />
        ) : (
          <>
            <div className="hero pythonHero">
              <div>
                <strong>
                  {pythonStages[mod.stage][0]} · Module {String(mIdx + 1).padStart(2, "0")}
                  {l.project ? " · ⭐ Project" : ""}
                </strong>
                <h1 ref={headingRef} tabIndex={-1}>
                  {l.title}
                </h1>
                <p>{l.heading}</p>
                {l.video && (
                  <a
                    className="pyVideoPill"
                    href={l.video.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Play aria-hidden="true" />
                    Video timestamp · {l.video.label}
                    <ExternalLink aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>

            <ModuleCheck lesson={l} track="python" modules={pythonModules} index={mIdx} go={go} />
            <section className="walkthrough">
              <p>{l.plain}</p>
            </section>

            <section className="keywords" aria-label="Key terms">
              <dl>
                {Object.entries(l.keywords).map(([term, meaning]) => (
                  <div key={term}>
                    <dt>{term}</dt>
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

            <PythonLab key={"py-" + l.id} lesson={l} onCodeChange={setLiveCode} />

            <section
              className="arduinoExplain"
              aria-labelledby="py-explain-heading"
            >
              <div className="arduinoExplainHead">
                <h3 id="py-explain-heading">
                  <MessageSquareText aria-hidden="true" />
                  Code explained in simple words
                </h3>
                <button
                  type="button"
                  className="arduinoExplainAiBtn"
                  onClick={() =>
                    askNivo(
                      "Explain this Python code step by step and show what to try next.",
                      true,
                    )
                  }
                >
                  <Sparkles aria-hidden="true" />
                  Ask Nivo AI
                </button>
              </div>
              {explained.length > 0 && (
                <ul className="arduinoExplainList">
                  {explained.map((step, idx) => (
                    <li key={idx}>
                      <span className="arduinoExplainLine">L{step.line}</span>
                      <div>
                        <code className="arduinoExplainCode">{step.code}</code>
                        <span>{step.why}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {l.exercise && (
              <div className="challenge">
                <Lightbulb aria-hidden="true" />
                <div>
                  <b>Try this challenge</b>
                  <p>{l.exercise}</p>
                </div>
              </div>
            )}

            <PythonQuiz
              lesson={l}
              choice={prog.answers[l.id]}
              onChoice={(choice) => setAnswer(l.id, choice)}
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
            onClick={() =>
              l.id === pythonLessons.length - 1
                ? onExploreCourses?.()
                : go(l.id + 1)
            }
          >
            {l.id === pythonLessons.length - 1
              ? "Explore courses"
              : "Next lesson"}{" "}
            <ArrowRight aria-hidden="true" />
          </button>
        </div>
        <IndustryTrack trackId="python" />
      </article>
    </main>
  );
}
