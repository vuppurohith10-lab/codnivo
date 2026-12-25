import React, { useEffect, useRef, useState } from "react";
import {
  EditorView,
  keymap,
  lineNumbers,
  highlightActiveLine,
  highlightActiveLineGutter,
  drawSelection,
} from "@codemirror/view";
import { EditorState } from "@codemirror/state";
import {
  history,
  historyKeymap,
  defaultKeymap,
  indentWithTab,
} from "@codemirror/commands";
import { python } from "@codemirror/lang-python";
import {
  HighlightStyle,
  syntaxHighlighting,
  bracketMatching,
  indentUnit,
} from "@codemirror/language";
import { closeBrackets, closeBracketsKeymap } from "@codemirror/autocomplete";
import { tags as t } from "@lezer/highlight";
import {
  Copy,
  Library,
  Check,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  SquareTerminal,
  Trash2,
} from "lucide-react";

const style = HighlightStyle.define([
  { tag: [t.keyword, t.operatorKeyword, t.modifier], color: "#d29aff" },
  { tag: [t.string, t.special(t.string)], color: "#a2d98c" },
  { tag: [t.number, t.bool, t.null], color: "#ffaf74" },
  { tag: [t.comment], color: "#8293ac", fontStyle: "italic" },
  { tag: [t.operator, t.punctuation], color: "#a6b6d4" },
  {
    tag: [t.function(t.variableName), t.function(t.propertyName)],
    color: "#80c6ff",
  },
  {
    tag: [t.propertyName, t.className, t.standard(t.variableName)],
    color: "#6edbd5",
  },
  { tag: t.self, color: "#ff939a" },
]);
const theme = EditorView.theme(
  {
    "&": {
      height: "100%",
      color: "#e6eaf4",
      background: "transparent",
      fontSize: "var(--code-size)",
    },
    "&.cm-focused": { outline: "none" },
    ".cm-scroller": {
      fontFamily: "var(--mono)",
      lineHeight: "var(--code-height)",
      overflow: "auto",
      scrollbarWidth: "thin",
      scrollbarColor: "#39465b transparent",
    },
    ".cm-content": { padding: "16px 0 48px", caretColor: "#fff" },
    ".cm-line": { padding: "0 20px 0 12px" },
    ".cm-gutters": {
      background: "#141b28",
      border: "none",
      color: "#6f809a",
      paddingLeft: "10px",
    },
    ".cm-lineNumbers .cm-gutterElement": {
      minWidth: "34px",
      padding: "0 9px 0 0",
      fontSize: ".93em",
    },
    ".cm-activeLine,.cm-activeLineGutter": { background: "transparent" },
    "&.cm-focused .cm-activeLine,&.cm-focused .cm-activeLineGutter": {
      background: "#202b3e",
    },
    "&.cm-focused .cm-activeLineGutter": { color: "#e0e9fa" },
    ".cm-cursor": { borderLeftColor: "#b7d8ff" },
    "&.cm-focused .cm-selectionBackground,.cm-selectionBackground,::selection":
      { backgroundColor: "#305284!important" },
  },
  { dark: true },
);

function PythonLogo() {
  const snake =
    "M15.5 1C9 1 9 3.5 9 3.5V7h7v1H6s-5-.5-5 7.3S5 23 5 23h3v-4.4s.2-4 4.1-4h7.3S23 14.7 23 11V5s.7-4-7.5-4Z";
  return (
    <svg width="19" height="19" viewBox="0 0 32 32" aria-hidden="true">
      <path d={snake} fill="#59abed" />
      <path d={snake} transform="rotate(180 16 16)" fill="#ffd248" />
      <circle fill="#1e293c" r="1.35" cx="12.5" cy="4.4" />
      <circle fill="#1e293c" r="1.35" cx="19.5" cy="27.6" />
    </svg>
  );
}

export default function Editor({
  code,
  onChange,
  onReset,
  libraries,
  logs,
  clear,
  notify,
  version,
}) {
  const parent = useRef(),
    view = useRef(),
    output = useRef();
  const [pos, setPos] = useState([1, 1]);
  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState(true);
  useEffect(() => {
    view.current = new EditorView({
      parent: parent.current,
      state: EditorState.create({
        doc: code,
        extensions: [
          lineNumbers(),
          history(),
          python(),
          drawSelection(),
          bracketMatching(),
          highlightActiveLine(),
          highlightActiveLineGutter(),
          indentUnit.of("    "),
          closeBrackets(),
          theme,
          syntaxHighlighting(style),
          keymap.of([
            ...closeBracketsKeymap,
            ...historyKeymap,
            ...defaultKeymap,
            indentWithTab,
          ]),
          EditorView.contentAttributes.of({
            "aria-label": "Python code",
            spellcheck: "false",
          }),
          EditorView.updateListener.of((e) => {
            if (e.docChanged) onChange(e.state.doc.toString());
            if (e.selectionSet || e.docChanged) {
              const n = e.state.selection.main.head,
                l = e.state.doc.lineAt(n);
              setPos([l.number, n - l.from + 1]);
            }
          }),
        ],
      }),
    });
    return () => view.current.destroy();
  }, []);
  useEffect(() => {
    const v = view.current;
    if (v.state.doc.toString() !== code) {
      v.dispatch({
        changes: { from: 0, to: v.state.doc.length, insert: code },
        selection: { anchor: 0 },
        scrollIntoView: true,
      });
    }
  }, [code]);
  useEffect(() => {
    if (logs.at(-1)?.type === "error") setOpen(true);
    if (output.current) output.current.scrollTop = output.current.scrollHeight;
  }, [logs, open]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      notify("Copy blocked. Select the code and use Ctrl+C.");
    }
  }
  return (
    <section className="editor panel" aria-label="Python editor">
      <div className="edit-bar bar">
        <span className="filename">
          <PythonLogo />
          main.py
        </span>
        <div className="actions">
          <button className="lib-button" onClick={libraries}>
            <Library />
            Libraries
          </button>
          <button
            aria-label="Copy code"
            title={copied ? "Copied" : "Copy code"}
            onClick={copy}
          >
            {copied ? <Check /> : <Copy />}
          </button>
          <button
            aria-label="Restore example"
            title="Restore example"
            onClick={onReset}
          >
            <RotateCcw />
          </button>
        </div>
      </div>
      <div className="code" ref={parent} />
      <div className={"console" + (open ? " open" : "")}>
        <div className="console-header">
          <button
            className="toggle-console"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            <SquareTerminal />
            Console
          </button>
          <div className="actions">
            <button
              title="Clear console"
              aria-label="Clear console"
              onClick={clear}
            >
              <Trash2 />
            </button>
            <button
              aria-label={open ? "Collapse console" : "Expand console"}
              onClick={() => setOpen(!open)}
            >
              {open ? <ChevronDown /> : <ChevronUp />}
            </button>
          </div>
        </div>
        {open && (
          <div
            className="logs"
            ref={output}
            role="log"
            aria-label="Python output"
          >
            {logs.map((line, i) => (
              <div key={i} className={line.type}>
                {line.text}
              </div>
            ))}
            <span className="prompt">›</span>
            <i className="caret" />
          </div>
        )}
      </div>
      <div className="statusbar">
        <span>
          <i />
          Python {version.split(".").slice(0, 2).join(".")}
        </span>
        <span>
          Ln {pos[0]}, Col {pos[1]}
        </span>
        <span>Spaces: 4</span>
      </div>
    </section>
  );
}
