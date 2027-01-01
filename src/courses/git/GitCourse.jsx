import ModuleCheck from "../../components/ModuleCheck.jsx";
import IndustryTrack from "../../components/IndustryTrack.jsx";
import React, { useEffect, useState } from "react";
import {
  BookOpen,
  FileText,
  GraduationCap,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Circle,
  Check,
  Clock3,
  ExternalLink,
  PanelLeft,
  X,
} from "lucide-react";
import { gitStages, gitModules, gitLessons } from "./git-course.js";
import GitLab from "./GitLab.jsx";
import StudyNotes from "../../components/StudyNotes.jsx";
import Celebration from "../../components/Celebration.jsx";
import { gitModuleNotes } from "../../data/technical-notes.js";
import Tutor from "../../ai/Tutor.jsx";
import { recordStudy } from "../../data/study.js";
import "../../styles/git.css";

const KEY = "codnivo_git_progress";

function readProgress() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "null");
    const ok = (n) => Number.isInteger(n) && !!gitLessons[n];
    return {
      current: ok(raw?.current) ? raw.current : 0,
      done: Array.isArray(raw?.done) ? [...new Set(raw.done.filter(ok))] : [],
      saved: Array.isArray(raw?.saved) ? [...new Set(raw.saved.filter(ok))] : [],
      answers: raw?.answers && typeof raw.answers === "object" ? raw.answers : {},
    };
  } catch {
    return { current: 0, done: [], saved: [], answers: {} };
  }
}

export default function GitCourse({ initialLesson = 0, initialTab = "lesson", onRoute, onProgress, learnerKey = "guest", learnerName = "", isGuest = true }) {
  const [prog, setProg] = useState(readProgress);
  const [id, setId] = useState(gitLessons[initialLesson] ? initialLesson : prog.current);
  const [tab, setTab] = useState(initialTab);
  const [openMod, setOpenMod] = useState(() => gitModules.findIndex((m) => m.ids.includes(initialLesson)) || 0);
  const [sidebar, setSidebar] = useState(() => !matchMedia("(max-width: 900px)").matches);
  const [celebrate, setCelebrate] = useState(false);

  const lesson = gitLessons[id] || gitLessons[0];
  const modIndex = gitModules.findIndex((m) => m.ids.includes(id));

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify({ ...prog, current: id })); } catch {}
    onProgress?.({ ...prog, current: id });
  }, [prog, id]);
  useEffect(() => { onRoute?.(id, tab); }, [id, tab]);

  function openLesson(nextId, nextTab = "lesson") {
    if (matchMedia("(max-width: 900px)").matches) setSidebar(false);
    setId(nextId);
    setTab(nextTab);
    setOpenMod(gitModules.findIndex((m) => m.ids.includes(nextId)));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function markDone() {
    if (prog.done.includes(id)) return;
    const nextDone = [...prog.done, id];
    setProg((p) => ({ ...p, done: nextDone }));
    recordStudy(learnerKey);
    if (nextDone.length === gitLessons.length) setCelebrate(true);
  }

  function toggleSave() {
    setProg((p) => ({
      ...p,
      saved: p.saved.includes(id) ? p.saved.filter((x) => x !== id) : [...p.saved, id],
    }));
  }

  const pct = Math.round((prog.done.length / gitLessons.length) * 100);
  const answer = prog.answers[id];

  return (
    <div className={"courseShell" + (sidebar ? "" : " compact")}>
      <aside className="courseSide" aria-label="Git & GitHub syllabus">
        <div className="sideTop">
          <div>
            <h2>Git &amp; GitHub</h2>
            <p>{prog.done.length} of {gitLessons.length} lessons · {pct}%</p>
          </div>
          <button type="button" className="iconBtn" aria-label="Close sidebar" onClick={() => setSidebar(false)}><X /></button>
        </div>
        <div className="progressBar"><div style={{ transform: `scaleX(${pct / 100})` }} /></div>
        {gitStages.map(([stageTitle], sIdx) => (
          <div key={stageTitle} className="stageBlock">
            <div className="stageLabel">Stage {sIdx + 1} · {stageTitle}</div>
            {gitModules.filter((m) => m.stage === sIdx).map((mod) => (
              <div key={mod.index} className="mod">
                <button
                  type="button"
                  className="modHead"
                  aria-expanded={openMod === mod.index}
                  onClick={() => setOpenMod(openMod === mod.index ? -1 : mod.index)}
                >
                  <span>{String(mod.index + 1).padStart(2, "0")}</span>
                  <strong>{mod.name}</strong>
                  <ChevronDown aria-hidden="true" />
                </button>
                {openMod === mod.index && (
                  <div className="modList">
                    {mod.items.map((item) => (
                      <a
                        key={item.id}
                        href={`?page=git&lesson=${item.id}${tab === "notes" ? "&tab=notes" : ""}`}
                        className={item.id === id ? "active" : ""}
                        onClick={(e) => { e.preventDefault(); openLesson(item.id, tab === "notes" ? "notes" : "lesson"); }}
                      >
                        {prog.done.includes(item.id) ? <Check aria-hidden="true" /> : <Circle aria-hidden="true" />}
                        <span>{item.title}</span>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        ))}
      </aside>

      <main className="courseMain">
        <div className="courseCrumb">
          {!sidebar && (
            <button type="button" className="iconBtn" aria-label="Open sidebar" onClick={() => setSidebar(true)}><PanelLeft /></button>
          )}
          <div className="moduleTabs" role="tablist">
            {[
              ["lesson", "Lesson", BookOpen],
              ["notes", "Notes", FileText],
              ["quiz", "Quiz", GraduationCap],
            ].map(([k, lbl, Icon]) => (
              <button key={k} type="button" role="tab" aria-pressed={tab === k} aria-selected={tab === k} onClick={() => setTab(k)}>
                <Icon aria-hidden="true" /> {lbl}
              </button>
            ))}
          </div>
          <div className="crumbTools">
            <button type="button" className="iconBtn" aria-label={prog.saved.includes(id) ? "Remove bookmark" : "Bookmark lesson"} onClick={toggleSave}>
              <Bookmark fill={prog.saved.includes(id) ? "currentColor" : "none"} />
            </button>
            <button type="button" className="iconBtn" disabled={id <= 0} aria-label="Previous lesson" onClick={() => openLesson(id - 1, tab === "notes" ? "notes" : "lesson")}><ChevronLeft /></button>
            <button type="button" className="iconBtn" disabled={id >= gitLessons.length - 1} aria-label="Next lesson" onClick={() => openLesson(id + 1, tab === "notes" ? "notes" : "lesson")}><ChevronRight /></button>
          </div>
        </div>

        <header className="hero gitHero">
          <div>
            <strong>MODULE {String(modIndex + 1).padStart(2, "0")} · LESSON {String(id + 1).padStart(2, "0")}</strong>
            <h1>{lesson.title}</h1>
            <div className="meta">
              <span><Clock3 aria-hidden="true" /> {lesson.time}</span>
              <a href={lesson.videoUrl} target="_blank" rel="noopener noreferrer">Watch timestamp <ExternalLink aria-hidden="true" /></a>
            </div>
          </div>
        </header>

        {tab === "notes" ? (
          <StudyNotes
            track="git"
            moduleIndex={Math.max(0, modIndex)}
            modules={gitModules}
            lesson={lesson}
            go={openLesson}
            note={gitModuleNotes[Math.max(0, modIndex)]}
          />
        ) : tab === "quiz" ? (
          <section className="quizCard">
            <h2>Quick check — {lesson.title}</h2>
            <p className="quizQ">{lesson.q[0]}</p>
            <div className="quizOpts">
              {[0, 1, 2].map(i => lesson.q[1 + ((i + id) % 3)]).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  className={
                    answer === opt ? (opt === lesson.q[1] ? "good" : "bad") : ""
                  }
                  onClick={() => {
                    setProg((p) => ({ ...p, answers: { ...p.answers, [id]: opt } }));
                    recordStudy(learnerKey, { ["git:" + id]: opt === lesson.q[1] });
                    if (opt === lesson.q[1]) markDone();
                  }}
                >
                  {opt}
                </button>
              ))}
            </div>
            {answer && (
              <p className="quizWhy" role="status">
                <strong>{answer === lesson.q[1] ? "Correct! " : `Correct answer: ${lesson.q[1]}. `}</strong>
                {lesson.q[4]}
              </p>
            )}
          </section>
        ) : (
          <>
            <ModuleCheck lesson={lesson} track="git" modules={gitModules} index={modIndex} go={openLesson} />
            <section className="lessonCopy">
              <h2>{lesson.detail}</h2>
              <p>{lesson.plain}</p>
              <p><strong>Try it</strong> · {lesson.exercise}</p>
              <details key={"case-"+id}><summary>Check your observation</summary><p>{lesson.verification}</p></details>
              <div className="kwBox">
                <h3>Important keywords</h3>
                <dl>
                  {Object.entries(lesson.keywords).map(([k, v]) => (
                    <div key={k}><dt><code>{k}</code></dt><dd>{v}</dd></div>
                  ))}
                </dl>
              </div>
            </section>

            <GitLab key={lesson.id} starter={lesson.code} title={`Git Lab · ${lesson.title}`} />

            <div className="lessonDoneBar">
              <button type="button" className="gitBtn primary" onClick={markDone}>
                <Check aria-hidden="true" /> {prog.done.includes(id) ? "Completed" : "Mark lesson complete"}
              </button>
              {id < gitLessons.length - 1 && (
                <button type="button" className="gitBtn ghost" onClick={() => openLesson(id + 1)}>
                  Next: {gitLessons[id + 1].title} <ChevronRight aria-hidden="true" />
                </button>
              )}
            </div>
          </>
        )}

        {celebrate && (
          <Celebration
            course="Git & GitHub"
            name={isGuest ? "" : learnerName}
            isGuest={isGuest}
            onClose={() => setCelebrate(false)}
          />
        )}
        <IndustryTrack trackId="git" />
        <Tutor key={lesson.id} track="git" lesson={lesson} tab={tab} />
      </main>
    </div>
  );
}
