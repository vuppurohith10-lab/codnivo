import React from "react";
import { ChevronDown, Route, ArrowRight, ArrowLeft } from "lucide-react";
import { modulePractice } from "../data/module-practice.js";
import { investigations } from "../data/module-checks.js";

export default function ModuleCheck({ lesson, track, modules, index, go }) {
  const [goal, question, why] = investigations[track][index];
  const [concept, fieldTest] = modulePractice[track][index];
  const first = (m) => m.ids?.[0] ?? m.items[0].id;
  const prev = modules[index - 1],
    next = modules[index + 1];
  return (
    <details className="moduleCheck" key={track + index}>
      <summary>
        <Route aria-hidden="true" />
        <span>
          <small>
            Module challenge · {index + 1} of {modules.length}
          </small>
          {goal}
        </span>
        <ChevronDown aria-hidden="true" />
      </summary>
      <div>
        <strong>Start here</strong>
        <p>{concept}</p>
        <strong>Try it · {lesson.title}</strong>
        <p>{lesson.exercise}</p>
        <strong>Predict the result</strong>
        <p>{question}</p>
        <details>
          <summary>Show reasoning</summary>
          <p>{why}</p>
        </details>
        <strong>Field test</strong>
        <p>{fieldTest}</p>
        <div className="moduleSteps">
          {lesson.id !== first(modules[index]) && (
            <button type="button" onClick={() => go(first(modules[index]))}>
              Start module · {modules[index].items[0].title}
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              window.dispatchEvent(
                new CustomEvent("codnivo:ask-nivo", {
                  detail: {
                    question: "Give me an industry challenge for this module",
                  },
                }),
              )
            }
          >
            Ask Nivo about this test
          </button>
          {prev && (
            <button type="button" onClick={() => go(first(prev))}>
              <ArrowLeft /> Review {prev.name}
            </button>
          )}
          {next && (
            <button type="button" onClick={() => go(first(next))}>
              Explore {next.name} <ArrowRight />
            </button>
          )}
        </div>
      </div>
    </details>
  );
}
