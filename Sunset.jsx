import React from "react";

// A fixed seed keeps the skyline still while the form updates.
function landscape(seed) {
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const stars = Array.from({ length: 95 }, (_, i) => {
    const x = random() * 800,
      y = random() * 520;
    return i % 9 ? (
      <circle key={i} cx={x} cy={y} r={random() * 1.5 + 0.4} />
    ) : (
      <path
        key={i}
        className="spark"
        style={{ animationDelay: -random() * 4 + "s" }}
        d={`M${x} ${y}l1 6 5 1-5 1-1 6-1-6-5-1 5-1Z`}
      />
    );
  });
  function ridge(y, amplitude, color, trees) {
    let path = "M-20 1040";
    for (let x = -20; x <= 820; x += 4) {
      const height =
        Math.round(
          (y +
            amplitude *
              (Math.sin(x / 87 + y) * 0.23 -
                Math.abs(x - 400) / 340 +
                random() * 0.08 +
                Math.cos(x / 37) * 0.06)) /
            4,
        ) * 4;
      path += " H" + x + " V" + height;
      if (trees && random() > 0.48) {
        const h = Math.round(trees * (random() + 0.2));
        path += ` l${-h * 0.16} 0 ${h * 0.08} ${-h * 0.4} h${-h * 0.04} l${h * 0.12} ${-h * 0.6} l${h * 0.12} ${h * 0.6} h${-h * 0.04} l${h * 0.08} ${h * 0.4} h${-h * 0.16}`;
      }
    }
    return <path fill={color} d={path + "V1040Z"} />;
  }
  return (
    <svg
      className="sunset"
      aria-hidden="true"
      viewBox="0 0 800 1000"
      preserveAspectRatio="xMidYMax slice"
    >
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#17152d" />
          <stop offset=".32" stopColor="#483158" />
          <stop offset=".51" stopColor="#cc5b62" />
          <stop offset=".66" stopColor="#ff994f" />
          <stop offset=".78" stopColor="#ffcc76" />
        </linearGradient>
        <radialGradient id="halo">
          <stop stopColor="#ffed8b" />
          <stop offset=".42" stopColor="#ff8537" stopOpacity=".74" />
          <stop offset="1" stopColor="#ff6c41" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="sun" x2="0" y2="1">
          <stop stopColor="#fffdd4" />
          <stop offset="1" stopColor="#ffc060" />
        </linearGradient>
        <linearGradient id="desk" x2=".1" y2="1">
          <stop stopColor="#b0584d" />
          <stop offset=".45" stopColor="#57304a" />
          <stop offset="1" stopColor="#1b142c" />
        </linearGradient>
        <linearGradient id="case" x2=".4" y2="1">
          <stop stopColor="#fff1ba" />
          <stop offset=".55" stopColor="#ffbe80" />
          <stop offset="1" stopColor="#da7458" />
        </linearGradient>
        <radialGradient id="screen">
          <stop stopColor="#623045" />
          <stop offset="1" stopColor="#21182f" />
        </radialGradient>
        <pattern id="scan" width="4" height="5" patternUnits="userSpaceOnUse">
          <path d="M0 1h4" stroke="#ffbea5" opacity=".12" />
        </pattern>
        <pattern
          id="vents"
          width="10"
          height="80"
          patternUnits="userSpaceOnUse"
        >
          <path d="M3 0v80" stroke="#331c34" strokeWidth="5" />
        </pattern>
      </defs>
      <rect width="800" height="1000" fill="url(#sky)" />
      <g fill="#ffedca">{stars}</g>
      <path className="shoot" d="M640 265l140-75-136 79Z" fill="#fff3cf" />
      <circle cx="528" cy="608" r="350" fill="url(#halo)" />
      <circle cx="528" cy="608" r="119" fill="url(#sun)" />
      <g fill="#ff9558">
        {[0, 1, 2, 3, 4].map((i) => (
          <rect
            key={i}
            x="406"
            y={594 + 19 * i}
            height={2 + i * 2}
            width="244"
          />
        ))}
      </g>
      <g fill="#ffac75" opacity=".48" className="clouds">
        <path d="M-20 480h78v-8h38v-8h70v7h23v6h59v6H-20zM537 444h47v-7h29v-6h48v7h71v6h100v5H537zM343 522h-90v-6h-47v-6h-86v8H58v5h285zM640 548h46v-7h54v-6h71v16H640z" />
      </g>
      {ridge(712, 145, "#c45b57", 0)}
      {ridge(788, 180, "#87405a", 17)}
      {ridge(824, 148, "#512c50", 40)}
      {ridge(895, 139, "#2b1e3b", 110)}
      {ridge(962, 160, "#171329", 182)}
      <path
        fill="url(#desk)"
        stroke="#ef8763"
        strokeWidth="5"
        d="M-20 849H820v170H-20Z"
      />
      <path
        d="M0 886H800M0 942H800M110 850 0 956M316 850 245 1000M600 850 771 1000"
        stroke="#311934"
        strokeWidth="3"
        opacity=".55"
      />
      <ellipse
        cx="380"
        cy="916"
        rx="298"
        ry="30"
        fill="#171329"
        opacity=".85"
      />
      <g
        className="machine"
        stroke="#1d152c"
        strokeWidth="6"
        strokeLinejoin="round"
      >
        <path d="M230 841v39l137 24 119-19v-49" fill="#572b41" />
        <path
          d="M183 573q0-14 14-17l103-18q12-3 26-1l163 18q17 2 17 20v267q0 16-16 18l-102 18-203-35Z"
          fill="#a94c49"
        />
        <path d="M190 562l117-21 183 19-114 26Z" fill="#ffdf94" stroke="none" />
        <path
          d="M190 564q-10 3-10 18v252q0 14 14 16l179 28q23 4 23-15V607q0-18-17-20Z"
          fill="#873e49"
        />
        <path
          d="M324 566l155-8q24-2 24 19v263q0 17-16 19l-173 20q-20 1-20-20V593q0-25 30-27Z"
          fill="url(#case)"
        />
        <path d="M300 850V594q0-19 19-21l164-10" stroke="#fff7bd" fill="none" />
        <path
          d="M322 598l155-10q10 0 10 12v153q0 13-11 14l-153 15q-13 1-13-11V610Z"
          fill="#bd6454"
          strokeWidth="4"
        />
        <g transform="matrix(1 -.078 0 1 320 611)">
          <rect width="157" height="159" rx="20" fill="url(#screen)" />
          <rect
            width="157"
            height="159"
            rx="20"
            fill="url(#scan)"
            stroke="none"
          />
          <path
            d="M17 55V26q0-12 12-12h52"
            stroke="#ffc193"
            fill="none"
            opacity=".24"
          />
          <g stroke="#ffbd6c" strokeWidth="10" fill="none" className="prompt">
            <path d="M43 55l24 24-24 24" />
            <path className="caret" d="M80 102h36" />
          </g>
        </g>
        <path d="M392 812l86-9v10l-86 9Z" fill="#2a1830" />
        <path d="M319 826l18-2" stroke="#ffed90" strokeWidth="9" />
        <path d="M199 763l76 11v59l-76-11Z" fill="url(#vents)" stroke="none" />
        <path
          d="M183 595l105 17M183 601l105 17"
          stroke="#65283d"
          strokeWidth="3"
        />
        <path d="M468 887q75-19 72 4t-75 12" fill="none" />
        <path d="M292 905l212-23 79 37v15l-236 29-81-36v-12Z" fill="#8a4350" />
        <path d="M266 915l235-26 82 30-236 30Z" fill="url(#case)" />
        <g
          transform="matrix(1 -.116 1 .41 304 913)"
          strokeWidth="3"
          fill="#542b42"
        >
          {[0, 1, 2, 3].map((row) =>
            Array.from({ length: 11 }, (_, i) => (
              <rect
                key={`${row}-${i}`}
                x={18 * i}
                y={13 * row}
                width="14"
                height="8"
                rx="1"
              />
            )),
          )}
          <rect x="50" y="52" width="100" height="7" />
        </g>
        <path
          d="M620 833q57-17 36 24-10 17-37 12"
          fill="none"
          strokeWidth="13"
        />
        <path d="M554 816q40-16 80-4l-6 75q-35 16-67 3Z" fill="#e56a3f" />
        <ellipse
          cx="594"
          cy="815"
          rx="39"
          ry="8"
          fill="#472139"
          stroke="#ffbe78"
        />
        <path d="M570 828l5 49" stroke="#ffb34f" />
        <path
          className="steam"
          d="M586 792q-12-16 1-30t-1-28m20 52q-10-11 0-25"
          fill="none"
          stroke="#ffe0bc"
          strokeLinecap="round"
          strokeWidth="4"
        />
      </g>
    </svg>
  );
}
const scene = landscape(97);
export default function Sunset() {
  return scene;
}
