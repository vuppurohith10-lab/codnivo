import React from "react";

// A pair of mirrored bus traces. Each signal follows the same route as its
// printed line, so the two stay aligned at any aspect ratio.
const paths = [
  "M0 24H105L153 72H224L252 100H340",
  "M0 82H72L110 120H340",
  "M0 184H115L159 140H340",
];
export default function Signals() {
  return (
    <svg
      aria-hidden="true"
      className="signals"
      viewBox="0 0 680 210"
      preserveAspectRatio="none"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
    >
      {[false, true].map((mirror) => (
        <g
          key={String(mirror)}
          transform={mirror ? "translate(680 210) rotate(180)" : undefined}
        >
          {paths.map((d) => (
            <g key={d}>
              <path d={d} opacity=".28" />
              <path d={d} pathLength="100" className="wave" />
            </g>
          ))}
          <circle cx="105" cy="24" r="4" />
          <circle cx="110" cy="120" r="4" />
          <circle cx="115" cy="184" r="4" />
        </g>
      ))}
    </svg>
  );
}
