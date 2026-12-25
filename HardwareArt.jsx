import React from "react";

// Decorative package artwork. The workbench provides the interactive pin map.
export function Chip({ label }) {
  return (
    <svg className="chipArt" viewBox="0 0 300 230" aria-hidden="true">
      <g transform="translate(150 116) scale(1 .74) rotate(-32)">
        <rect
          x="-88"
          y="-76"
          width="176"
          height="176"
          rx="18"
          fill="#071127"
          opacity=".55"
        />
        {[0, 90, 180, 270].map((angle) => (
          <g key={angle} transform={"rotate(" + angle + ")"}>
            {Array.from({ length: 12 }, (_, i) => (
              <g key={i} transform={"translate(" + (i * 11 - 61) + " 0)"}>
                <path
                  d="M0 -75v-25l-8 -8v-60"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  opacity=".48"
                  fill="none"
                />
                <rect
                  x="-3.5"
                  y="-91"
                  width="7"
                  height="24"
                  rx="1"
                  fill="#98bad6"
                />
                <path d="M-3 -87h6m-6 11h6" stroke="#fff" strokeWidth="3" />
              </g>
            ))}
          </g>
        ))}
        <rect
          x="-74"
          y="-74"
          width="148"
          height="148"
          rx="8"
          fill="#091531"
          stroke="#8195ba"
          strokeWidth="2"
        />
        <rect
          x="-71"
          y="-77"
          width="142"
          height="142"
          rx="7"
          fill="#203156"
          stroke="currentColor"
          strokeWidth="2"
        />
        <rect x="-62" y="-68" width="124" height="124" rx="6" fill="#132343" />
        <circle cx="-51" cy="-56" r="4" fill="currentColor" />
        <text
          y="0"
          fill="white"
          fontSize={label.length > 6 ? 17 : 23}
          fontWeight="650"
          textAnchor="middle"
        >
          {label}
        </text>
        <path d="M-29 16h58m-58 7h35" stroke="currentColor" strokeWidth="3" />
      </g>
    </svg>
  );
}
