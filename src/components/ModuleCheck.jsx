import React from "react";
import { ChevronDown, Route, ArrowRight, ArrowLeft } from "lucide-react";
import { investigations } from "../data/module-checks.js";

export default function ModuleCheck({ track, modules, index, go }) {
  const [goal, question, why] = investigations[track][index];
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
        <strong>Predict the result</strong>
        <p>{question}</p>
        <details>
          <summary>Show reasoning</summary>
          <p>{why}</p>
        </details>
        <div className="moduleSteps">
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
