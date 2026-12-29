import React, { useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Activity, AlertTriangle, CheckCircle2, Download, Info, X } from "lucide-react";
import { analyzeCircuit, buildBomCsv } from "../simulators/hardware/diagnostics.js";

export default function CircuitDiagnostics({ board, parts, snap }) {
  const dialog = useRef(null);
  const [open, setOpen] = useState(false);

  const report = useMemo(
    () => analyzeCircuit(board, parts, snap),
    [board, parts, snap],
  );

  const exportBom = () => {
    const csv = buildBomCsv(board, parts);
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    link.download = `codnivo-${board.id || "board"}-bom.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };

  const badgeCount = report.summary.errors + report.summary.warnings;

  return (
    <>
      <button
        type="button"
        className="benchDiagBtn"
        aria-label="Pin matrix and electrical DRC"
        title="Pin matrix & electrical DRC"
        onClick={() => {
          dialog.current?.showModal();
          setOpen(true);
        }}
      >
        <Activity aria-hidden="true" />
        {badgeCount > 0 && <span className="benchDiagBadge">{badgeCount}</span>}
      </button>
      {createPortal(
        <dialog
          className="signalScope diagDialog"
          ref={dialog}
          aria-label="Pin matrix and electrical DRC"
          onClose={() => setOpen(false)}
        >
          <div className="scopeHead">
            <div>
              <strong>Pin Matrix &amp; Electrical DRC</strong>
              <span className="scopeSub">
                {board.name} · {board.chip} · {report.powerSummary.railLabel}
              </span>
            </div>
            <button
              type="button"
              aria-label="Close pin matrix"
              onClick={() => dialog.current?.close()}
            >
              <X size={16} aria-hidden="true" /> Close
            </button>
          </div>

          {open && (
            <div className="diagBody">
              <div className="diagMetrics">
                <div>
                  <span>Used pins</span>
                  <b>{report.summary.usedPins}</b>
                </div>
                <div>
                  <span>Est. current</span>
                  <b className={report.powerSummary.overloaded ? "isErr" : ""}>
                    {report.powerSummary.totalMa} / {report.powerSummary.limitMa} mA
                  </b>
                </div>
                <div>
                  <span>Connections</span>
                  <b>{report.summary.links} wires</b>
                </div>
                <div>
                  <span>DRC status</span>
                  <b className={report.summary.errors ? "isErr" : report.summary.warnings ? "isWarn" : "isOk"}>
                    {report.summary.errors
                      ? `${report.summary.errors} error${report.summary.errors === 1 ? "" : "s"}`
                      : report.summary.warnings
                        ? `${report.summary.warnings} warning${report.summary.warnings === 1 ? "" : "s"}`
                        : "Clean"}
                  </b>
                </div>
              </div>

              <section className="diagSection">
                <h3>Electrical Design Rule Check (DRC)</h3>
                {report.findings.length ? (
                  <ul className="diagFindings">
                    {report.findings.map((f, i) => (
                      <li key={i} className={`sev-${f.severity}`}>
                        <span className="diagIcon" aria-hidden="true">
                          {f.severity === "error" ? (
                            <AlertTriangle size={15} />
                          ) : f.severity === "warn" ? (
                            <AlertTriangle size={15} />
                          ) : (
                            <Info size={15} />
                          )}
                        </span>
                        <div>
                          <strong>{f.title}</strong>
                          <p>{f.detail}</p>
                          <small>Fix: {f.fix}</small>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="diagClean">
                    <CheckCircle2 size={16} aria-hidden="true" /> No pin conflicts or electrical warnings detected.
                  </div>
                )}
              </section>

              <section className="diagSection">
                <h3>Live Pin Matrix</h3>
                {report.rows.length ? (
                  <div className="diagTableWrap">
                    <table className="diagTable">
                      <thead>
                        <tr>
                          <th>Pin</th>
                          <th>Mode</th>
                          <th>State / Duty</th>
                          <th>Est. V</th>
                          <th>Connected To</th>
                        </tr>
                      </thead>
                      <tbody>
                        {report.rows.map((r) => (
                          <tr key={r.pin}>
                            <td className="mono">{r.label}</td>
                            <td className="mono">{r.mode}</td>
                            <td className="mono">
                              {r.analog !== null
                                ? `${r.analog}/${r.maxAdc}`
                                : r.isPwm
                                  ? `PWM ${r.pwm} (${r.dutyPct}%)`
                                  : r.digital
                                    ? "HIGH"
                                    : "LOW"}
                            </td>
                            <td className="mono">{r.volts.toFixed(2)} V</td>
                            <td>{r.partLabel}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="diagMuted">Add components or start the simulation to inspect live pin states.</p>
                )}
              </section>

              <div className="scopeFoot">
                <button type="button" onClick={exportBom}>
                  <Download size={15} aria-hidden="true" /> Export BOM CSV
                </button>
              </div>
            </div>
          )}
        </dialog>,
        document.body,
      )}
    </>
  );
}
