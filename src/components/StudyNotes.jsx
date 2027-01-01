import { ByteLab, DividerLab } from "./EmbeddedTools.jsx";
import React from "react";
import "../styles/study-notes.css";
import {
  FileText,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Sparkles,
  BookOpen,
} from "lucide-react";

export default function StudyNotes({
  track = "c",
  moduleIndex,
  modules,
  lesson,
  go,
  note,
}) {
  if (!note) return null;
  const label = {
    c: "C17 Programming",
    arduino: "Arduino Uno R3",
    esp32: "ESP32 DevKit V1",
    pico: "Raspberry Pi Pico",
    python: "Python 3",
    rpi: "Raspberry Pi 4",
    git: "Git & GitHub",
    java: "Java 21",
    stm32: "STM32 Nucleo-F401RE",
    os: "Operating Systems",
  }[track];
  const group = modules[moduleIndex];
  const { example } = note;
  const onAskAi = (question) =>
    window.dispatchEvent(
      new CustomEvent("codnivo:ask-nivo", { detail: { question } }),
    );
  const pad = (n) => String(n + 1).padStart(2, "0");

  return (
    <section className="studyNotes" aria-labelledby="study-notes-heading">
      <label className="noteJump">
        <span>
          Module {moduleIndex + 1} of {modules.length}
        </span>
        <select
          aria-label="Choose notes module"
          value={moduleIndex}
          onChange={(event) =>
            go(modules[Number(event.target.value)].items[0].id, "notes")
          }
        >
          {modules.map((mod, i) => (
            <option key={mod.name} value={i}>
              {pad(i)} · {mod.name}
            </option>
          ))}
        </select>
      </label>
      <div className="notesHero">
        <div>
          <strong>{label.toUpperCase()} · STUDY NOTES</strong>
          <h1 id="study-notes-heading">{group.name}</h1>
          <p>{note.summary}</p>
        </div>
        <div
          className="notesAiActions"
          style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}
        >
          <button
            type="button"
            className="notesAskBtn"
            onClick={() => onAskAi("Summarize these notes")}
          >
            <Sparkles aria-hidden="true" />
            Summarize with AI
          </button>
          <button
            type="button"
            className="notesAskBtn"
            onClick={() => onAskAi("Common mistakes to avoid")}
          >
            <AlertTriangle aria-hidden="true" />
            Common mistakes
          </button>
        </div>
      </div>

      <section className="notesCard noteWorked" key={track + moduleIndex}>
        <h2>
          <BookOpen aria-hidden="true" />
          Worked example
        </h2>
        <p>
          <strong>{example.scenario}</strong> {example.reasoning}
        </p>
        <div className="notePrediction">
          <h3>Check your understanding</h3>
          <p>{example.question}</p>
          <details>
            <summary>Reveal explanation</summary>
            <p>{example.answer}</p>
          </details>
        </div>
      </section>

      <div className="notesGrid">
        <div className="notesCard">
          <h2>
            <CheckCircle2 aria-hidden="true" />
            Key ideas
          </h2>
          <ul>
            {note.points.map((pt, i) => (
              <li key={i}>{pt}</li>
            ))}
          </ul>
        </div>

        <div className="notesCard warn">
          <h2>
            <AlertTriangle aria-hidden="true" />
            Common mistakes to avoid
          </h2>
          <ul>
            {note.watchOut.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </div>
      </div>

      <section className="notesCard noteLessons" key={track + "-" + lesson.id}>
        <h2>
          <FileText aria-hidden="true" />
          Lesson review
        </h2>
        {group.items.map((item) => {
          const current = item.id === (lesson.primary ?? lesson.id);
          const entry = current ? lesson : item;
          return (
            <details key={item.id} open={current}>
              <summary>
                {entry.title}
                {current && <small>Current</small>}
              </summary>
              <p>{entry.plain}</p>
              <p>
                <strong>Try it</strong> {entry.exercise}
              </p>
              <button type="button" onClick={() => go(entry.id, "lesson")}>
                Open lesson
              </button>
            </details>
          );
        })}
      </section>

      {note.practice && (
        <section className="notesCard syntaxCard notesPractice">
          <h2>
            <BookOpen aria-hidden="true" />
            {note.practice.title}
          </h2>
          <p>{note.practice.question}</p>
          {note.practice.code && (
            <pre>
              <code>{note.practice.code}</code>
            </pre>
          )}
          <details key={track + moduleIndex}>
            <summary>Check your answer</summary>
            <p>{note.practice.answer}</p>
          </details>
        </section>
      )}

      {note.tool === "bytes" && <ByteLab />}
      {note.tool === "divider" && <DividerLab />}
      {note.syntax && (
        <div className="notesCard syntaxCard">
          <h2>
            <FileText aria-hidden="true" />
            Quick reference
          </h2>
          <pre>
            <code>{note.syntax}</code>
          </pre>
        </div>
      )}

      <div className="notesSources">
        <h3>
          <BookOpen aria-hidden="true" />
          Further reading
        </h3>
        <div className="sourcePills">
          {note.sources.map(([name, url]) => (
            <a key={url} href={url} target="_blank" rel="noopener noreferrer">
              {name}
              <ExternalLink aria-hidden="true" />
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
