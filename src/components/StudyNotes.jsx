import { ByteLab, DividerLab } from "./EmbeddedTools.jsx";
import React from "react";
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
  moduleName,
  note,
  onAskAi,
}) {
  if (!note) return null;
  const label =
    track === "stm32"
      ? "STM32 Nucleo-F401RE"
      : track === "java"
        ? "Java 21"
        : track === "git"
          ? "Git & GitHub"
          : track === "rpi"
            ? "Raspberry Pi 4"
            : track === "python"
              ? "Python 3"
              : track === "pico"
                ? "Raspberry Pi Pico"
                : track === "esp32"
                  ? "ESP32 DevKit V1"
                  : track === "arduino"
                    ? "Arduino Uno R3"
                    : "C17 Programming";
  const pad = (n) => String(n + 1).padStart(2, "0");

  return (
    <section
      className="studyNotes"
      aria-labelledby="study-notes-heading"
    >
      <div className="notesHero">
        <div>
          <strong>
            {label.toUpperCase()} · MODULE {pad(moduleIndex)} · SIMPLE NOTES
          </strong>
          <h1 id="study-notes-heading">{moduleName}</h1>
          <p>{note.summary}</p>
        </div>
        {onAskAi && (
          <div className="notesAiActions" style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <button
              type="button"
              className="notesAskBtn"
              onClick={() =>
                onAskAi(
                  `Summarize ${moduleName} (${label}) in simple words with one quick example.`,
                )
              }
            >
              <Sparkles aria-hidden="true" />
              Summarize with AI
            </button>
            <button
              type="button"
              className="notesAskBtn"
              onClick={() =>
                onAskAi(`Common mistakes to avoid in ${moduleName} (${label})`)
              }
            >
              <AlertTriangle aria-hidden="true" />
              Common mistakes
            </button>
          </div>
        )}
      </div>

      <div className="notesGrid">
        <div className="notesCard">
          <h2>
            <CheckCircle2 aria-hidden="true" />
            Key ideas in simple words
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

      {note.practice && (
        <section className="notesCard syntaxCard notesPractice">
          <h2><BookOpen aria-hidden="true" />{note.practice.title}</h2>
          <p>{note.practice.question}</p>
          {note.practice.code && <pre><code>{note.practice.code}</code></pre>}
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
            Quick cheat sheet
          </h2>
          <pre>
            <code>{note.syntax}</code>
          </pre>
        </div>
      )}

      <div className="notesSources">
        <h3>
          <BookOpen aria-hidden="true" />
          Verified trusted sources
        </h3>
        <div className="sourcePills">
          {note.sources.map(([name, url]) => (
            <a
              key={url}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {name}
              <ExternalLink aria-hidden="true" />
            </a>
          ))}
        </div>
        <small>
          Notes are simplified from official references above for fast learning.
        </small>
      </div>
    </section>
  );
}
