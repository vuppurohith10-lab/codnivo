import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Check,
  ChevronRight,
  CircleCheck,
  Coffee,
  Flame,
  ListFilter,
  RotateCcw,
  Search,
  X,
  Zap,
} from "lucide-react";
import {
  catalog,
  filterLessons,
  paths,
  tracks,
} from "../data/learning-catalog.js";
import {
  dayNumber,
  practiceQueue,
  dueCount,
  readStudy,
  saveStudy,
  updateStudy,
  weekStats,
} from "../data/study.js";
import { industryTracks, TRACK_ORDER } from "../data/industry-mastery.js";
import "../styles/learning.css";

function loadCatalog(cProgress) {
  const progress = { c: cProgress };
  for (const [track] of tracks.slice(1)) {
    try {
      progress[track] = JSON.parse(
        localStorage.getItem("codnivo_" + track + "_progress"),
      );
    } catch {
      /* A missing local track starts at zero. */
    }
  }
  return catalog(progress);
}

function TrackFilter({ value, onChange, label }) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">All tracks</option>
      {tracks.map(([id, name]) => (
        <option key={id} value={id}>
          {name}
        </option>
      ))}
    </select>
  );
}

function Finder({ rows, initialTrack, onOpen }) {
  const [track, setTrack] = useState(
    history.state?.finder?.track ?? initialTrack,
  );
  const [status, setStatus] = useState(history.state?.finder?.status ?? "all");
  const [query, setQuery] = useState(history.state?.finder?.query ?? "");
  const [limit, setLimit] = useState(history.state?.finder?.limit ?? 15);
  function visit(row) {
    history.replaceState(
      { ...history.state, finder: { track, status, query, limit } },
      "",
    );
    onOpen(row);
  }
  const matches = filterLessons(rows, track, status, query);
  function reset() {
    setTrack("");
    setQuery("");
    setStatus("all");
    setLimit(15);
  }
  return (
    <section
      className="studyPanel lessonFinder"
      aria-labelledby="finderHeading"
    >
      <div className="studyHead">
        <h2 id="finderHeading">Find lessons</h2>
        <span role="status">
          {matches.length} of {rows.length} lessons and labs
        </span>
      </div>
      <div className="studyFilters">
        <label>
          <Search />
          <input
            type="search"
            value={query}
            aria-label="Search lessons and labs"
            placeholder="Search functions, sensors, TFT…"
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(15);
            }}
          />
        </label>
        <TrackFilter
          label="Filter by track"
          value={track}
          onChange={(v) => {
            setTrack(v);
            setLimit(15);
          }}
        />
        <select
          aria-label="Filter by progress"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setLimit(15);
          }}
        >
          <option value="all">All lessons</option>
          <option value="remaining">Unfinished</option>
          <option value="done">Completed</option>
          <option value="saved">Bookmarked</option>
        </select>
      </div>
      {matches.slice(0, limit).map((row) => (
        <button
          className="studyRow findRow"
          key={row.key}
          onClick={() => visit(row)}
        >
          <span title={row.topic}>{row.name}{row.topic && " · M" + (row.module + 1)}</span>
          <strong>{row.title}</strong>
          {row.saved && <Bookmark aria-label="Bookmarked" />}
          {row.done && (
            <CircleCheck className="studyOk" aria-label="Completed" />
          )}
          <ChevronRight />
        </button>
      ))}
      {!matches.length && (
        <p>No lessons match those filters. Try a different topic or track.</p>
      )}
      <div className="studyActions">
        {matches.length > limit && (
          <button
            className="studyPrimary"
            onClick={() => setLimit((n) => n + 15)}
          >
            Show more lessons
          </button>
        )}
        {(track || status !== "all" || query) && (
          <button className="studyLink" onClick={reset}>
            Clear filters
          </button>
        )}
      </div>
    </section>
  );
}

const weekdayLabel = new Intl.DateTimeFormat("en", {
  weekday: "long", month: "long", day: "numeric", timeZone: "UTC",
});

function Week({ data, today, update }) {
  const { week, count, streak, reached } = weekStats(data, today);
  return (
    <section className="studyPanel studyWeek" aria-labelledby="weekHeading">
      <div className="studyHead">
        <h2 id="weekHeading">This week</h2>
        <select
          aria-label="Weekly study goal"
          value={data.goal}
          onChange={(e) => update({ ...data, goal: Number(e.target.value) })}
        >
          {[1, 2, 3, 4, 5, 6, 7].map((n) => (
            <option value={n} key={n}>
              Goal · {n} {n === 1 ? "day" : "days"}
            </option>
          ))}
        </select>
      </div>
      <div className="weekNumbers">
        <strong>
          {count}{" "}
          <small>
            / {data.goal} {data.goal === 1 ? "day" : "days"}
          </small>
        </strong>
        <span>
          <Flame />
          {streak} day streak
        </span>
      </div>
      <ol className="studyDays">
        {week.map(({ day, studied }, i) => {
          const date = new Date(day * 86400000);
          const label = weekdayLabel.format(date);
          return (
            <li
              key={day}
              aria-current={day === today ? "date" : undefined}
              aria-label={label + (studied ? ", studied" : "")}
              className={studied ? "studied" : ""}
            >
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i]}
              <span>{studied ? <Check /> : date.getUTCDate()}</span>
            </li>
          );
        })}
      </ol>
      <p>
        {reached
          ? "Weekly goal reached. Keep your streak going."
          : "Complete a lesson or answer a question to count today."}
      </p>
    </section>
  );
}

function GuidedPath({ rows, data, update, onOpen }) {
  const path = paths.find((p) => p.id === data.path) ?? paths[0];
  const steps = path.steps.map((key) => rows.find((row) => row.key === key));
  const next = steps.find((row) => !row.done);
  const complete = steps.filter((row) => row.done).length;
  return (
    <section className="studyPanel pathPanel" aria-labelledby="pathHeading">
      <div className="studyHead">
        <h2 id="pathHeading">Learning path</h2>
        <span>
          {complete} of {steps.length} complete
        </span>
      </div>
      <select
        aria-label="Choose a learning path"
        value={path.id}
        onChange={(e) => update({ ...data, path: e.target.value })}
      >
        {paths.map((p) => (
          <option key={p.id} value={p.id}>
            {p.title}
          </option>
        ))}
      </select>
      <p>{path.goal}</p>
      <ol className="studySteps">
        {steps.map((row, i) => (
          <li key={row.key}>
            <button
              className="studyRow"
              aria-current={row === next ? "step" : undefined}
              onClick={() => onOpen(row)}
            >
              <span className={"stepNumber" + (row.done ? " finished" : "")}>
                {row.done ? <Check aria-label="Completed" /> : i + 1}
              </span>
              <span>
                <small>{row.name}</small>
                <strong>{row.title}</strong>
              </span>
              {row === next && <b>Next</b>}
              <ChevronRight />
            </button>
          </li>
        ))}
      </ol>
      {!next && (
        <p role="status" className="studyOk">
          Path complete. Choose another path above.
        </p>
      )}
    </section>
  );
}

function TrackProgress({ rows, onFind }) {
  return (
    <section className="studyPanel" aria-labelledby="progressHeading">
      <div className="studyHead">
        <h2 id="progressHeading">Track progress</h2>
        <button className="studyLink" onClick={() => onFind("")}>
          <ListFilter />
          Find lessons
        </button>
      </div>
      {tracks.map(([id, name, lessons]) => {
        const completed = rows.filter((r) => r.track === id && r.done).length;
        return (
          <button
            className="studyRow trackProgress"
            key={id}
            onClick={() => onFind(id)}
          >
            <span>
              <strong>{name}</strong>
              <small>
                {completed} / {lessons.length}
              </small>
            </span>
            <span className="studyMeter">
              <i
                style={{
                  transform: "scaleX(" + completed / lessons.length + ")",
                }}
              />
            </span>
            <ArrowUpRight />
          </button>
        );
      })}
    </section>
  );
}

function PracticeArt() {
  return (
    <svg
      className="practiceArt"
      aria-hidden="true"
      viewBox="0 0 175 160"
      fill="none"
    >
      <circle
        cx="94"
        cy="83"
        r="71"
        stroke="#8cc9ff"
        strokeOpacity=".32"
        strokeDasharray="3 6"
      />
      <g transform="rotate(15 100 76)">
        <rect x="64" y="22" width="89" height="112" rx="11" fill="#619fff" />
        <rect
          x="60"
          y="19"
          width="89"
          height="112"
          rx="11"
          fill="#2275e7"
          stroke="#91caff"
        />
      </g>
      <g transform="rotate(-12 77 86)">
        <rect x="31" y="33" width="89" height="112" rx="11" fill="#96bfff" />
        <rect x="31" y="28" width="89" height="112" rx="11" fill="#f7fbff" />
        <path
          d="M45 48h38M45 56h56"
          stroke="#234dab"
          strokeWidth="5"
          strokeLinecap="round"
        />
        {[77, 96, 115].map((y) => (
          <g key={y}>
            <circle cx="48" cy={y} r="4" stroke="#4689eb" strokeWidth="2" />
            <path
              d={"M60 " + y + "h38"}
              stroke="#b1ccfa"
              strokeWidth="5"
              strokeLinecap="round"
            />
          </g>
        ))}
      </g>
      <circle cx="126" cy="118" r="24" fill="#0c448c" />
      <circle cx="126" cy="115" r="23" fill="#5de3ba" />
      <path
        d="m115 115 8 8 15-17"
        stroke="#12336a"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function shuffled(items) {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i--) {
    const n = Math.floor(Math.random() * (i + 1));
    [list[i], list[n]] = [list[n], list[i]];
  }
  return list;
}

function Session({ questions, onExit, onOpen, onAnswer }) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [round, setRound] = useState(questions);
  const heading = useRef();
  useEffect(() => {
    heading.current?.focus();
  }, [index, round]);
  const q = round[index];
  const missed = round.filter((item, i) => answers[i] !== item.answer);
  const choice = answers[index];
  const correct = choice === q?.answer;
  return (
    <section className="studyPanel studySession" aria-label="Practice session">
      <div className="studyHead">
        <h2 ref={heading} tabIndex={-1}>
          {q
            ? "Practice · " + (index + 1) + " of " + round.length
            : "Practice results"}
        </h2>
        <button className="studyLink" onClick={onExit}>
          <X />
          End practice
        </button>
      </div>
      {q ? (
        <>
          <span className="sessionTopic">
            {q.row.name} · {q.topic || q.row.title}
          </span>
          <h3>{q.question}</h3>
          {q.example && <pre>{q.example}</pre>}
          <div role="group" aria-label="Practice answers">
            {q.options.map((option, i) => (
              <button
                key={i}
                disabled={choice !== undefined}
                className={
                  "studyOption" +
                  (choice !== undefined && option === q.answer
                    ? " good"
                    : option === choice
                      ? " miss"
                      : "")
                }
                onClick={() => {
                  setAnswers([...answers, option]);
                  onAnswer(q.id, option === q.answer);
                }}
              >
                <b>{"ABCD"[i]}</b>
                {option}
              </button>
            ))}
          </div>
          <div role="status">
            {choice !== undefined && (
              <p>
                <strong>
                  {correct
                    ? "Correct. "
                    : "Correct answer — " + q.answer + ". "}
                </strong>
                {q.why}
              </p>
            )}
          </div>
          {choice !== undefined && (
            <div className="studyActions">
              <button
                className="studyPrimary"
                onClick={() => setIndex(index + 1)}
              >
                {index + 1 === round.length ? "View results" : "Next question"}
                <ArrowRight />
              </button>
              <button className="studyLink" onClick={() => onOpen(q.row)}>
                Review lesson
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          <h3>
            {round.length - missed.length} of {round.length} correct
          </h3>
          {missed.length ? (
            <>
              <p>Review these topics or try the missed questions again.</p>
              {missed.map((item) => (
                <button
                  className="studyRow"
                  key={item.id}
                  onClick={() => onOpen(item.row)}
                >
                  {item.question}
                  <ArrowUpRight />
                </button>
              ))}
              <button
                className="studyPrimary"
                onClick={() => {
                  setRound(
                    missed.map((q) => ({ ...q, options: shuffled(q.options) })),
                  );
                  setIndex(0);
                  setAnswers([]);
                }}
              >
                <RotateCcw />
                Retry missed questions
              </button>
            </>
          ) : (
            <p>
              All correct. These questions will return for review on a later
              day.
            </p>
          )}
          <button className="studyLink" onClick={onExit}>
            Back to my learning
          </button>
        </>
      )}
    </section>
  );
}

export default function LearningHub({
  view,
  learner,
  cProgress,
  initialTrack,
  onOpen,
  onFind,
  activeTrack,
}) {
  const [revision, refreshCatalog] = useState(0);
  const { rows, bank } = useMemo(() => loadCatalog(cProgress), [cProgress, revision]);
  const [data, setData] = useState(() => readStudy(learner));
  const [today, setToday] = useState(dayNumber);
  const [filter, setFilter] = useState("");
  const [session, setSession] = useState(null);
  const [saved, setSaved] = useState(true);
  useEffect(() => {
    const refresh = (event) => {
      if (event.key && !event.key.startsWith("codnivo:study:") && !event.key.endsWith("_progress")) return;
      if (!event.key || event.key.endsWith("_progress")) refreshCatalog(value => value + 1);
      setToday(dayNumber());
      setData(readStudy(learner));
    };
    const clock = setInterval(() => setToday(dayNumber()), 60000);
    window.addEventListener("storage", refresh);
    return () => {
      clearInterval(clock);
      window.removeEventListener("storage", refresh);
    };
  }, [learner]);
  function update(next) {
    setData(next);
    setSaved(saveStudy(learner, next));
  }
  const pool = useMemo(() => filter ? bank.filter(q => q.row.track === filter) : bank, [bank, filter]);
  const due = useMemo(() => {
    if (view === "find" || session) return 0;
    return dueCount(pool, data.reviews, today);
  }, [pool, data.reviews, today, view, session]);
  function start() {
    const ordered = shuffled(pool).sort(
      (a, b) =>
        Number(b.row.track === activeTrack) -
        Number(a.row.track === activeTrack),
    );
    const review = practiceQueue(ordered, data.reviews, today);
    setSession(
      review
        .slice(0, 5)
        .map(({ item }) => ({ ...item, options: shuffled(item.options) })),
    );
  }
  return (
    <div className="studyHub">
      {!saved && (
        <p role="alert">
          Browser storage is unavailable. New study activity may be lost on
          reload.
        </p>
      )}
      {view === "find" ? (
        <Finder {...{ rows, initialTrack, onOpen }} />
      ) : session ? (
        <Session
          questions={session}
          onExit={() => setSession(null)}
          onOpen={onOpen}
          onAnswer={(id, result) => update(updateStudy(data, { [id]: result }))}
        />
      ) : (
        <>
          <div className="studyGrid">
            <Week {...{ data, today, update }} />
            <section
              className="studyPanel studyPractice"
              aria-labelledby="practiceHeading"
            >
              <PracticeArt />
              <h2 id="practiceHeading">Personalized practice</h2>
              <p>
                {due
                  ? due +
                    (due === 1 ? " question is" : " questions are") +
                    " due for review."
                  : "Five questions, starting with your recent topics."}
              </p>
              <div className="studyActions">
                <TrackFilter
                  value={filter}
                  onChange={setFilter}
                  label="Practice track"
                />
                <button className="studyPrimary" onClick={start}>
                  <Zap />
                  Start practice
                </button>
              </div>
            </section>
            <GuidedPath {...{ rows, data, update, onOpen }} />
            <TrackProgress {...{ rows, onFind }} />
          </div>
          <section className="studyPanel industryOverview" aria-labelledby="masteryHeading">
            <div className="studyHead">
              <h2 id="masteryHeading">Scratch to Industry Mastery</h2>
              <span>Every track · 4 progression tiers</span>
            </div>
            <div className="masteryGrid">
              {TRACK_ORDER.map((id) => {
                const t = industryTracks[id];
                return (
                  <button
                    key={id}
                    type="button"
                    className="studyRow masteryRow"
                    onClick={() => onFind(id)}
                  >
                    <span>
                      <strong>{t.title}</strong>
                      <small>{t.standards.slice(0, 3).join(" · ")}</small>
                    </span>
                    <ArrowUpRight aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          </section>
          <section className="studyPanel studySupport" aria-label="Support Codnivo">
            <div className="supportCopy">
              <span className="supportBadge" aria-hidden="true">
                <Coffee />
              </span>
              <div>
                <h2>Keep Codnivo free for learners</h2>
                <p>
                  Enjoying the 3D Arduino, ESP32, Pico, STM32 &amp; Pi 4 labs? Buying a
                  coffee helps cover hosting and new lessons.
                </p>
              </div>
            </div>
            <a
              className="coffeeBtn"
              href="https://buymeacoffee.com/rohith2005"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Coffee aria-hidden="true" />
              Buy me a coffee
              <ArrowUpRight aria-hidden="true" />
            </a>
          </section>
          <p className="studyFoot">
            Study days, path selection and practice history are saved in this
            browser. Practice does not change course grades.
          </p>
        </>
      )}
    </div>
  );
}
