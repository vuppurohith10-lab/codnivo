import { advice, diagnostic, percentage } from "../courses/c/feedback.js";
import React, { useState, useRef, useEffect } from "react";
import {
  ArrowRight,
  Check,
  GraduationCap,
  CodeXml,
  RotateCcw,
  ExternalLink,
} from "lucide-react";
import { assessments, score } from "../courses/c/assessments.js";

function Quiz({ quiz, answers, onSubmit }) {
  const [draft, setDraft] = useState(null);
  const submitted = !!answers && !draft;
  const chosen = draft ?? answers ?? [];
  const ready = quiz.every((_, i) => Number.isInteger(chosen[i]));
  return (
    <section className="quiz">
      <h2>
        <GraduationCap />
        Module quiz
      </h2>
      <p>
        Choose one answer for each question. Each correct answer earns one
        point.
      </p>
      {quiz.map((q, i) => (
        <div key={i} className="practice">
          <h3 id={"q" + i}>
            {i + 1}. {q.question}
          </h3>
          {q.example && (
            <details className="sample">
              <summary>View example code</summary>
              <pre className="shell">{q.example}</pre>
            </details>
          )}
          <div className="answers" role="group" aria-labelledby={"q" + i}>
            {q.options.map((option, j) => {
              const selected = chosen[i] === j,
                correct = option === q.answer;
              return (
                <button
                  key={j}
                  aria-pressed={selected}
                  disabled={submitted}
                  className={
                    submitted
                      ? correct
                        ? "right"
                        : selected
                          ? "wrong"
                          : ""
                      : selected
                        ? "chosen"
                        : ""
                  }
                  onClick={() => {
                    setDraft((previous) => {
                      const copy = [...(previous ?? [])];
                      copy[i] = j;
                      return copy;
                    });
                  }}
                >
                  <span>{submitted && correct ? <Check /> : "ABC"[j]}</span>
                  {option}
                </button>
              );
            })}
          </div>
          {submitted && (
            <>
              <p>
                <b>
                  {q.options[answers[i]] === q.answer
                    ? "Correct!"
                    : "Correct answer — " + q.answer + "."}
                </b>{" "}
                {q.why}
              </p>
              <a
                className="reference"
                href={q.source[1]}
                target="_blank"
                rel="noopener noreferrer"
              >
                {q.source[0]}
                <ExternalLink aria-hidden="true" />
              </a>
            </>
          )}
        </div>
      ))}
      {submitted ? (
        <div className="reviewRow" role="status">
          <b>
            Quiz score ·{" "}
            {quiz.filter((q, i) => q.options[answers[i]] === q.answer).length}/4
          </b>
          <button className="complete" onClick={() => setDraft([])}>
            <RotateCcw />
            Retry quiz
          </button>
        </div>
      ) : (
        <div className="reviewRow">
          <span>{chosen.filter(Number.isInteger).length} of 4 answered</span>
          <div className="exampleLinks">
            {draft && answers && (
              <button className="complete" onClick={() => setDraft(null)}>
                Cancel
              </button>
            )}
            <button
              className="orange"
              disabled={!ready}
              onClick={() => {
                onSubmit(chosen);
                setDraft(null);
              }}
            >
              Submit quiz
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

function CodingTask({ task, best, submit, Editor }) {
  const [attempt, setAttempt] = useState(null);
  function result(tests) {
    const count = tests.filter((r) => r.ok).length;
    setAttempt({ tests, count, tip: advice(task, tests) });
    submit(count);
  }
  const board = useRef(null);
  useEffect(() => {
    if (
      attempt &&
      board.current &&
      board.current.getBoundingClientRect().top > window.innerHeight - 190
    ) {
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      board.current.scrollIntoView({
        block: "nearest",
        behavior: reduced ? "auto" : "smooth",
      });
    }
  }, [attempt]);
  const current = attempt?.count;
  return (
    <>
      <p className="problem">{task.prompt}</p>
      <div className="ioExample">
        <span>
          Example input<samp>{task.tests[0].input}</samp>
        </span>
        <ArrowRight />
        <span>
          Expected output<samp>{task.tests[0].output}</samp>
        </span>
      </div>
      <Editor
        lesson={task}
        onEdit={() => setAttempt(null)}
        onGrade={result}
        onError={(message) =>
          setAttempt({
            count: message === "download" ? null : 0,
            tip: diagnostic(message),
          })
        }
      />
      <section
        ref={board}
        className="scoreboard"
        aria-label="Scoreboard"
        aria-live="polite"
      >
        <div className="boardRow">
          <h2>Scoreboard</h2>
          <span>Best {percentage(best, 3)}%</span>
        </div>
        <div className="boardRow">
          <b className="percent">
            {current == null ? "—" : percentage(current, 3) + "%"}
          </b>
          <div className="grow">
            <div className="meter">
              <div style={{ width: percentage(current ?? 0, 3) + "%" }} />
            </div>
            <small>
              {current == null
                ? "Check code to see the percentage of tests passed"
                : current + " of 3 tests passed"}
            </small>
          </div>
        </div>
        {attempt && (
          <p className="tip" role="status">
            {attempt.tip}
          </p>
        )}
        {attempt?.tests && (
          <div className="cases">
            {attempt.tests.map((r, i) => (
              <div key={i}>
                <b className={r.ok ? "pass" : "fail"}>
                  {r.ok ? "Passed" : "Failed"}
                </b>
                <span>
                  Input<samp>{task.tests[i].input}</samp>
                </span>
                <span>
                  Expected<samp>{task.tests[i].output}</samp>
                </span>
                <span>
                  Your output<samp>{r.output || "(empty)"}</samp>
                </span>
              </div>
            ))}
          </div>
        )}
        {(attempt || best > 0) && (
          <details className="sample">
            <summary>Solution and explanation</summary>
            <p>{task.why}</p>
            <pre className="shell">{task.solution}</pre>
          </details>
        )}
      </section>
    </>
  );
}
export default function Review({
  id,
  tab,
  number,
  record,
  save,
  missing,
  go,
  select,
  next,
  Editor,
}) {
  const { name, quiz, tasks } = assessments[id];
  const { correct, coding, total, complete } = score(id, record);
  const [index, setIndex] = useState(
    record.passed?.[0] === 3 && record.passed?.[1] !== 3 ? 1 : 0,
  );
  const task = tasks[index];
  return (
    <div className="review">
      {tab === "quiz" ? (
        <>
          <div className="reviewHead">
            <div>
              <strong>MODULE {number}</strong>
              <h1>{name}</h1>
              <span>
                Quiz {correct}/4 · Coding {coding}/6
              </span>
            </div>
            <b aria-label="Module score">{total}/10</b>
          </div>
          <p className="reviewNote">
            Each correct answer earns one point. Submit the quiz and pass all
            six tests in Coding to finish the assessment. Retries are allowed.
          </p>
          <Quiz
            quiz={quiz}
            answers={record.answers}
            onSubmit={(answers) => save({ answers })}
          />
          <button className="orange" onClick={() => select("coding")}>
            Open coding practice <ArrowRight />
          </button>
        </>
      ) : (
        <section className="codingTask">
          <div className="reviewRow">
            <strong>
              MODULE {number} · {name}
            </strong>
            <div
              className="taskSwitch"
              role="group"
              aria-label="Coding questions"
            >
              {tasks.map((t, i) => (
                <button
                  key={i}
                  aria-pressed={index === i}
                  onClick={() => setIndex(i)}
                >
                  Question {i + 1}
                  {record.passed?.[i] === 3 && <Check />}
                </button>
              ))}
            </div>
          </div>
          <h1>{task.title}</h1>
          <CodingTask
            key={task.id}
            task={task}
            best={record.passed?.[index] ?? 0}
            submit={(points) => save({ index, points })}
            Editor={Editor}
          />
          <div className="reviewRow codingNav">
            <span>
              Module coding · {percentage(coding, 6)}% · {coding}/6 best
            </span>
            {record.passed?.[index] === 3 &&
            record.passed?.[1 - index] !== 3 ? (
              <button className="orange" onClick={() => setIndex(1 - index)}>
                Next question <ArrowRight />
              </button>
            ) : coding === 6 && !record.answers ? (
              <button className="complete" onClick={() => select("quiz")}>
                Take quiz
              </button>
            ) : complete && missing.length ? (
              <button className="complete" onClick={() => go(missing[0].id)}>
                Finish lessons ({missing.length})
              </button>
            ) : complete && next !== undefined ? (
              <button className="orange" onClick={() => go(next)}>
                Next module <ArrowRight />
              </button>
            ) : complete ? (
              <b>Module complete</b>
            ) : null}
          </div>
        </section>
      )}
    </div>
  );
}
