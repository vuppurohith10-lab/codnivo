import React, { useEffect, useId, useState } from "react";
import { Award, Check, ChevronDown, Copy, Layers, ShieldCheck } from "lucide-react";
import { getTrackMastery } from "../data/industry-mastery.js";
import "../styles/industry.css";

function readDone(storageKey) {
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey) || "{}");
    return raw && typeof raw === "object" ? raw : {};
  } catch {
    return {};
  }
}

export default function IndustryTrack({ trackId, defaultOpen = false }) {
  const tabs = useId();
  const data = getTrackMastery(trackId);
  const [open, setOpen] = useState(defaultOpen);
  const [activeIdx, setActiveIdx] = useState(0);
  const [copied, setCopied] = useState(false);
  const storageKey = `codnivo_industry_checks_${trackId}`;
  const [checks, setChecks] = useState(() => readDone(storageKey));

  useEffect(() => {
    setActiveIdx(0);
    setChecks(readDone(`codnivo_industry_checks_${trackId}`));
  }, [trackId]);

  if (!data) return null;

  const activeLab = data.labs[activeIdx] || data.labs[0];
  const totalChecks = data.labs.reduce((n, l) => n + l.checklist.length, 0);
  const doneChecks = Object.values(checks).filter(Boolean).length;

  const toggleCheck = (labId, idx) => {
    const key = `${labId}:${idx}`;
    const next = { ...checks, [key]: !checks[key] };
    setChecks(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {}
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(activeLab.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  return (
    <section
      className={"industryWrap" + (open ? " isOpen" : "")}
      aria-label={`${data.title} Beginner to Industry Mastery`}
      data-track={trackId}
    >
      <div className="industryHeader">
        <div className="industryTitleBlock">
          <div className="industryMetaLine">
            <span>{data.coreSummary}</span>
            <span aria-hidden="true">·</span>
            <span>{data.labs.length} Industry Mastery labs</span>
            <span aria-hidden="true">·</span>
            <span>
              {doneChecks}/{totalChecks} production checks
            </span>
          </div>
          <h2>{data.title}: Scratch to Industry Mastery</h2>
          <p>{data.subtitle}</p>
        </div>
        <button
          type="button"
          className="industryToggle"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? "Hide mastery track" : "Explore industry track"}
          <ChevronDown size={16} aria-hidden="true" />
        </button>
      </div>

      <ol className="industryRoadmap" aria-label="Skill progression tiers">
        {data.tiers.map((tier, idx) => (
          <li key={tier.level} className={idx === data.tiers.length - 1 ? "isCapstone" : ""}>
            <span className="tierIndex">{String(idx + 1).padStart(2, "0")}</span>
            <div>
              <strong>{tier.level}</strong>
              <span>{tier.scope}</span>
            </div>
          </li>
        ))}
      </ol>

      {open && (
        <div className="industryBody">
          <div className="industryStandards">
            <Layers size={14} aria-hidden="true" />
            <span>Industry stack &amp; standards:</span>
            <span className="stdText">{data.standards.join(" · ")}</span>
          </div>

          <div className="industryTabs" role="tablist" aria-label="Industry labs">
            {data.labs.map((lab, idx) => {
              const labDone = lab.checklist.filter((_, ci) => checks[`${lab.id}:${ci}`]).length;
              return (
                <button
                  key={lab.id}
                  type="button"
                  role="tab"
                  id={tabs + "-" + idx}
                  aria-controls={tabs + "-panel"}
                  tabIndex={idx === activeIdx ? 0 : -1}
                  onKeyDown={event => {
                    const n = data.labs.length;
                    const next = { ArrowLeft: (idx + n - 1) % n, ArrowRight: (idx + 1) % n,
                      Home: 0, End: n - 1 }[event.key];
                    if (!Number.isInteger(next)) return;
                    event.preventDefault();
                    setActiveIdx(next);
                    setCopied(false);
                    const target = document.getElementById(tabs + "-" + next);
                    target.focus({preventScroll: true});
                    target.scrollIntoView({block: "nearest", inline: "nearest"});
                  }}
                  aria-selected={idx === activeIdx}
                  className={idx === activeIdx ? "active" : ""}
                  onClick={() => {
                    setActiveIdx(idx);
                    setCopied(false);
                  }}
                >
                  <strong>{lab.title}</strong>
                  <small>
                    {lab.level} · {labDone}/{lab.checklist.length}
                  </small>
                </button>
              );
            })}
          </div>

          <article className="industryLab" role="tabpanel" id={tabs + "-panel"} aria-labelledby={tabs + "-" + activeIdx} tabIndex={0}>
            <div className="industryLabHead">
              <div>
                <span className="labTier">{activeLab.level}</span>
                <h3>{activeLab.title}</h3>
                <p className="labGoal">{activeLab.goal}</p>
              </div>
              <button type="button" className="copyBtn" onClick={copyCode}>
                {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                {copied ? "Copied" : "Copy code"}
              </button>
            </div>

            <div className="labArch">
              <strong>Architecture rationale:</strong> {activeLab.architecture}
            </div>

            <pre className="labCode">
              <code>{activeLab.code}</code>
            </pre>

            <div className="labChecklist">
              <h4>
                <ShieldCheck size={15} aria-hidden="true" /> Production verification checklist
              </h4>
              <ul>
                {activeLab.checklist.map((item, idx) => {
                  const done = !!checks[`${activeLab.id}:${idx}`];
                  return (
                    <li key={idx}>
                      <label className={done ? "done" : ""}>
                        <input
                          type="checkbox"
                          checked={done}
                          onChange={() => toggleCheck(activeLab.id, idx)}
                        />
                        <span>{item}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </div>
          </article>

          <div className="industryCapstone">
            <Award size={18} aria-hidden="true" />
            <div>
              <strong>Industry Capstone Brief</strong>
              <p>{data.capstone}</p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
