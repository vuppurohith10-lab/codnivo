import React, { useState } from "react";
import { Check, X, ExternalLink, RotateCcw } from "lucide-react";
import { questions } from "../courses/c/practice.js";

export default function Practice({ lesson }) {
  const { question, answer, options, why, source } = questions[lesson.id];
  const [choice, choose] = useState(null);
  const correct = choice === answer;
  return (
    <section className="practice" aria-labelledby="practice-heading">
      <h3 id="practice-heading">Try it yourself</h3>
      <p id="practice-question">{question}</p>
      <div className="answers" role="group" aria-labelledby="practice-question">
        {options.map((option, i) => {
          const selected = choice === option;
          return (
            <button
              key={option}
              aria-pressed={selected}
              className={selected ? (correct ? "right" : "wrong") : ""}
              onClick={() => choose(option)}
            >
              <span>{selected ? correct ? <Check /> : <X /> : "ABC"[i]}</span>
              {option}
            </button>
          );
        })}
      </div>
      <div role="status" aria-live="polite">
        {choice !== null && (
          <p className={correct ? "right" : "wrong"}>
            <b>{correct ? "Correct!" : "Try again."}</b>{" "}
            {correct
              ? why
              : "Choose another answer or check the reference below."}
          </p>
        )}
      </div>
      <div className="practiceLinks">
        <a href={source[1]} target="_blank" rel="noopener noreferrer">
          {source[0]} <ExternalLink />
        </a>
        {choice !== null && (
          <button onClick={() => choose(null)}>
            <RotateCcw />
            Reset
          </button>
        )}
      </div>
    </section>
  );
}
