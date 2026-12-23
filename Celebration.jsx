import React, { useEffect, useMemo, useRef } from "react";
import { Award, X, ArrowRight, Sparkles, Check } from "lucide-react";

const COLORS = [
  "#2f74d0",
  "#0ea5e9",
  "#22c55e",
  "#f59e0b",
  "#ec4899",
  "#8b5cf6",
  "#ff6b35",
  "#14b8a6",
];

// Deterministic burst parameters so particles animate smoothly on GPU with zero layout thrash.
function buildConfetti(count = 38) {
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2 + (i % 3) * 0.14;
    const distance = 150 + ((i * 37) % 190);
    const tx = Math.round(Math.cos(angle) * distance);
    const ty = Math.round(Math.sin(angle) * distance - 75);
    const rot = ((i * 97) % 520) - 260;
    const delay = ((i * 23) % 280) + "ms";
    const dur = 1600 + ((i * 67) % 900) + "ms";
    const color = COLORS[i % COLORS.length];
    const w = 7 + (i % 4) * 2;
    const h = i % 3 === 0 ? w : 4 + (i % 3);
    const round = i % 5 === 0;
    return { tx, ty, rot, delay, dur, color, w, h, round };
  });
}

export default function Celebration({
  open,
  courseName,
  userName = "",
  stats = [],
  accent = "c",
  onClose,
  onExplore,
}) {
  const closeRef = useRef(null);
  const confetti = useMemo(() => buildConfetti(38), []);
  // Never display any placeholder name for guest visitors.
  const displayName =
    typeof userName === "string" && userName.trim() ? userName.trim() : "";

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="celebBackdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="celeb-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="celebConfetti" aria-hidden="true">
        {confetti.map((p, i) => (
          <i
            key={i}
            style={{
              "--tx": p.tx + "px",
              "--ty": p.ty + "px",
              "--rot": p.rot + "deg",
              "--delay": p.delay,
              "--dur": p.dur,
              background: p.color,
              width: p.w + "px",
              height: p.h + "px",
              borderRadius: p.round ? "999px" : "2px",
            }}
          />
        ))}
      </div>

      <div className={"celebCard " + accent}>
        <button
          type="button"
          className="celebClose"
          aria-label="Close congratulations"
          onClick={onClose}
        >
          <X aria-hidden="true" />
        </button>

        <div className="celebBadge" aria-hidden="true">
          <span className="celebRing r1" />
          <span className="celebRing r2" />
          <div className="celebMedal">
            <Award />
            <span className="celebCheck">
              <Check strokeWidth={3} />
            </span>
          </div>
        </div>

        <div className="celebEyebrow">
          <Sparkles aria-hidden="true" />
          100% Course Complete
        </div>

        <h2 id="celeb-title" className="celebTitle">
          {displayName ? (
            <>
              Congratulations, <span>{displayName}</span>!
            </>
          ) : (
            "Congratulations!"
          )}
        </h2>

        <p className="celebSub">
          You completed every part of the <strong>{courseName}</strong> course.
          Keep building, experimenting, and creating real projects!
        </p>

        {stats.length > 0 && (
          <div className="celebStats">
            {stats.map(([value, label]) => (
              <div key={label}>
                <strong>{value}</strong>
                <span>{label}</span>
              </div>
            ))}
          </div>
        )}

        <div className="celebActions">
          <button
            ref={closeRef}
            type="button"
            className="celebPrimary"
            onClick={onClose}
          >
            Continue reviewing
          </button>
          {onExplore && (
            <button type="button" className="celebGhost" onClick={onExplore}>
              Explore courses
              <ArrowRight aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
