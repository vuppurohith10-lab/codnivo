import { inputTrials } from "./courses/c/input.js";
import Review from "./components/Review.jsx";
import IndustryTrack from "./components/IndustryTrack.jsx";
import { progressionStats } from "./data/industry-mastery.js";
import { recordStudy } from "./data/study.js";
import { assessments, score, matches } from "./courses/c/assessments.js";
import React, { useState as state, useEffect as effect, useRef, lazy, Suspense } from "react";
import { siteOrigin } from "./site-policy.js";
import { createRoot } from "react-dom/client";
import {
  BookOpen,
  Terminal,
  Bookmark,
  Moon,
  Sun,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Circle,
  Check,
  Play,
  Copy,
  RotateCcw,
  Clock3,
  ChartNoAxesColumn,
  Lightbulb,
  X,
  PanelLeft,
  Square,
  ExternalLink,
  ArrowRight,
  CodeXml,
  Coffee,
  Layers,
  GraduationCap,
  Cpu,
  FileText,
  ShieldCheck,
  Award,
} from "lucide-react";
import "./styles/fonts.css";
import "./styles/style.css";
import "./styles/welcome.css";
import Chip from "./components/Chip.jsx";
import Studio from "./components/Studio.jsx";
import Tutor from "./ai/Tutor.jsx";
import { programResult } from "./ai/project-results.js";
import SandboxProjects, { useSandbox, useProjectRun } from "./ai/SandboxProjects.jsx";
import { NivoWorkspace, useNivoEditor } from "./ai/NivoEditor.jsx";
import StudyNotes from "./components/StudyNotes.jsx";
import Celebration from "./components/Celebration.jsx";
import { cModuleNotes } from "./data/technical-notes.js";
import "./styles/refresh.css";
import "./styles/arduino.css";
import "./styles/motion.css";
import { RecoveryBoundary, changeCategory, MotionRail, CourseCard } from "./components/Panels.jsx";
import Signals from "./components/Signals.jsx";
import { AuthHeroShowcase, Syllabi } from "./components/AuthStage.jsx";
import "./styles/auth-stage.css";
import "./styles/interface.css";
import "./styles/interactions.css";
import "./styles/track-shell.css";
import "./styles/git.css";
import "./styles/java.css";
import "./styles/stm32.css";
import "./styles/lab-shell.css";
import "./styles/academy.css";
import ModuleCheck from "./components/ModuleCheck.jsx";
import { osLessons } from "./courses/os/os-course.js";
const OsCourse = lazy(() => import("./courses/os/OsCourse.jsx"));
const LearningHub = lazy(() => import("./components/LearningHub.jsx"));
const ArduinoCourse = lazy(() => import("./courses/arduino/ArduinoCourse.jsx"));
const PicoCourse = lazy(() => import("./courses/pico/PicoCourse.jsx"));
const PythonCourse = lazy(() => import("./courses/python/PythonCourse.jsx"));
const PythonLab = lazy(() => import("./courses/python/PythonLab.jsx"));
const RpiCourse = lazy(() => import("./courses/rpi/RpiCourse.jsx"));
const RpiLab = lazy(() => import("./courses/rpi/RpiLab.jsx"));
const GitCourse = lazy(() => import("./courses/git/GitCourse.jsx"));
const GitLab = lazy(() => import("./courses/git/GitLab.jsx"));
const JavaCourse = lazy(() => import("./courses/java/JavaCourse.jsx"));
const JavaLab = lazy(() => import("./courses/java/JavaLab.jsx"));
const Stm32Course = lazy(() => import("./courses/stm32/Stm32Course.jsx"));
import { picoLessons, picoModules } from "./courses/pico/pico-course.js";
import { pythonLessons } from "./courses/python/python-course.js";
import { rpiLessons } from "./courses/rpi/rpi-course.js";
import { gitLessons } from "./courses/git/git-course.js";
import { javaLessons } from "./courses/java/java-course.js";
import { stm32Lessons } from "./courses/stm32/stm32-course.js";
const readTrack = (key, pool) => {
  let raw;
  try { raw = JSON.parse(storageGet(key)); } catch {}
  const valid = (n) => Number.isInteger(n) && !!pool[n];
  const list = (a) => (Array.isArray(a) ? [...new Set(a.filter(valid))] : []);
  return { current: valid(raw?.current) ? raw.current : 0, done: list(raw?.done), saved: list(raw?.saved), answers: raw?.answers ?? {} };
};
const readRpi = () => {
  let raw;
  try {
    raw = JSON.parse(storageGet("codnivo_rpi_progress"));
  } catch {}
  const valid = (n) => Number.isInteger(n) && !!rpiLessons[n];
  const list = (a) => (Array.isArray(a) ? [...new Set(a.filter(valid))] : []);
  return {
    current: valid(raw?.current) ? raw.current : 0,
    done: list(raw?.done),
    saved: list(raw?.saved),
    answers: raw?.answers ?? {},
  };
};
const readPython = () => {
  let raw;
  try {
    raw = JSON.parse(storageGet("codnivo_python_progress"));
  } catch {}
  const valid = (n) => Number.isInteger(n) && !!pythonLessons[n];
  const list = (a) => (Array.isArray(a) ? [...new Set(a.filter(valid))] : []);
  return {
    current: valid(raw?.current) ? raw.current : 0,
    done: list(raw?.done),
    saved: list(raw?.saved),
    answers: raw?.answers ?? {},
  };
};
const readPico = () => {
  let raw;
  try {
    raw = JSON.parse(storageGet("codnivo_pico_progress"));
  } catch {}
  const valid = (n) => Number.isInteger(n) && !!picoLessons[n];
  const list = (a) => (Array.isArray(a) ? [...new Set(a.filter(valid))] : []);
  return {
    current: valid(raw?.current) ? raw.current : 0,
    done: list(raw?.done),
    saved: list(raw?.saved),
    answers: raw?.answers ?? {},
  };
};
const Esp32Course = lazy(() => import("./courses/esp32/Esp32Course.jsx"));
const ArduinoLab = lazy(() => import("./simulators/hardware/ArduinoLab.jsx"));
const boardLabs = { arduino: 37, esp32: 26 };
function boardProgress(track) {
  const valid = (n) => Number.isInteger(n) && n >= 0 && n < boardLabs[track];
  try {
    const data = JSON.parse(storageGet("codnivo_" + track + "_progress"));
    return {
      current: valid(data?.current) ? data.current : 0,
      count: Array.isArray(data?.done) ? new Set(data.done.filter(valid)).size : 0,
    };
  } catch {
    return { current: 0, count: 0 };
  }
}
function TrackInfo({ title, description, completed, total, unit = "labs" }) {
  const ratio = completed / total;
  return (
    <div className="featuredCardBody">
      <div className="featuredTierLine">Beginner · Intermediate · Industry</div>
      <h2>{title}<ArrowRight aria-hidden="true" /></h2>
      <p>{description}</p>
      <div className="featuredProgress">
        <div className="featuredProgressRow">
          <span>{completed} of {total} {unit}</span>
          <span>{Math.round(ratio * 100)}%</span>
        </div>
        <div className="featuredProgressBar">
          <div style={{ transform: "scaleX(" + ratio + ")" }} />
        </div>
      </div>
    </div>
  );
}
const readEspSaved = () => {
  try {
    const raw = JSON.parse(storageGet("codnivo_esp32_progress") || "null");
    return Array.isArray(raw?.saved)
      ? [...new Set(raw.saved.filter((i) => Number.isInteger(i) && i >= 0))]
      : [];
  } catch {
    return [];
  }
};
function removeEspSaved(id) {
  try {
    const raw = JSON.parse(storageGet("codnivo_esp32_progress") || "{}");
    const next = {
      ...raw,
      saved: (Array.isArray(raw?.saved) ? raw.saved : []).filter((x) => x !== id),
    };
    storageSet("codnivo_esp32_progress", JSON.stringify(next));
    return next.saved;
  } catch {
    return [];
  }
}
const readArdSaved = () => {
  try {
    const raw = JSON.parse(storageGet("codnivo_arduino_progress") || "null");
    return Array.isArray(raw?.saved)
      ? [...new Set(raw.saved.filter((i) => Number.isInteger(i) && i >= 0))]
      : [];
  } catch {
    return [];
  }
};
function removeArdSaved(id) {
  try {
    const raw = JSON.parse(storageGet("codnivo_arduino_progress") || "{}");
    const next = {
      ...raw,
      saved: (Array.isArray(raw?.saved) ? raw.saved : []).filter((x) => x !== id),
    };
    storageSet("codnivo_arduino_progress", JSON.stringify(next));
    return next.saved;
  } catch {
    return [];
  }
}
import {
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  UserRound,
  KeyRound,
} from "lucide-react";
import Practice from "./components/Practice.jsx";
import { setups, routeFor, commands, builds } from "./courses/c/course";
import {
  modules,
  stages,
  core,
  normalize,
  sequence,
  lessons,
  lessonLabel as label,
  reference as source,
} from "./courses/c/catalog.js";
const pad = (n) => String(n + 1).padStart(2, "0");
const empty = { done: [], saved: [], current: 0 };

function storageGet(k, fallback = "") {
  try {
    return localStorage.getItem(k) ?? fallback;
  } catch {
    return fallback;
  }
}
function storageSet(k, v) {
  try {
    localStorage.setItem(k, v);
  } catch {}
}
function storageRemove(k) {
  try {
    localStorage.removeItem(k);
  } catch {}
}
const read = () => {
  try {
    return normalize(JSON.parse(storageGet("guest") || "null") || empty);
  } catch {
    return normalize(empty);
  }
};
function parseUrlRoute() {
  const q = new URLSearchParams(location.search);
  const rawLab = q.get("lab");
  const rawLesson = q.get("lesson");
  const lessonId =
    rawLesson !== null && /^\d+$/.test(rawLesson) ? Number(rawLesson) : null;
  const labId = rawLab !== null && /^\d+$/.test(rawLab) ? Number(rawLab) : null;
  const tabParam = q.get("tab");
  const tab =
    tabParam === "quiz" ||
    tabParam === "coding" ||
    tabParam === "notes" ||
    tabParam === "lesson"
      ? tabParam
      : "lesson";
  const trackParam = q.get("track");
  const track =
    trackParam === "c" ||
    trackParam === "python" ||
    trackParam === "rpi" ||
    trackParam === "git" ||
    trackParam === "java" ||
    trackParam === "stm32" ||
    trackParam === "arduino" ||
    trackParam === "esp32" ||
    trackParam === "pico"
      ? trackParam
      : null;
  const pageParam = q.get("page");
  const page =
    pageParam === "os" ? "OS" : pageParam === "git"
      ? "Git"
      : pageParam === "java"
        ? "Java"
        : pageParam === "stm32"
          ? "STM32"
          : pageParam === "rpi"
            ? "RPi"
            : pageParam === "python"
              ? "Python"
              : pageParam === "pico"
                ? "Pico"
                : pageParam === "compiler"
                  ? "Compiler"
                  : pageParam === "bookmarks"
                    ? "Bookmarks"
                    : pageParam === "arduino"
                      ? "Arduino"
                      : pageParam === "esp32"
                        ? "ESP32"
                        : pageParam === "library"
                          ? "Library"
                          : "Course";
  const hasDeepLink =
    (lessonId !== null && !!lessons[lessonId]) ||
    labId !== null ||
    ["compiler", "bookmarks", "arduino", "esp32", "pico", "python", "rpi", "git", "java", "stm32", "library", "os"].includes(pageParam);
  return {
    labId:
      page === "Pico" && picoLessons[labId ?? lessonId]
        ? (labId ?? lessonId)
        : null,
    lessonId:
      page === "OS" ? (osLessons[lessonId ?? labId]?.id ?? null) : page === "Pico"
        ? null
        : page === "Git"
          ? (lessonId !== null && gitLessons[lessonId] ? lessonId : 0)
          : page === "Java"
            ? (lessonId !== null && javaLessons[lessonId] ? lessonId : 0)
            : page === "STM32"
              ? (labId !== null && stm32Lessons[labId] ? labId : lessonId !== null && stm32Lessons[lessonId] ? lessonId : 0)
              : page === "RPi"
                ? (lessonId !== null && rpiLessons[lessonId] ? lessonId : labId !== null && rpiLessons[labId] ? labId : 0)
                : page === "Python"
                  ? (lessonId !== null && pythonLessons[lessonId] ? lessonId : 0)
                  : page === "Arduino" || page === "ESP32"
                    ? (labId ?? lessonId)
                    : lessonId !== null && lessons[lessonId]
                      ? lessonId
                      : null,
    tab,
    track,
    page,
    hasDeepLink,
  };
}
function libraryView() {
  const view = new URLSearchParams(location.search).get("view");
  return ["learning", "find", "hardware", "software", "notes", "contact"].includes(view) ? view : "all";
}
function libraryUrl(view) {
  return "?page=library" + (view === "all" ? "" : "&view=" + view);
}
function buildUrl(page, lessonId, tab, track = null) {
  const q = new URLSearchParams();
  if (page === "Compiler") {
    q.set("page", "compiler");
    if (
      track === "c" ||
      track === "python" ||
      track === "rpi" ||
      track === "git" ||
      track === "java" ||
      track === "stm32" ||
      track === "arduino" ||
      track === "esp32" ||
      track === "pico"
    )
      q.set("track", track);
  } else if (page === "Bookmarks") q.set("page", "bookmarks");
  else if (page === "Git" || page === "Java" || page === "OS") {
    q.set("page", page.toLowerCase());
    if (Number.isInteger(lessonId) && lessonId >= 0) q.set("lesson", String(lessonId));
    if (tab && tab !== "lesson") q.set("tab", tab);
  } else if (page === "STM32") {
    q.set("page", "stm32");
    if (Number.isInteger(lessonId) && lessonId >= 0) q.set("lab", String(lessonId));
    if (tab && tab !== "lesson") q.set("tab", tab);
  } else if (page === "RPi") {
    q.set("page", "rpi");
    if (Number.isInteger(lessonId) && lessonId >= 0)
      q.set("lesson", String(lessonId));
    if (tab && tab !== "lesson") q.set("tab", tab);
  } else if (page === "Python") {
    q.set("page", "python");
    if (Number.isInteger(lessonId) && lessonId >= 0)
      q.set("lesson", String(lessonId));
    if (tab && tab !== "lesson") q.set("tab", tab);
  } else if (page === "Arduino") {
    q.set("page", "arduino");
    if (Number.isInteger(lessonId) && lessonId >= 0)
      q.set("lab", String(lessonId));
    if (tab && tab !== "lesson") q.set("tab", tab);
  } else if (page === "ESP32" || page === "Pico") {
    q.set("page", page.toLowerCase());
    if (Number.isInteger(lessonId) && lessonId >= 0)
      q.set("lab", String(lessonId));
    if (tab && tab !== "lesson") q.set("tab", tab);
  } else if (page === "Library") q.set("page", "library");
  else if (Number.isInteger(lessonId) && lessons[lessonId]) {
    q.set("lesson", String(lessonId));
    if (tab && tab !== "lesson") q.set("tab", tab);
  }
  const s = q.toString();
  return location.pathname + (s ? "?" + s : "");
}
async function api(path, data) {
  const r = await fetch(
    "/api/" + path,
    data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Codnivo": "1" },
          body: JSON.stringify(data),
          signal: AbortSignal.timeout(12000),
        }
      : { signal: AbortSignal.timeout(9000) },
  );
  if (!r.headers.get("content-type")?.includes("application/json"))
    throw Error("Account service unavailable. Please try again later.");
  const out = await r.json();
  if (!r.ok) throw Error(out.error || "Please sign in again.");
  return out;
}
function Auth({ config, login, guest, dark, toggle }) {
  const [mode, set] = state("login"),
    [email, E] = state(""),
    [error, err] = state(""),
    [notice, isNotice] = state(false),
    [pending, busy] = state(false),
    [visible, show] = state(false),
    [delay, countdown] = state(0);
  effect(() => {
    if (!delay) return;
    const t = setTimeout(() => countdown(delay - 1), 1000);
    return () => clearTimeout(t);
  }, [delay]);
  const ref = useRef();
  const titles = {
    login: "Welcome back",
    signup: "Create account",
    forgot: "Forgot password?",
    reset: "Set a new password",
  };
  const normal = ["login", "signup"].includes(mode);
  function change(m) {
    set(m);
    show(false);
    err("");
    isNotice(false);
  }
  effect(() => {
    if (!normal || !config.google || !config.ready) return;
    const button = ref.current;
    function init() {
      if (!button?.isConnected) return;
      const id = window.google?.accounts?.id;
      if(!id){ err("Google sign-in is unavailable. Try email instead."); return; }
      id.initialize({
        client_id: config.google,
        callback: async ({ credential }) => {
          try {
            login((await api("google", { credential })).user);
          } catch (e) {
            err(e.message);
          }
        },
      });
      id.renderButton(button, {
        width: button.clientWidth,
        theme: "outline",
        text: "continue_with",
        size: "large",
      });
    }
    if (window.google?.accounts?.id) {
      init();
      return;
    }
    const url = "https://accounts.google.com/gsi/client";
    const script =
      document.querySelector('script[src="' + url + '"]') ||
      document.createElement("script");
    const fail = () => {
      script.remove();
      err("Google could not load. Try refreshing the page or use email.");
    };
    script.addEventListener("load", init);
    script.addEventListener("error", fail);
    if (!script.isConnected) {
      script.src = url;
      document.head.append(script);
    }
    return () => {
      script.removeEventListener("load", init);
      script.removeEventListener("error", fail);
    };
  }, [normal, config.google, config.ready]);
  async function submit(e) {
    e.preventDefault();
    if (config.offline || pending) return;
    busy(true);
    err("");
    try {
      const r = await api(
        mode,
        Object.fromEntries(new FormData(e.currentTarget)),
      );
      if (r.user) login(r.user);
      else if (mode === "forgot") {
        countdown(60);
        change("reset");
      } else {
        change("login");
        isNotice(true);
        err("Password updated. Sign in to continue.");
      }
    } catch (e) {
      isNotice(false);
      err(e.message);
    } finally {
      busy(false);
    }
  }
  async function resend() {
    busy(true);
    err("");
    try {
      await api("forgot", { email });
      countdown(60);
    } catch (e) {
      err(e.message);
    } finally {
      busy(false);
    }
  }
  const descriptions = {
    login: "Sign in to continue learning.",
    signup: "Save your progress and pick up where you left off.",
    forgot: config.reset
      ? "Enter your account email to get a one-time password (OTP)."
      : "Email recovery is not available yet. We can’t send a reset code right now.",
    reset:
      "If this email has a password account, enter the six-digit code within 10 minutes.",
  };
  return (
    <div className="launch authPage">
      <header>
        <div className="wrap">
          <a className="brand" href="/"><img alt="" src="/mark.svg" />Codnivo</a>
          <div className="launchLinks">
            <a href="/syllabus">Syllabus</a>
            <a href="/learn/">All lessons</a>
            <button type="button" onClick={() => guest()} disabled={pending}>Explore courses <ArrowRight aria-hidden="true" /></button>
            <button title="Toggle theme" aria-label="Toggle theme" onClick={toggle}>
              {dark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
            </button>
          </div>
        </div>
      </header>
      <main className="launchGrid">
        <section className="intro blueprint">
          <AuthHeroShowcase />
          <div className="launchActions">
            <button type="button" disabled={pending} onClick={() => guest(0)}>
              Try a lesson <ArrowRight aria-hidden="true" />
            </button>
            <a href="/?page=compiler&track=arduino"><Cpu aria-hidden="true" />3D simulator</a>
          </div>
          <div className="holoDeck">
            <div className="deckBase" aria-hidden="true"><i /><i /><i /></div>
            {config.ready ? <Studio /> : <div className="studio"><img src="/nivo.webp" alt="" /></div>}
          </div>
        </section>
        <section className="entry">
          <Signals />
        <div className="credentials authCardGlass" data-nosnippet="">
          <div className="authBadge">
            <ShieldCheck aria-hidden="true" />
            {location.origin === siteOrigin ? "Check address · " + location.host : "Local development"}
          </div>
          <h2>{titles[mode]}</h2>
          <p>{descriptions[mode]}</p>
          {!config.ready ? (
            <p role="status">Checking your session…</p>
          ) : (
            <>
              {config.offline && (
                <div className="offline" role="alert">
                  Accounts are temporarily unavailable. Continue as a guest or{" "}
                  <button onClick={() => location.reload()}>try again</button>.
                </div>
              )}
              {normal && config.google && (
                <>
                  <div ref={ref} className="provider" />
                  <div className="or">or continue with email</div>
                </>
              )}
              <form onSubmit={submit} key={mode}>
                <fieldset
                  disabled={
                    config.offline || (mode === "forgot" && !config.reset)
                  }
                >
                  {mode === "signup" && (
                    <label>
                      Full name
                      <span>
                        <UserRound />
                        <input
                          required
                          autoComplete="name"
                          name="name"
                          placeholder="Your name"
                          maxLength="60"
                        />
                      </span>
                    </label>
                  )}
                  <label>
                    Email address
                    <span>
                      <Mail />
                      <input
                        required
                        name="email"
                        autoComplete="username"
                        type="email"
                        placeholder="you@example.com"
                        value={email}
                        readOnly={mode === "reset"}
                        onChange={(e) => E(e.target.value)}
                      />
                    </span>
                  </label>
                  {mode === "reset" && (
                    <label>
                      One-time password
                      <span>
                        <KeyRound />
                        <input
                          name="otp"
                          autoComplete="one-time-code"
                          required
                          placeholder="Six-digit code"
                          pattern="[0-9]{6}"
                          maxLength="6"
                          inputMode="numeric"
                        />
                      </span>
                    </label>
                  )}
                  {mode !== "forgot" && (
                    <div>
                      <div className="pw">
                        <label htmlFor="pwd">
                          {mode === "reset" ? "New password" : "Password"}
                        </label>
                        {mode === "login" && (
                          <button
                            type="button"
                            disabled={pending}
                            onClick={() => change("forgot")}
                          >
                            Forgot password?
                          </button>
                        )}
                      </div>
                      <span>
                        <LockKeyhole />
                        <input
                          id="pwd"
                          name="password"
                          required
                          type={visible ? "text" : "password"}
                          minLength={10}
                          maxLength={256}
                          placeholder={
                            mode === "login"
                              ? "Enter your password"
                              : "At least 10 characters"
                          }
                          autoComplete={
                            mode === "login"
                              ? "current-password"
                              : "new-password"
                          }
                        />
                        <button
                          type="button"
                          title={visible ? "Hide password" : "Show password"}
                          aria-label={
                            visible ? "Hide password" : "Show password"
                          }
                          onClick={() => show(!visible)}
                        >
                          {visible ? (
                            <EyeOff aria-hidden="true" />
                          ) : (
                            <Eye aria-hidden="true" />
                          )}
                        </button>
                      </span>
                    </div>
                  )}
                  {error && (
                    <div role={notice ? "status" : "alert"}>{error}</div>
                  )}
                  <button
                    disabled={pending || (mode === "forgot" && !config.reset)}
                    className="orange"
                  >
                    {pending
                      ? "Please wait…"
                      : {
                          login: "Sign in",
                          signup: "Create account",
                          forgot: "Send code",
                          reset: "Reset password",
                        }[mode]}
                    <ArrowRight />
                  </button>
                </fieldset>
              </form>
              {mode === "reset" && (
                <button
                  className="swap"
                  disabled={pending || delay > 0}
                  onClick={resend}
                >
                  {delay ? "Resend code in " + delay + "s" : "Resend code"}
                </button>
              )}
              <div className="join">
                {mode === "login" && "Don’t have an account?"}
                <button
                  disabled={pending || config.offline}
                  onClick={() => change(mode === "login" ? "signup" : "login")}
                >
                  {mode === "login" ? "Create account" : "Back to sign in"}
                </button>
              </div>
            </>
          )}
          {config.ready && (
            <button
              className="tryGuest"
              disabled={pending}
              onClick={() => guest()}
            >
              Continue as guest <ChevronRight />
            </button>
          )}
        </div>
        </section>
      </main>
      <footer className="launchFooter">
        <Syllabi />
        <div>
          <a href="/security"><ShieldCheck aria-hidden="true" />Security status</a>
          <a href="/source">Source code</a>
          <a href="/privacy">Privacy</a>
          <a href="/contact">Contact me</a>
          <a href="https://buymeacoffee.com/rohith2005" target="_blank" rel="noopener noreferrer">Support ☕</a>
        </div>
      </footer>
    </div>
  );
}
const cToken =
  /(\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|^\s*#\s*[a-z]+|<[^>\n]+\.h>|\b(?:void|int|char|short|long|float|double|unsigned|signed|const|static|extern|volatile|register|auto|typedef|struct|union|enum|sizeof|return|if|else|switch|case|default|for|while|do|break|continue|goto|bool|true|false|NULL|size_t|FILE|stdin|stdout|stderr)\b|\b(?:0[xX][0-9a-fA-F]+|\d+(?:\.\d+)?[uUlLfF]*)\b|\b[a-zA-Z_]\w*(?=\())/gm;
const cBuiltins =
  /^(main|printf|fprintf|sprintf|snprintf|puts|putchar|scanf|sscanf|fgets|getchar|fopen|fclose|fread|fwrite|malloc|calloc|realloc|free|strlen|strcmp|strcpy|strncpy|memcpy|memset|qsort|bsearch|pow|sqrt|abs|fabs|exit|assert)$/;
function highlight(s) {
  return s.split(cToken).map((t, i) => {
    if (!(i % 2)) return t;
    let color = "#da9aff";
    if (t.startsWith("//") || t.startsWith("/*")) color = "#7c8294";
    else if (/^["'<]/.test(t)) color = "#a5df93";
    else if (/^\s*#/.test(t)) color = "#e5a0ff";
    else if (/^\d/.test(t)) color = "#ffb579";
    else if (cBuiltins.test(t)) color = "#88c9ff";
    else if (/^(NULL|FILE|stdin|stdout|stderr|size_t|bool|true|false)$/.test(t))
      color = "#7dd3fc";
    else if (
      /^(void|int|char|short|long|float|double|unsigned|signed|const|static|extern|volatile|register|auto|typedef|struct|union|enum|sizeof|return|if|else|switch|case|default|for|while|do|break|continue|goto)$/.test(
        t,
      )
    )
      color = "#da9aff";
    else color = "#88c9ff";
    return (
      <span key={i} style={{ color }}>
        {t}
      </span>
    );
  });
}
function Editor({ lesson, full, onGrade, onEdit, onError }) {
  const { project, report } = useSandbox();
  const key = project?.key ?? (full ? "playground" : "code" + lesson.id);
  const starter = project?.code ?? lesson.code;
  const sample = project?.stdin ?? lesson.input;
  const inputKey = "stdin_" + key;
  const trials = !project && !full ? inputTrials[lesson.id] : null;
  const [code, C] = state(() => storageGet(key, starter)),
    [input, I] = state(() => storageGet(inputKey, sample)),
    [busy, B] = state(false),
    [out, O] = state(""),
    [copied, P] = state(false);
  const trial = trials?.find(([,value]) => value === input);
  useNivoEditor(() => ({
    code,
    diagnostic: out?.match(/^.*(?:error:|warning:).*$/gmi)?.slice(0, 3).join("\n"),
  }));
  const worker = useRef(),
    timer = useRef(),
    pre = useRef(),
    numbers = useRef();
  function stop() {
    worker.current?.terminate();
    worker.current = null;
    clearTimeout(timer.current);
    B(false);
  }
  effect(() => () => stop(), []);
  useProjectRun(code, run, input);
  function run() {
    if (busy) {
      stop();
      report?.("Run stopped");
      O("Stopped.");
      return;
    }
    onEdit?.();
    B(true);
    report?.("Running · Preparing Clang…");
    O("Preparing Clang… First run downloads about 29 MB.");
    const w = (worker.current ??= new Worker(
      new URL("../server/worker.js", import.meta.url),
      { type: "module" },
    ));
    function timeout(ms) {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        stop();
        report?.("Run timed out · Try again");
        O("Time limit reached.");
        onError?.(ms === 12000 ? "timeout" : "download");
      }, ms);
    }
    timeout(120000);
    w.onerror = () => {
      stop();
      report?.("Compiler unavailable · Try again");
      O("Could not load compiler. Please retry.");
      onError?.("download");
    };
    w.onmessage = ({ data }) => {
      if (data.ready) {
        O(onGrade ? "Checking test cases…" : "Running…");
        timeout(12000);
      } else {
        clearTimeout(timer.current);
        B(false);

        if (data.results) {
          O("");
          onGrade(
            data.results.map((r, i) => ({
              ...r,
              runtime: !r.ok,
              ok: r.ok && matches(r.output, lesson.tests[i].output),
            })),
          );
        } else {
          report?.(programResult(project,code,data.ok,data.result,input));
          O(data.result);
          if (onGrade) onError?.(data.result);
        }
      }
    };
    w.postMessage({ code, input, tests: lesson.tests?.map((t) => t.input) });
  }
  const height = full
    ? 380
    : Math.max(188, Math.min(390, code.split("\n").length * 25 + 36));
  return (
    <section className="editor">
      <div className="bar">
        <i />
        <i />
        <i />
        <span>main.c</span>
        <div className="grow" />
        <button
          title="Reset code"
          aria-label="Reset code"
          disabled={busy}
          onClick={() => {
            onEdit?.();
            C(starter);
            I(sample);
            O("");
            storageRemove(key);
            storageRemove(inputKey);
          }}
        >
          <RotateCcw aria-hidden="true" />
        </button>
        <button
          title="Copy code"
          aria-label="Copy code"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(code);
              P(true);
              setTimeout(() => P(false), 1400);
            } catch {
              O(
                "Could not copy code automatically. Select and copy it manually.",
              );
            }
          }}
        >
          {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
        </button>
        <button className="orange" onClick={run}>
          {busy ? <Square /> : <Play fill="currentColor" />}
          {busy ? "Stop" : onGrade ? "Check code" : "Run code"}
        </button>
      </div>
      <div className="source" style={{ height }}>
        <pre ref={numbers}>
          {code
            .split("\n")
            .map((_, i) => i + 1)
            .join("\n")}
        </pre>
        <pre ref={pre}>{highlight(code + "\n")}</pre>
        <textarea
          id="c-source-code"
          name="source"
          spellCheck={false}
          aria-label="C source code"
          readOnly={busy}
          wrap="off"
          value={code}
          onScroll={(e) => {
            pre.current.scrollTop = numbers.current.scrollTop =
              e.target.scrollTop;
            pre.current.scrollLeft = e.target.scrollLeft;
          }}
          onKeyDown={(e) => {
            if (
              busy ||
              e.nativeEvent.isComposing ||
              e.altKey ||
              e.ctrlKey ||
              e.metaKey ||
              e.shiftKey
            )
              return;
            const el = e.currentTarget;
            const start = el.selectionStart,
              end = el.selectionEnd;
            if (e.key === "Tab" && start === end) {
              e.preventDefault();
              const next = code.slice(0, start) + "    " + code.slice(end);
              onEdit?.();
              O("");
              C(next);
              storageSet(key, next);
              requestAnimationFrame(() => {
                el.selectionStart = el.selectionEnd = start + 4;
              });
            } else if (e.key === "Enter" && !e.shiftKey) {
              const lineStart = code.lastIndexOf("\n", start - 1) + 1;
              const currentLine = code.slice(lineStart, start);
              const indent = currentLine.match(/^\s*/)?.[0] || "";
              const extra = /\{\s*$/.test(currentLine) ? "    " : "";
              if (indent || extra) {
                e.preventDefault();
                const insert = "\n" + indent + extra;
                const next = code.slice(0, start) + insert + code.slice(end);
                onEdit?.();
                O("");
                C(next);
                storageSet(key, next);
                requestAnimationFrame(() => {
                  el.selectionStart = el.selectionEnd = start + insert.length;
                });
              }
            }
          }}
          onChange={(e) => {
            onEdit?.();
            O("");
            C(e.target.value);
            storageSet(key, e.target.value);
          }}
        />
      </div>
      {!onGrade && (
        <details open={!!lesson.input || full}>
          <summary>Program input (stdin)</summary>
          {trials && (
            <div className="inputTrials" role="group" aria-label="Try sample inputs">
              {trials.map(([label,value])=>
                <button key={label} type="button" disabled={busy} aria-pressed={input===value}
                  onClick={()=>{O("");I(value);storageSet(inputKey,value)}}>{label}</button>)}
              {trial && <p>With the original code · {trial[2]}</p>}
            </div>
          )}
          <textarea
            id="c-stdin-input"
            name="stdin"
            aria-label="Program input"
            placeholder="Enter input before running"
            value={input}
            readOnly={busy}
            onChange={(e) => {
              onEdit?.();
              O("");
              I(e.target.value);
              storageSet(inputKey, e.target.value);
            }}
          />
        </details>
      )}
      {out && (
        <pre className="out" aria-live="polite">
          {out}
        </pre>
      )}
    </section>
  );
}
function App() {
  const [initialRoute] = state(parseUrlRoute);
  const [dark, D] = state(() => storageGet("theme") === "dark"),
    [p, set] = state(() => {
      const saved = read();
      if (initialRoute.page === "Course" && initialRoute.lessonId !== null) {
        return {
          ...saved,
          current: initialRoute.lessonId,
          tab: initialRoute.tab,
        };
      }
      return saved;
    }),
    [open, A] = state(() => {
      const c =
        initialRoute.page === "Course" && initialRoute.lessonId !== null ? initialRoute.lessonId : read().current;
      return [c === 0 ? 0 : (lessons[c]?.module ?? 0)];
    }),
    [page, V] = state(initialRoute.page),
    [modal, M] = state(""),
    [signingOut, setSigningOut] = state(false),
    [cfg, F] = state({}),
    [guest, enter] = state(false),
    [drawer, S] = state(false),
    [msg, T] = state("");
  const [demo, setDemo] = state(null);
  const [hubCategory, setHubCategory] = state(libraryView);
  const [findTrack, setFindTrack] = state(() => history.state?.findTrack || "");
  function selectCategory(category, track = "") {
    if (category === hubCategory) return;
    // Card transitions only apply to the three views that share course cards.
    // Avoid snapshotting the full dashboard or animating a lazy loading fallback.
    const grid = ["all", "hardware", "software"];
    const change = grid.includes(category) && grid.includes(hubCategory) ? changeCategory : update => update();
    change(() => {
      setFindTrack(track);
      setHubCategory(category);
      history.pushState({ ...history.state, finder: null, findTrack: track }, "", libraryUrl(category));
    });
  }
  const [celebrateC, setCelebrateC] = state(false);
  const [activeTrack, setActiveTrack] = state(() => {
    if (initialRoute.page === "Git") return "git";
    if (initialRoute.page === "Java") return "java";
    if (initialRoute.page === "STM32") return "stm32";
    if (initialRoute.page === "RPi" || initialRoute.page === "OS") return "rpi";
    if (initialRoute.page === "Python") return "python";
    if (initialRoute.page === "Arduino") return "arduino";
    if (initialRoute.page === "Pico") return "pico";
    if (initialRoute.page === "ESP32") return "esp32";
    if (initialRoute.page === "Compiler" && initialRoute.track)
      return initialRoute.track;
    const stored = storageGet("activeTrack");
    return ["python", "rpi", "git", "java", "stm32", "arduino", "esp32", "pico"].includes(stored) ? stored : "c";
  });
  const [ardLessonId, setArdLessonId] = state(() =>
    initialRoute.page === "Arduino" && initialRoute.lessonId !== null
      ? initialRoute.lessonId
      : boardProgress("arduino").current,
  );
  const [ardTab, setArdTab] = state(() =>
    initialRoute.page === "Arduino" ? initialRoute.tab : "lesson",
  );
  const [espLessonId, setEspLessonId] = state(() =>
    initialRoute.page === "ESP32" && initialRoute.lessonId !== null
      ? initialRoute.lessonId
      : boardProgress("esp32").current,
  );
  const [espTab, setEspTab] = state(() =>
    initialRoute.page === "ESP32" ? initialRoute.tab : "lesson",
  );
  const [picoProgress, setPicoProgress] = state(readPico);
  const [picoId, setPicoId] = state(() =>
    initialRoute.page === "Pico"
      ? (initialRoute.labId ?? picoProgress.current)
      : picoProgress.current,
  );
  const picoSaved = picoProgress.saved;
  const [picoTab, setPicoTab] = state(() =>
    initialRoute.page === "Pico" ? initialRoute.tab : "lesson",
  );
  const [pyProgress, setPyProgress] = state(readPython);
  const [pyId, setPyId] = state(() =>
    initialRoute.page === "Python"
      ? (initialRoute.lessonId ?? pyProgress.current)
      : pyProgress.current,
  );
  const pySaved = pyProgress.saved;
  const [pyTab, setPyTab] = state(() =>
    initialRoute.page === "Python" ? initialRoute.tab : "lesson",
  );
  function openPython(n = pyId, nextTab = "lesson") {
    setPyTab(nextTab);
    setDemo(null);
    setActiveTrack("python");
    setPyId(n);
    V("Python");
    syncUrl("Python", n, nextTab);
    window.scrollTo(0, 0);
  }
  function pythonSimulator() {
    setDemo(null);
    setActiveTrack("python");
    V("Compiler");
    syncUrl("Compiler", pyId, "lesson", false, "python");
    window.scrollTo(0, 0);
  }
  const [rpiProgress, setRpiProgress] = state(readRpi);
  const [rpiId, setRpiId] = state(() =>
    initialRoute.page === "RPi" ? (initialRoute.lessonId ?? rpiProgress.current) : rpiProgress.current,
  );
  const rpiSaved = rpiProgress.saved;
  const [rpiTab, setRpiTab] = state(() =>
    initialRoute.page === "RPi" ? initialRoute.tab : "lesson",
  );
  function openRpi(n = rpiId, nextTab = "lesson") {
    setRpiTab(nextTab);
    setDemo(null);
    setActiveTrack("rpi");
    setRpiId(n);
    V("RPi");
    syncUrl("RPi", n, nextTab);
    window.scrollTo(0, 0);
  }
  function rpiSimulator() {
    setDemo(null);
    setActiveTrack("rpi");
    V("Compiler");
    syncUrl("Compiler", rpiId, "lesson", false, "rpi");
    window.scrollTo(0, 0);
  }
  const [osProgress, setOsProgress] = state(() => readTrack("codnivo_os_progress", osLessons));
  const [osId, setOsId] = state(() => initialRoute.page === "OS" ? (initialRoute.lessonId ?? osProgress.current) : osProgress.current);
  const [osTab, setOsTab] = state(() =>
    initialRoute.page === "OS" && initialRoute.tab === "notes" ? "notes" : "lesson",
  );
  function openOS(n = osId, nextTab = "lesson") {
    setOsTab(nextTab);
    setDemo(null);
    setActiveTrack("rpi");
    setOsId(n);
    V("OS");
    syncUrl("OS", n, nextTab);
    window.scrollTo(0, 0);
  }
  const [gitProgress, setGitProgress] = state(() => readTrack("codnivo_git_progress", gitLessons));
  const [javaProgress, setJavaProgress] = state(() => readTrack("codnivo_java_progress", javaLessons));
  const [stm32Progress, setStm32Progress] = state(() => readTrack("codnivo_stm32_progress", stm32Lessons));
  const gitSaved = gitProgress.saved;
  const javaSaved = javaProgress.saved;
  const stm32Saved = stm32Progress.saved;
  const [gitId, setGitId] = state(() => initialRoute.page === "Git" ? (initialRoute.lessonId ?? gitProgress.current) : gitProgress.current);
  const [javaId, setJavaId] = state(() => initialRoute.page === "Java" ? (initialRoute.lessonId ?? javaProgress.current) : javaProgress.current);
  const [stm32Id, setStm32Id] = state(() => initialRoute.page === "STM32" ? (initialRoute.lessonId ?? stm32Progress.current) : stm32Progress.current);
  const [gitTab, setGitTab] = state(() => initialRoute.page === "Git" ? initialRoute.tab : "lesson");
  const [javaTab, setJavaTab] = state(() => initialRoute.page === "Java" ? initialRoute.tab : "lesson");
  const [stm32Tab, setStm32Tab] = state(() => initialRoute.page === "STM32" ? initialRoute.tab : "lesson");
  function openGit(n = gitId, nextTab = "lesson") { setGitTab(nextTab); setDemo(null); setActiveTrack("git"); setGitId(n); V("Git"); syncUrl("Git", n, nextTab); window.scrollTo(0, 0); }
  function openJava(n = javaId, nextTab = "lesson") { setJavaTab(nextTab); setDemo(null); setActiveTrack("java"); setJavaId(n); V("Java"); syncUrl("Java", n, nextTab); window.scrollTo(0, 0); }
  function openStm32(n = stm32Id, nextTab = "lesson") { setStm32Tab(nextTab); setDemo(null); setActiveTrack("stm32"); setStm32Id(n); V("STM32"); syncUrl("STM32", n, nextTab); window.scrollTo(0, 0); }
  function gitSimulator() { setDemo(null); setActiveTrack("git"); V("Compiler"); syncUrl("Compiler", gitId, "lesson", false, "git"); window.scrollTo(0, 0); }
  function javaSimulator() { setDemo(null); setActiveTrack("java"); V("Compiler"); syncUrl("Compiler", javaId, "lesson", false, "java"); window.scrollTo(0, 0); }
  function stm32Simulator() { setDemo(null); setActiveTrack("stm32"); V("Compiler"); syncUrl("Compiler", stm32Id, "lesson", false, "stm32"); window.scrollTo(0, 0); }
  function openPico(n = picoId, nextTab = "lesson") {
    setPicoTab(nextTab);
    setDemo(null);
    setActiveTrack("pico");
    setPicoId(n);
    V("Pico");
    syncUrl("Pico", n, nextTab);
    window.scrollTo(0, 0);
  }
  function picoSimulator() {
    setDemo(null);
    setActiveTrack("pico");
    V("Compiler");
    syncUrl("Compiler", picoId, "lesson", false, "pico");
    window.scrollTo(0, 0);
  }
  const [ardSaved, setArdSaved] = state(readArdSaved);
  const [ardMeta, setArdMeta] = state(null);
  const [espSaved, setEspSaved] = state(readEspSaved);
  const [espMeta, setEspMeta] = state(null);
  const [preference, choose] = state(() => storageGet("platform", "Browser"));
  effect(() => {
    storageSet("activeTrack", activeTrack);
  }, [activeTrack]);
  effect(() => {
    if (page === "Bookmarks") {
      const list = readArdSaved();
      setArdSaved(list);
      if (list.length && !ardMeta) {
        import("./courses/arduino/arduino-course.js")
          .then((mod) => setArdMeta(mod.arduinoLessons))
          .catch(() => {});
      }
      const espList = readEspSaved();
      setEspSaved(espList);
      if (espList.length && !espMeta) {
        import("./courses/esp32/esp32-course.js")
          .then((mod) => setEspMeta(mod.esp32Lessons))
          .catch(() => {});
      }
    }
  }, [page, ardMeta, espMeta]);
  const { current: id, saved, done } = p,
    l = lessons[id],
    m = l.module,
    module = modules[m],
    key = module.key,
    user = cfg.user,
    platform = routeFor(id, preference),
    order = sequence(platform),
    position = order.indexOf(l.primary),
    previous = order[position - 1],
    next = order[position + 1],
    guides = setups[platform],
    isGuide = guides.includes(id),
    count = core.filter((item) => done.includes(item.id)).length,
    grades = p.grades ?? {},
    tab = p.tab ?? "lesson",
    reviewing = tab !== "lesson",
    atEnd = next === undefined || lessons[next].module !== m,
    nextModule = modules[m + 1]?.items[0].id,
    record = grades[key] ?? {},
    result = score(key, record),
    reviewCount = modules.filter((mod) => {
      const end = mod.key;
      return score(end, grades[end]).complete;
    }).length,
    completedModules = modules.filter(
      (mod, i) =>
        score(mod.key, grades[mod.key]).complete &&
        core.every((item) => item.module !== i || done.includes(item.id)),
    ).length,
    percent =
      Math.round(
        ((count + reviewCount) / (core.length + modules.length)) * 1000,
      ) / 10;
  const cComplete = count === core.length && reviewCount === modules.length;
  const cCelebKey =
    "codnivo_celebrated_c:" + (user?.email ? user.email.toLowerCase() : "guest");
  effect(() => {
    if (!cComplete || (!user && !guest)) return;
    if (storageGet(cCelebKey) === "1") return;
    storageSet(cCelebKey, "1");
    setCelebrateC(true);
  }, [cComplete, cCelebKey, user, guest]);
  const outline = useRef(null);
  effect(() => {
    const panel = outline.current;
    const row = panel?.querySelector('.module > button[aria-expanded="true"]');
    if (!row || !panel.clientHeight) return;
    const top =
      row.getBoundingClientRect().top - panel.getBoundingClientRect().top;
    const inset = panel.querySelector(".modulePicker").offsetHeight;
    if (top < inset || top + row.offsetHeight + 90 > panel.clientHeight)
      panel.scrollTop += top - inset - 6;
  }, [open, page, drawer, guest, user]);
  const latest = useRef(p);
  function grade({ index, points, answers }) {
    const all = latest.current.grades ?? {};
    const record = { ...all[key] };
    if (answers) {
      record.answers = answers;
      recordStudy(user?.email?.toLowerCase() || "guest", Object.fromEntries(
        assessments[key].quiz.map((q, i) => ["c:" + key + ":" + i, q.options[answers[i]] === q.answer]),
      ));
    }
    else {
      const passed = [...(record.passed ?? [0, 0])];
      passed[index] = Math.max(passed[index], points);
      record.passed = passed;
    }
    update({ grades: { ...all, [key]: record } });
  }
  function forward() {
    if (atEnd) go(id, "quiz");
    else if (next !== undefined) go(next, tab === "notes" ? "notes" : "lesson");
  }

  effect(() => {
    if (platform !== preference) {
      choose(platform);
      storageSet("platform", platform);
    }
  }, [platform, preference]);
  function selectPlatform(e) {
    const key = e.target.value;
    storageSet("platform", key);
    choose(key);
    // Keep learners on their current lesson when already past setup.
    if (isGuide && !setups[key].includes(id)) go(setups[key][0] ?? 11);
  }
  const dialog = useRef(),
    queue = useRef(Promise.resolve()),
    queuedSave = useRef(null),
    saving = useRef(false),
    articleHeading = useRef(null),
    navigated = useRef(false);
  function syncUrl(nextPage, lessonId, nextTab, replace = false, nextTrack = null) {
    const url = nextPage === "Library" ? location.pathname + libraryUrl(hubCategory) : buildUrl(
      nextPage,
      lessonId,
      nextTab,
      nextTrack ?? (nextPage === "Compiler" ? activeTrack : null),
    );
    if (url === location.pathname + location.search) return;
    const nextState = {
      ...history.state,
      finder: null,
      openCourse: nextPage === "Course",
    };
    if (replace) history.replaceState(nextState, "", url);
    else history.pushState(nextState, "", url);
  }
  function showLibrary(openCourse = false) {
    const nextPage = openCourse ? "Course" : "Library";
    syncUrl(nextPage, latest.current.current, latest.current.tab);
    setDemo(null);
    S(false);
    V(nextPage);
    window.scrollTo(0, 0);
  }
  function login(u, restoring = false) {
    enter(false);
    const route = parseUrlRoute();
    const data = normalize(u?.progress || read());
    const target =
      restoring && route.hasDeepLink ? route.page : u ? "Library" : "Course";
    if (restoring && route.page === "RPi") {
      setActiveTrack("rpi");
      if (route.lessonId !== null) setRpiId(route.lessonId);
      setRpiTab(route.tab);
    } else if (restoring && route.page === "Python") {
      setActiveTrack("python");
      if (route.lessonId !== null) setPyId(route.lessonId);
      setPyTab(route.tab);
    } else if (restoring && route.page === "Arduino") {
      setActiveTrack("arduino");
      if (route.lessonId !== null) setArdLessonId(route.lessonId);
      setArdTab(route.tab);
    } else if (restoring && route.page === "ESP32") {
      setActiveTrack("esp32");
      if (route.lessonId !== null) setEspLessonId(route.lessonId);
      setEspTab(route.tab);
    } else if (restoring && route.page === "Compiler" && route.track) {
      setActiveTrack(route.track);
    } else if (restoring && route.page === "Course" && route.lessonId !== null) {
      data.current = route.lessonId;
      data.tab = route.tab;
    }
    V(target);
    setDemo(null);
    S(false);
    if (u && !(restoring && route.hasDeepLink))
      syncUrl(
        target,
        target === "Arduino"
          ? (route.lessonId ?? ardLessonId ?? 0)
          : target === "ESP32"
            ? (route.lessonId ?? espLessonId ?? 0)
            : data.current,
        target === "Arduino" || target === "ESP32" ? route.tab : data.tab,
        true,
        target === "Compiler" ? (route.track ?? activeTrack) : null,
      );
    else if (!u) history.replaceState(null, "", location.pathname);
    T("");
    F((old) => ({ ...old, user: u }));
    latest.current = data;
    set(data);
    A([lessons[data.current].module]);
    M("");
    if (u && !u.progress) {
      enqueue(data, true);
    }
  }
  async function signOut(everywhere) {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await queue.current;
      await api(everywhere ? "logout-all" : "logout", {});
      login(null);
    } catch {
      M("");
      T("Could not confirm sign-out. Refresh and try again.");
    } finally {
      setSigningOut(false);
    }
  }
  function startGuest(lessonId = null) {
    enter(true);
    if (Number.isInteger(lessonId) && lessons[lessonId]) {
      setActiveTrack("c");
      update({ current: lessonId, tab: "lesson" });
      A([lessons[lessonId].module]);
      V("Course");
      syncUrl("Course", lessonId, "lesson", true);
      window.scrollTo(0, 0);
      return;
    }
    const route = parseUrlRoute();
    const nextPage = route.hasDeepLink ? route.page : "Library";
    V(nextPage);
    if(!route.hasDeepLink) syncUrl(nextPage, latest.current.current, latest.current.tab, true);
  }
  effect(() => {
    let active = true;
    api("me")
      .then((c) => {
        if(!active)return;
        F({ ...c, ready: true });
        if (c.user) login(c.user, true);
        else if (initialRoute.hasDeepLink) startGuest();
      })
      .catch(() => {
        if(!active)return;
        F({ ready: true, offline: true });
        if (initialRoute.hasDeepLink) startGuest();
      });
    return () => {active=false;};
  }, []);
  effect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    storageSet("theme", dark ? "dark" : "light");
  }, [dark]);
  effect(() => {
    if (!dialog.current) return;
    if (modal && !dialog.current.open) dialog.current.showModal();
    else if (!modal && dialog.current.open) dialog.current.close();
  }, [modal]);
  effect(() => {
    const pop = () => {
      const route = parseUrlRoute();
      if (route.page === "Library") {
        setHubCategory(libraryView());
        setFindTrack(history.state?.findTrack || "");
      }
      navigated.current = true;
      if (route.page === "OS") {
        setOsTab(route.tab === "notes" ? "notes" : "lesson");
        setActiveTrack("rpi");
        setOsId(route.lessonId ?? readTrack("codnivo_os_progress", osLessons).current);
      } else if (route.page === "Git") {
        setActiveTrack("git");
        setGitId(route.lessonId ?? readTrack("codnivo_git_progress", gitLessons).current);
        setGitTab(route.tab);
      } else if (route.page === "Java") {
        setActiveTrack("java");
        setJavaId(route.lessonId ?? readTrack("codnivo_java_progress", javaLessons).current);
        setJavaTab(route.tab);
      } else if (route.page === "STM32") {
        setActiveTrack("stm32");
        setStm32Id(route.lessonId ?? readTrack("codnivo_stm32_progress", stm32Lessons).current);
        setStm32Tab(route.tab);
      } else if (route.page === "RPi") {
        setActiveTrack("rpi");
        setRpiId(route.lessonId ?? readRpi().current);
        setRpiTab(route.tab);
      } else if (route.page === "Python") {
        setActiveTrack("python");
        setPyId(route.lessonId ?? readPython().current);
        setPyTab(route.tab);
      } else if (route.page === "Pico") {
        setActiveTrack("pico");
        setPicoId(route.labId ?? readPico().current);
        setPicoTab(route.tab);
      } else if (route.page === "Arduino") {
        setActiveTrack("arduino");
        if (route.lessonId !== null) setArdLessonId(route.lessonId);
        setArdTab(route.tab);
      } else if (route.page === "ESP32") {
        setActiveTrack("esp32");
        if (route.lessonId !== null) setEspLessonId(route.lessonId);
        setEspTab(route.tab);
      } else if (route.page === "Compiler" && route.track) {
        setActiveTrack(route.track);
      } else if (route.page === "Course" && route.lessonId !== null) {
        setActiveTrack("c");
        update({ current: route.lessonId, tab: route.tab });
        A([lessons[route.lessonId].module]);
      }
      V(route.page);
      setDemo(null);
      S(false);
    };
    if (!guest && !user) return;
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, [guest, user]);
  effect(() => {
    if (!navigated.current) return;
    navigated.current = false;
    const heading =
      articleHeading.current ?? document.querySelector("article h1");
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }, [id, tab, page]);
  // Hold just the latest complete snapshot while a previous write is in flight.
  function enqueue(data, importingGuest = false) {
    queuedSave.current = data;
    if (saving.current) return;
    saving.current = true;
    queue.current = (async () => {
      try {
        while (queuedSave.current) {
          const snapshot = queuedSave.current;
          queuedSave.current = null;
          try {
            await api("progress", snapshot);
            if (importingGuest) {
              storageRemove("guest");
              importingGuest = false;
            }
          } catch {
            if (!queuedSave.current) T("Progress could not sync. Check your connection before leaving.");
          }
        }
      } finally {
        saving.current = false;
      }
    })();
  }
  function update(changes) {
    const data = { ...latest.current, ...changes };
    latest.current = data;
    set(data);
    if (!user) storageSet("guest", JSON.stringify(data));
    else enqueue(data);
  }
  function go(n, tab = "lesson") {
    navigated.current = true;
    setActiveTrack("c");
    update({ current: n, tab });
    syncUrl("Course", n, tab);
    A([lessons[n].module]);
    V("Course");
    S(false);
    window.scrollTo(0, 0);
  }
  function toggle(key, n) {
    const list = latest.current[key] ?? [];
    if (key === "done" && !list.includes(n)) recordStudy(user?.email?.toLowerCase() || "guest");
    update({
      [key]: list.includes(n) ? list.filter((i) => i !== n) : [...list, n],
    });
  }
  const signedOut = !user && !guest;
  effect(() => {
    const title = signedOut ? "Learn programming and electronics in 3D"
      : page === "Library" ? ({ learning: "My learning", find: "Find lessons", notes: "Notes and labs", contact: "Contact" }[hubCategory] || "Course library")
      : page === "Compiler" ? "Sandbox · " + activeTrack.toUpperCase()
      : page === "Course" ? "C · " + l.title
      : page === "OS" ? "Operating Systems · " + osLessons[osId].title
      : page === "RPi" ? "Raspberry Pi 4" : page;
    document.title = title + " | Codnivo";
  }, [signedOut, page, hubCategory, activeTrack, l.title, osId]);
  // A deep link should never instantiate the sign-in scene while /me is pending.
  if (signedOut && !cfg.ready && initialRoute.hasDeepLink)
    return <main role="status" className="routeLoading"><img src="/mark.svg" alt="" /> Opening Codnivo…</main>;
  if (signedOut)
    return (
      <Auth
        config={cfg}
        login={login}
        guest={startGuest}
        dark={dark}
        toggle={() => D(!dark)}
      />
    );
  const resume = activeTrack !== "c" || count > 0 || id > 0 || reviewing;
  const currentActivity = {
    c: "C Programming · " + l.title,
    python: "Python 3 · " + (pythonLessons[pyId]?.title ?? "Lesson 01"),
    java: "Java · " + (javaLessons[javaId]?.title ?? "Lesson 01"),
    git: "Git & GitHub · " + (gitLessons[gitId]?.title ?? "Lesson 01"),
    stm32: "STM32 Nucleo · " + (stm32Lessons[stm32Id]?.title ?? "Lab 01"),
    rpi: "Raspberry Pi 4 · " + (rpiLessons[rpiId]?.title ?? "Lab 01"),
    arduino: "Arduino Uno R3 · Lab " + pad(ardLessonId ?? 0),
    esp32: "ESP32 DevKit V1 · Lab " + pad(espLessonId ?? 0),
    pico: "Raspberry Pi Pico · " + picoLessons[picoId]?.title,
  }[activeTrack];
  function openStudyItem({ track, id: item }) {
    if (track === "c") return go(item);
    if (track === "python") return openPython(item);
    if (track === "java") return openJava(item);
    if (track === "os") return openOS(item);
    if (track === "git") return openGit(item);
    if (track === "stm32") return openStm32(item);
    if (track === "rpi") return openRpi(item);
    if (track === "pico") return openPico(item);
    const esp = track === "esp32";
    setActiveTrack(track);
    setDemo(null);
    if (esp) { setEspLessonId(item); setEspTab("lesson"); }
    else { setArdLessonId(item); setArdTab("lesson"); }
    V(esp ? "ESP32" : "Arduino");
    syncUrl(esp ? "ESP32" : "Arduino", item, "lesson");
    window.scrollTo(0, 0);
  }
  function navigate(name) {
    setDemo(null);
    if (name === "OS") return openOS();
    if (name === "Git") return openGit();
    if (name === "Java") return openJava();
    if (name === "STM32") return openStm32();
    if (name === "RPi") return openRpi();
    if (name === "Python") return openPython();
    if(name==="Pico")return openPico();
    if (name === "Course") setActiveTrack("c");
    else if (name === "Arduino") setActiveTrack("arduino");
    else if (name === "ESP32") setActiveTrack("esp32");
    V(name);
    syncUrl(
      name,
      name === "Arduino"
        ? (ardLessonId ?? 0)
        : name === "ESP32"
          ? (espLessonId ?? 0)
          : id,
      name === "Arduino"
        ? ardTab
        : name === "ESP32"
          ? espTab
          : tab,
      false,
      name === "Compiler" ? activeTrack : null,
    );
    S(false);
    scrollTo(0, 0);
  }
  const courseOptions = [
    ["Course", BookOpen, "C"],
    ["Python", CodeXml, "Python"],
    ["Java", CodeXml, "Java"],
    ["Git", CodeXml, "Git"],
    ["OS", Terminal, "OS · Linux"],
    ["Arduino", Cpu, "Arduino"],
    ["ESP32", Cpu, "ESP32"],
    ["Pico", Cpu, "Pico"],
    ["STM32", Cpu, "STM32"],
    ["RPi", Cpu, "Pi 4"],
  ];
  const currentCourse = courseOptions.find(([name]) => name === page);
  const navButton = (name, Icon, label) => (
    <button className={page === name ? "active" : ""} aria-current={page === name ? "page" : undefined}
      onClick={() => navigate(name)}><Icon aria-hidden="true" />{label}</button>
  );
  return (
    <>
      <header>
        <div className="wrap">
          <button className="brand" onClick={() => showLibrary(false)}>
            <img alt="" src="/mark.svg" />
            Codnivo
          </button>
          <MotionRail as="nav" selected={page} aria-label="Learning workspace">
            {navButton("Library", Layers, "Courses")}
            <select className="trackSelect" aria-label="Switch course" aria-current={currentCourse ? "page" : undefined}
              value={currentCourse?.[0] || ""} onChange={e => navigate(e.target.value)}>
              <option value="" disabled>Jump to</option>
              {["Software", "Hardware labs"].map((category, i) => (
                <optgroup key={category} label={category}>
                  {(i ? courseOptions.slice(5) : courseOptions.slice(0, 5)).map(([name, , text]) => (
                    <option key={name} value={name}>{text}</option>
                  ))}
                </optgroup>
              ))}
            </select>
            {navButton("Compiler", Terminal, "Sandbox")}
            {navButton("Bookmarks", Bookmark, "Saved")}
          </MotionRail>
          <div className="account">
            <a
              className="bmcHeaderBtn"
              href="https://buymeacoffee.com/rohith2005"
              target="_blank"
              rel="noopener noreferrer"
              title="Buy me a coffee — Support Codnivo"
              aria-label="Buy me a coffee — Support Codnivo"
            >
              <Coffee aria-hidden="true" />
            </a>
            <button
              title="Toggle theme"
              aria-label="Toggle theme"
              onClick={() => D(!dark)}
            >
              {dark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
            </button>

            <button
              className="signin"
              onClick={() => (user ? M("account") : enter(false))}
            >
              {user ? user.name : "Sign in"}
            </button>
          </div>
        </div>
      </header>
      {(page === "Library" || page === "Bookmarks") && (
        <a
          className="bmcFloat"
          href="https://buymeacoffee.com/rohith2005"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Buy me a coffee — Support Codnivo"
        >
          <Coffee aria-hidden="true" />
          <span>Buy me a coffee</span>
        </a>
      )}
      {msg && (
        <button className="notice" onClick={() => T("")}>
          {msg} <X />
        </button>
      )}
      {page === "Library" ? (
        <main className="featuredHub">
          <section className="featuredHead blueprint">
            <div>
              <div className="academyKicker">Codnivo <i/> {courseOptions.length} courses</div>
              <h1 className="featuredTitle">
                {user ? "Welcome, " + (user.name || "Learner").split(" ")[0] : "Course library"}
              </h1>
              <p>{resume ? currentActivity : "Write your first program, then debug a 3D circuit."}</p>
              <button
                type="button"
                className="featuredPrimaryBtn"
                onClick={() => {
                  if (activeTrack === "git") return openGit();
                  if (activeTrack === "java") return openJava();
                  if (activeTrack === "stm32") return openStm32();
                  if (activeTrack === "rpi") return openRpi();
                  if (activeTrack === "python") return openPython();
                  if (activeTrack === "pico") return openPico();
                  if (activeTrack === "c") return go(id, "lesson");
                  const esp = activeTrack === "esp32";
                  const name = esp ? "ESP32" : "Arduino";
                  setDemo(null);
                  if (esp) setEspTab("lesson");
                  else setArdTab("lesson");
                  V(name);
                  syncUrl(name, (esp ? espLessonId : ardLessonId) ?? 0, "lesson");
                  window.scrollTo(0, 0);
                }}
              >
                {resume ? "Continue where you left off" : "Start your first course"}
                <ArrowRight aria-hidden="true" />
              </button>
            </div>
            {hubCategory === "all" || hubCategory === "hardware" || hubCategory === "software" ? <Chip /> : <Studio small />}
          </section>

          <div className="galleryKpiStrip" aria-label="Curriculum overview">
            <div>
              <b>{courseOptions.length}</b>
              <span>Full tracks</span>
            </div>
            <div>
              <b>
                {core.length +
                  pythonLessons.length +
                  javaLessons.length +
                  gitLessons.length +
                  (ardMeta?.length ?? 37) +
                  (espMeta?.length ?? 26) +
                  picoLessons.length +
                  stm32Lessons.length +
                  rpiLessons.length + osLessons.length}
              </b>
              <span>Core lessons &amp; labs</span>
            </div>
            <div>
              <b>{progressionStats().totalLabs}</b>
              <span>Industry mastery labs</span>
            </div>
            <div>
              <b>5</b>
              <span>Live 3D simulators</span>
            </div>
            <div className="kpiWide">
              <b>Beginner → Industry</b>
              <span>Scratch to production engineering in every module</span>
            </div>
          </div>

          <MotionRail selected={hubCategory}
            onKeyDown={event => {
              if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
              event.preventDefault();
              const buttons = Array.from(event.currentTarget.querySelectorAll('[role="tab"]'));
              const index = buttons.indexOf(event.target);
              const next = event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1 :
                (index + (event.key === "ArrowRight" ? 1 : -1) + buttons.length) % buttons.length;
              buttons[next].focus();
              buttons[next].click();
            }}
            className="featuredTabs"
            role="tablist"
            aria-label="Course categories"
          >
            {[
              ["all", "All"],
              ["learning", "My learning"],
              ["find", "Find lessons"],
              ["software", "Software"],
              ["hardware", "Hardware labs"],
              ["notes", "Notes & Labs"],
              ["contact", "Contact me"],
            ].map(([key, text]) => (
              <button
                key={key}
                role="tab"
                aria-selected={hubCategory === key}
                tabIndex={hubCategory === key ? 0 : -1}
                onClick={() => selectCategory(key)}
              >
                {text}
              </button>
            ))}
          </MotionRail>

          {hubCategory === "learning" || hubCategory === "find" ? (
            <Suspense fallback={<p role="status">Loading lessons…</p>}>
              <LearningHub key={hubCategory} view={hubCategory} initialTrack={findTrack}
                learner={user?.email?.toLowerCase() || "guest"} cProgress={p}
                activeTrack={activeTrack} onOpen={openStudyItem}
                onFind={track => selectCategory("find", track)} />
            </Suspense>
          ) : hubCategory === "contact" ? (
            <section
              className="contactDetailsCard"
              aria-labelledby="contact-details-heading"
            >
              <h2 id="contact-details-heading">
                <Mail aria-hidden="true" />
                Contact details
              </h2>
              <p>
                Have a question or feedback about Codnivo? Reach out directly
                below.
              </p>
              <div className="contactRow">
                <div>
                  <span>Email</span>
                  <a
                    className="contactValue"
                    href="mailto:vuppurohith10@gmail.com"
                  >
                    vuppurohith10@gmail.com
                  </a>
                </div>
                <a
                  className="contactAction"
                  href="mailto:vuppurohith10@gmail.com"
                >
                  Send Email
                </a>
              </div>
              <div className="contactRow">
                <div>
                  <span>LinkedIn</span>
                  <a
                    className="contactValue"
                    href="https://www.linkedin.com/in/rohithvuppu/"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    linkedin.com/in/rohithvuppu
                  </a>
                </div>
                <a
                  className="contactAction"
                  href="https://www.linkedin.com/in/rohithvuppu/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open LinkedIn <ExternalLink aria-hidden="true" />
                </a>
              </div>
            </section>
          ) : hubCategory === "notes" ? null : (
            <div className="featuredGrid" role="group" aria-label="Choose a course">
            {(hubCategory === "all" || hubCategory === "software") && (
              <CourseCard
                type="button"
                className="featuredCard"
                onClick={() => {
                  setActiveTrack("c");
                  go(id, "lesson");
                }}
              >
                <div className="featuredCardMedia">
                  <img
                    src="/course-c.jpg"
                    alt="C Programming 3D hexagon badge and code editor"
                    loading="lazy"
                  />
                  <div className="featuredCardSheen" aria-hidden="true" />
                </div>
                <TrackInfo
                  title="C Programming"
                  description="Write, debug and run C17 programs with Clang."
                  completed={count}
                  total={core.length} unit="lessons"
                />
              </CourseCard>
            )}

            {(hubCategory === "all" || hubCategory === "software") && (
              <CourseCard
                type="button"
                className="featuredCard python"
                onClick={() => openPython()}
              >
                <div className="featuredCardMedia">
                  <img
                    src="/course-python.jpg"
                    alt="Python 3 emblem with floating frosted code window"
                    loading="lazy"
                  />
                  <div className="featuredCardSheen" aria-hidden="true" />
                </div>
                <TrackInfo
                  title="Python 3"
                  description="From variables &amp; games to OOP, APIs and PyQt5 desktop apps."
                  completed={pyProgress.done.length}
                  total={pythonLessons.length}
                  unit="lessons"
                />
              </CourseCard>
            )}

            {(hubCategory === "all" || hubCategory === "software") && (
              <CourseCard
                type="button"
                className="featuredCard java"
                onClick={() => openJava()}
              >
                <div className="featuredCardMedia">
                  <img
                    src="/course-java.jpg"
                    alt="Java ceramic coffee cup beside frosted object-oriented class blocks"
                    loading="lazy"
                  />
                  <div className="featuredCardSheen" aria-hidden="true" />
                </div>
                <TrackInfo
                  title="Java"
                  description="71 lessons from variables &amp; OOP to collections, files &amp; threads."
                  completed={javaProgress.done.length}
                  total={javaLessons.length}
                  unit="lessons"
                />
              </CourseCard>
            )}
            {(hubCategory === "all" || hubCategory === "software") && (
              <CourseCard
                type="button"
                className="featuredCard git"
                onClick={() => openGit()}
              >
                <div className="featuredCardMedia">
                  <img
                    src="/course-git.jpg"
                    alt="Git commit branch graph floating beside diff window"
                    loading="lazy"
                  />
                  <div className="featuredCardSheen" aria-hidden="true" />
                </div>
                <TrackInfo
                  title="Git &amp; GitHub"
                  description="Commits, branches, conflicts, rebase, stash &amp; Pull Requests."
                  completed={gitProgress.done.length}
                  total={gitLessons.length}
                  unit="lessons"
                />
              </CourseCard>
            )}
            {(hubCategory === "all" || hubCategory === "software") && (
              <CourseCard type="button" className="featuredCard os" onClick={() => openOS()}>
                <div className="featuredCardMedia">
                  <img src="/course-os.svg" alt="" loading="lazy" />
                  <div className="featuredCardSheen" aria-hidden="true" />
                </div>
                <TrackInfo title="Operating Systems" description="Step through CPU scheduling and paging. Boot Linux and write Bash scripts."
                  completed={osProgress.done.length} total={osLessons.length} unit="lessons" />
              </CourseCard>
            )}
            {(hubCategory === "all" || hubCategory === "hardware") && (
              <CourseCard
                type="button"
                className="featuredCard arduino"
                onClick={() => {
                  setDemo(null);
                  setActiveTrack("arduino");
                  setArdTab("lesson");
                  V("Arduino");
                  syncUrl("Arduino", ardLessonId ?? 0, "lesson");
                  window.scrollTo(0, 0);
                }}
              >
                <div className="featuredCardMedia">
                  <img
                    src="/course-arduino.jpg"
                    alt="Arduino Uno R3 with ultrasonic sensor and servo motor"
                    loading="lazy"
                  />
                  <div className="featuredCardSheen" aria-hidden="true" />
                </div>
                <TrackInfo
                  title="Arduino Uno R3"
                  description="Connect LEDs, sensors and motors with embedded C."
                  completed={boardProgress("arduino").count}
                  total={boardLabs.arduino}
                />
              </CourseCard>
            )}

            {(hubCategory === "all" || hubCategory === "hardware") && (
              <CourseCard
                type="button"
                className="featuredCard esp32"
                onClick={() => {
                  setDemo(null);
                  setActiveTrack("esp32");
                  setEspTab("lesson");
                  V("ESP32");
                  syncUrl("ESP32", espLessonId ?? 0, "lesson");
                  window.scrollTo(0, 0);
                }}
              >
                <div className="featuredCardMedia">
                  <img
                    src="/course-esp32.jpg"
                    alt="ESP32 DevKit V1 Wi-Fi microcontroller with glowing LEDs"
                    loading="lazy"
                  />
                  <div className="featuredCardSheen" aria-hidden="true" />
                </div>
                <TrackInfo
                  title="ESP32 &amp; IoT"
                  description="Read touch inputs and send sensor data over Wi-Fi."
                  completed={boardProgress("esp32").count}
                  total={boardLabs.esp32}
                />
              </CourseCard>
            )}

            {(hubCategory === "all" || hubCategory === "hardware") && (
              <CourseCard
                type="button"
                className="featuredCard pico"
                onClick={() => openPico()}
              >
                <div className="featuredCardMedia">
                  <img src="/course-pico.webp" alt="Green Raspberry Pi Pico with an RP2040 microcontroller" loading="lazy" />
                  <div className="featuredCardSheen" aria-hidden="true" />
                </div>
                <TrackInfo
                  title="Raspberry Pi Pico"
                  description="Use GPIO and PWM to build a smart desk monitor."
                  completed={picoProgress.done.length}
                  total={picoLessons.length}
                />
              </CourseCard>
            )}
            {(hubCategory === "all" || hubCategory === "hardware") && (
              <CourseCard
                type="button"
                className="featuredCard stm32"
                onClick={() => openStm32()}
              >
                <div className="featuredCardMedia">
                  <img
                    src="/course-stm32.jpg"
                    alt="STM32 Nucleo-F401RE ARM Cortex-M4 board with OLED module"
                    loading="lazy"
                  />
                  <div className="featuredCardSheen" aria-hidden="true" />
                </div>
                <TrackInfo
                  title="STM32 Nucleo"
                  description="ARM Cortex-M4 HAL: GPIO, UART, ADC, PWM, DMA, IWDG &amp; Flash."
                  completed={stm32Progress.done.length}
                  total={stm32Lessons.length}
                />
              </CourseCard>
            )}
            {(hubCategory === "all" || hubCategory === "hardware") && (
              <CourseCard
                type="button"
                className="featuredCard rpi"
                onClick={() => openRpi()}
              >
                <div className="featuredCardMedia">
                  <img src="/course-rpi.jpg" alt="Raspberry Pi 4 Model B with 40-pin GPIO and TFT display" loading="lazy" />
                  <div className="featuredCardSheen" aria-hidden="true" />
                </div>
                <TrackInfo
                  title="Raspberry Pi 4"
                  description="Linux GPIO, I²C, SPI TFT LCD, sensors &amp; AI Vision labs."
                  completed={rpiProgress.done.length}
                  total={rpiLessons.length}
                />
              </CourseCard>
            )}

            </div>
          )}

          {(hubCategory === "all" || hubCategory === "notes") && (
            <div className="hubSeparateLists">
              <section className="hubListSection" aria-labelledby="hub-notes-heading">
                <div className="hubListHead">
                  <h2 id="hub-notes-heading">
                    <FileText aria-hidden="true" />
                    Study notes
                  </h2>
                </div>
                <div className="hubQuickGrid">
                  <button
                    type="button"
                    className="hubQuickCard c"
                    onClick={() => {
                      setDemo(null);
                      setActiveTrack("c");
                      go(id, "notes");
                    }}
                  >
                    <span className="hubQuickIcon">
                      <BookOpen aria-hidden="true" />
                    </span>
                    <div className="hubQuickBody">
                      <h3>C Programming Notes</h3>
                      <p>Pointers, memory, structs, files &amp; C17 cheat sheets.</p>
                    </div>
                    <ArrowRight className="hubQuickArrow" aria-hidden="true" />
                  </button>

                  <button type="button" className="hubQuickCard python" onClick={() => openPython(pyId, "notes")}>
                    <span className="hubQuickIcon"><CodeXml aria-hidden="true" /></span>
                    <div className="hubQuickBody">
                      <h3>Python 3 Notes</h3>
                      <p>Variables, collections, OOP, files, APIs &amp; PyQt5 cheat sheets.</p>
                    </div>
                    <ArrowRight className="hubQuickArrow" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    className="hubQuickCard arduino"
                    onClick={() => {
                      setDemo(null);
                      setActiveTrack("arduino");
                      setArdTab("notes");
                      V("Arduino");
                      syncUrl("Arduino", ardLessonId ?? 0, "notes");
                      window.scrollTo(0, 0);
                    }}
                  >
                    <span className="hubQuickIcon">
                      <Cpu aria-hidden="true" />
                    </span>
                    <div className="hubQuickBody">
                      <h3>Arduino Uno R3 Notes</h3>
                      <p>Pins, PWM, ADC, sensors, millis() &amp; AVR basics.</p>
                    </div>
                    <ArrowRight className="hubQuickArrow" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    className="hubQuickCard esp32"
                    onClick={() => {
                      setDemo(null);
                      setActiveTrack("esp32");
                      setEspTab("notes");
                      V("ESP32");
                      syncUrl("ESP32", espLessonId ?? 0, "notes");
                      window.scrollTo(0, 0);
                    }}
                  >
                    <span className="hubQuickIcon">
                      <Cpu aria-hidden="true" />
                    </span>
                    <div className="hubQuickBody">
                      <h3>ESP32 DevKit V1 Notes</h3>
                      <p>3.3V GPIOs, LEDC PWM, touch, deep sleep &amp; Wi-Fi.</p>
                    </div>
                    <ArrowRight className="hubQuickArrow" aria-hidden="true" />
                  </button>
                  <button type="button" className="hubQuickCard pico" onClick={()=>openPico(picoId,"notes")}>
                    <span className="hubQuickIcon"><Cpu aria-hidden="true" /></span>
                    <div className="hubQuickBody">
                      <h3>Raspberry Pi Pico Notes</h3>
                      <p>GPIO, ADC, PWM, timing and wiring guides.</p>
                    </div>
                    <ArrowRight className="hubQuickArrow" aria-hidden="true" />
                  </button>
                  <button type="button" className="hubQuickCard rpi" onClick={() => openRpi(rpiId, "notes")}>
                    <span className="hubQuickIcon"><Cpu aria-hidden="true" /></span>
                    <div className="hubQuickBody">
                      <h3>Raspberry Pi 4 Notes</h3>
                      <p>BCM GPIO, I²C, SPI TFT LCD, MCP3008 &amp; Camera vision.</p>
                    </div>
                    <ArrowRight className="hubQuickArrow" aria-hidden="true" />
                  </button>
                  {[
                    ["java", Coffee, "Java 21", "Classes, collections, exceptions and threads.", openJava, javaId],
                    ["git", Terminal, "Git & GitHub", "Staging, branch history, conflicts and pull requests.", openGit, gitId],
                    ["stm32", Cpu, "STM32 Nucleo", "GPIO, UART, ADC, timers, DMA and watchdogs.", openStm32, stm32Id],
                    ["os", Layers, "Operating Systems", "Scheduling, memory, Linux, Bash and embedded systems.", openOS, osId],
                  ].map(([track, Icon, title, description, open, current]) => (
                    <button key={track} type="button" className={"hubQuickCard " + track} onClick={() => open(current, "notes")}>
                      <span className="hubQuickIcon"><Icon aria-hidden="true" /></span>
                      <div className="hubQuickBody">
                        <h3>{title} Notes</h3>
                        <p>{description}</p>
                      </div>
                      <ArrowRight className="hubQuickArrow" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </section>

              <section className="hubListSection" aria-labelledby="hub-sandbox-heading">
                <div className="hubListHead">
                  <h2 id="hub-sandbox-heading">
                    <Terminal aria-hidden="true" />
                    Compiler &amp; simulators
                  </h2>
                </div>
                <div className="hubQuickGrid">
                  <button
                    type="button"
                    className="hubQuickCard c"
                    onClick={() => {
                      setDemo(null);
                      setActiveTrack("c");
                      V("Compiler");
                      syncUrl("Compiler", id, tab, false, "c");
                      window.scrollTo(0, 0);
                    }}
                  >
                    <span className="hubQuickIcon">
                      <Terminal aria-hidden="true" />
                    </span>
                    <div className="hubQuickBody">
                      <h3>C Compiler (Clang)</h3>
                      <p>Write and run C17 code in browser with stdin support.</p>
                    </div>
                    <ArrowRight className="hubQuickArrow" aria-hidden="true" />
                  </button>

                  <button type="button" className="hubQuickCard python" onClick={pythonSimulator}>
                    <span className="hubQuickIcon"><Terminal aria-hidden="true" /></span>
                    <div className="hubQuickBody">
                      <h3>Python 3 Runner</h3>
                      <p>Run scripts, test stdin, virtual files &amp; PyQt5 previews.</p>
                    </div>
                    <ArrowRight className="hubQuickArrow" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    className="hubQuickCard arduino"
                    onClick={() => {
                      setDemo(null);
                      setActiveTrack("arduino");
                      V("Compiler");
                      syncUrl("Compiler", ardLessonId ?? 0, "lesson", false, "arduino");
                      window.scrollTo(0, 0);
                    }}
                  >
                    <span className="hubQuickIcon">
                      <Cpu aria-hidden="true" />
                    </span>
                    <div className="hubQuickBody">
                      <h3>Arduino Uno R3 Simulator</h3>
                      <p>Add LEDs, buttons, servo, sensors &amp; LCD live.</p>
                    </div>
                    <ArrowRight className="hubQuickArrow" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    className="hubQuickCard esp32"
                    onClick={() => {
                      setDemo(null);
                      setActiveTrack("esp32");
                      V("Compiler");
                      syncUrl("Compiler", espLessonId ?? 0, "lesson", false, "esp32");
                      window.scrollTo(0, 0);
                    }}
                  >
                    <span className="hubQuickIcon">
                      <Cpu aria-hidden="true" />
                    </span>
                    <div className="hubQuickBody">
                      <h3>ESP32 DevKit V1 Simulator</h3>
                      <p>Wi-Fi, 12-bit ADC, touch pins &amp; addable parts.</p>
                    </div>
                    <ArrowRight className="hubQuickArrow" aria-hidden="true" />
                  </button>
                  <button type="button" className="hubQuickCard pico" onClick={picoSimulator}>
                    <span className="hubQuickIcon"><Cpu aria-hidden="true" /></span>
                    <div className="hubQuickBody">
                      <h3>Raspberry Pi Pico Simulator</h3>
                      <p>Wire parts, edit a sketch and watch the pins change.</p>
                    </div>
                    <ArrowRight className="hubQuickArrow" aria-hidden="true" />
                  </button>
                  <button type="button" className="hubQuickCard rpi" onClick={rpiSimulator}>
                    <span className="hubQuickIcon"><Cpu aria-hidden="true" /></span>
                    <div className="hubQuickBody">
                      <h3>Raspberry Pi 4 Simulator</h3>
                      <p>3D GPIO, SPI TFT LCD, OLED, BME280 &amp; AI Camera lab.</p>
                    </div>
                    <ArrowRight className="hubQuickArrow" aria-hidden="true" />
                  </button>
                  <button type="button" className="hubQuickCard git" onClick={gitSimulator}>
                    <span className="hubQuickIcon"><Terminal aria-hidden="true" /></span>
                    <div className="hubQuickBody">
                      <h3>Git &amp; GitHub Terminal</h3>
                      <p>Practice commits, branches, conflicts, stash &amp; PRs safely.</p>
                    </div>
                    <ArrowRight className="hubQuickArrow" aria-hidden="true" />
                  </button>
                  <button type="button" className="hubQuickCard java" onClick={javaSimulator}>
                    <span className="hubQuickIcon"><CodeXml aria-hidden="true" /></span>
                    <div className="hubQuickBody">
                      <h3>Java Browser IDE</h3>
                      <p>Run Main.java examples with Scanner stdin and diagnostics.</p>
                    </div>
                    <ArrowRight className="hubQuickArrow" aria-hidden="true" />
                  </button>
                  <button type="button" className="hubQuickCard stm32" onClick={stm32Simulator}>
                    <span className="hubQuickIcon"><Cpu aria-hidden="true" /></span>
                    <div className="hubQuickBody">
                      <h3>STM32 Nucleo HAL Lab</h3>
                      <p>Interactive PA5, USART2, ADC, PWM, DMA, IWDG &amp; LCD1602.</p>
                    </div>
                    <ArrowRight className="hubQuickArrow" aria-hidden="true" />
                  </button>
                </div>
              </section>
            </div>
          )}

        </main>
      ) : page==="OS" ? (
        <Suspense fallback={<main className="standalone" role="status">Loading Operating Systems…</main>}>
          <OsCourse id={osId} tab={osTab} onOpen={openOS} progress={osProgress} onProgress={setOsProgress} />
        </Suspense>
      ) : page==="Git" ? (
        <Suspense fallback={<main className="standalone" role="status">Loading Git &amp; GitHub course…</main>}>
          <GitCourse initialLesson={gitId} initialTab={gitTab} onRoute={(n, t) => { setGitId(n); setGitTab(t); syncUrl("Git", n, t, true); }} onProgress={setGitProgress} learnerKey={user?.email?.toLowerCase() || "guest"} learnerName={user?.name || ""} isGuest={!user} />
        </Suspense>
      ) : page==="Java" ? (
        <Suspense fallback={<main className="standalone" role="status">Loading Java course…</main>}>
          <JavaCourse initialLesson={javaId} initialTab={javaTab} onRoute={(n, t) => { setJavaId(n); setJavaTab(t); syncUrl("Java", n, t, true); }} onProgress={setJavaProgress} learnerKey={user?.email?.toLowerCase() || "guest"} learnerName={user?.name || ""} isGuest={!user} />
        </Suspense>
      ) : page==="STM32" ? (
        <Suspense fallback={<main className="standalone" role="status">Loading STM32 Nucleo course…</main>}>
          <Stm32Course initialLesson={stm32Id} initialTab={stm32Tab} onRoute={(n, t) => { setStm32Id(n); setStm32Tab(t); syncUrl("STM32", n, t, true); }} onProgress={setStm32Progress} learnerKey={user?.email?.toLowerCase() || "guest"} learnerName={user?.name || ""} isGuest={!user} />
        </Suspense>
      ) : page==="RPi" ? (
        <Suspense fallback={<main className="standalone" role="status">Loading Raspberry Pi 4 course…</main>}>
          <RpiCourse
            initialLessonId={rpiId}
            initialTab={rpiTab}
            onLessonChange={(nextId, nextTab) => {
              setRpiTab(nextTab);
              setRpiId(nextId);
              setActiveTrack("rpi");
              syncUrl("RPi", nextId, nextTab, true);
            }}
            onTabChange={(nextTab) => {
              setRpiTab(nextTab);
              syncUrl("RPi", rpiId, nextTab, true);
            }}
            userName={user?.name || ""}
            userKey={user?.email?.toLowerCase() || "guest"}
            onProgress={setRpiProgress}
            onExploreCourses={() => showLibrary(false)}
          />
        </Suspense>
      ) : page==="Python" ? (
        <Suspense fallback={<main className="standalone" role="status">Loading Python 3 course…</main>}>
          <PythonCourse
            initialLessonId={pyId}
            initialTab={pyTab}
            onLessonChange={(nextId, nextTab) => {
              setPyTab(nextTab);
              setPyId(nextId);
              setActiveTrack("python");
              syncUrl("Python", nextId, nextTab, true);
            }}
            onTabChange={(nextTab) => {
              setPyTab(nextTab);
              syncUrl("Python", pyId, nextTab, true);
            }}
            userName={user?.name || ""}
            userKey={user?.email?.toLowerCase() || "guest"}
            onProgress={setPyProgress}
            onExploreCourses={() => showLibrary(false)}
          />
        </Suspense>
      ) : page==="Pico" ? (
        <Suspense fallback={<main className="standalone" role="status">Loading Raspberry Pi Pico…</main>}>
          <PicoCourse initialLessonId={picoId} initialTab={picoTab} onTabChange={nextTab=>{setPicoTab(nextTab);syncUrl("Pico",picoId,nextTab,true)}} userName={user?.name||""} userKey={user?.email?.toLowerCase()||"guest"}
            onLessonChange={openPico} onProgress={setPicoProgress} onExploreCourses={()=>showLibrary(false)} />
        </Suspense>
      ) : page === "ESP32" ? (
        <Suspense
          fallback={
            <main className="standalone">
              <p role="status">Loading ESP32 DevKit V1 lab…</p>
            </main>
          }
        >
          <Esp32Course
            initialLessonId={espLessonId}
            initialTab={espTab}
            userName={user?.name || ""}
            userKey={user?.email ? user.email.toLowerCase() : "guest"}
            onLessonChange={(nextId, nextTab) => {
              setEspTab(nextTab);
              setEspLessonId(nextId);
              setActiveTrack("esp32");
              syncUrl("ESP32", nextId, nextTab, true);
            }}
            onTabChange={(nextTab) => {
              setEspTab(nextTab);
              syncUrl("ESP32", espLessonId ?? 0, nextTab, true);
            }}
            onBookmarksChange={(list) => setEspSaved(list)}
            onExploreCourses={() => showLibrary(false)}
          />
        </Suspense>
      ) : page === "Arduino" ? (
        <Suspense
          fallback={
            <main className="standalone">
              <p role="status">Loading Arduino Uno R3 lab…</p>
            </main>
          }
        >
          <ArduinoCourse
            initialLessonId={ardLessonId}
            initialTab={ardTab}
            userName={user?.name || ""}
            userKey={user?.email ? user.email.toLowerCase() : "guest"}
            onLessonChange={(nextId, nextTab) => {
              setArdTab(nextTab);
              setArdLessonId(nextId);
              setActiveTrack("arduino");
              syncUrl("Arduino", nextId, nextTab, true);
            }}
            onTabChange={(nextTab) => {
              setArdTab(nextTab);
              syncUrl("Arduino", ardLessonId ?? 0, nextTab, true);
            }}
            onBookmarksChange={(list) => setArdSaved(list)}
            onExploreCourses={() => showLibrary(false)}
          />
        </Suspense>
      ) : page === "Course" ? (
        <main className="wrap">
          {drawer && <button type="button" className="shade" aria-label="Dismiss course menu" onClick={() => S(false)} />}
          <aside
            ref={outline}
            aria-label="Course modules"
            className={drawer ? "visible" : ""}
          >
            <div className="progress">
              <h2>
                C Programming
                <button
                  aria-label="Close course content"
                  className="mobile"
                  onClick={() => S(false)}
                >
                  <X />
                </button>
              </h2>
              <div className="row">
                {count} of {core.length} lessons complete{" "}
                <span className="grow" />
                <b>{percent}%</b>
              </div>
              <div
                className="meter"
                role="progressbar"
                aria-label="C course progress"
                aria-valuenow={percent}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div style={{ transform: "scaleX(" + percent / 100 + ")" }} />
              </div>
              <small>
                {completedModules} of {modules.length} modules complete
              </small>
              {cComplete && (
                <button
                  type="button"
                  className="replayCongratsBtn"
                  onClick={() => setCelebrateC(true)}
                >
                  <Award aria-hidden="true" />
                  View congratulations
                </button>
              )}
              <label className="platform">
                Practice in
                <select
                  value={platform}
                  onChange={selectPlatform}
                  aria-label="Practice environment"
                >
                  {Object.keys(setups).map((key) => (
                    <option key={key} value={key}>
                      {key === "Browser" ? "Browser" : key}
                    </option>
                  ))}
                </select>
              </label>
              {guides.length > 0 && (
                <small>
                  {guides.length
                    ? "Optional setup · " +
                      guides.filter((n) => done.includes(n)).length +
                      " of " +
                      guides.length +
                      " steps complete"
                    : ""}
                </small>
              )}
            </div>
            <div className="modulePicker">
              <label htmlFor="moduleJump">All {modules.length} modules</label>
              <select
                id="moduleJump"
                aria-label="Jump to module"
                value=""
                onChange={(e) => A([Number(e.target.value)])}
              >
                <option value="" disabled>
                  Jump to module
                </option>
                {modules.map(({ key, name }, i) => (
                  <option key={key} value={i}>
                    {pad(i)} · {name}
                  </option>
                ))}
              </select>
            </div>
            {modules.map(({ name, items }, i) => {
              const end = modules[i].key,
                result = score(end, grades[end]);
              return (
                <React.Fragment key={end}>
                  {modules[i - 1]?.stage !== modules[i].stage && (
                    <h3 className="stageHeading">
                      Stage {modules[i].stage + 1} ·{" "}
                      {stages[modules[i].stage][0]}
                    </h3>
                  )}
                  <div className="module">
                    <button
                      aria-expanded={open.includes(i)}
                      onClick={() => A(open.includes(i) ? [] : [i])}
                    >
                      <span className={m === i ? "current" : ""}>{pad(i)}</span>{" "}
                      {name}
                      <ChevronDown />
                    </button>
                    {open.includes(i) && (
                      <div className="items">
                        <p className="moduleGoal">{modules[i].goal}</p>
                        {items
                          .filter((item) => order.includes(item.id))
                          .map(({ title, id: n }) => (
                            <React.Fragment key={n}>
                              {n === guides[0] && (
                                <div className="groupTitle">
                                  Optional · {platform} setup
                                </div>
                              )}
                              {n === 11 && guides.length > 0 && (
                                <div className="groupTitle">Back to C</div>
                              )}
                              <button
                                className={
                                  n === l.primary && !reviewing
                                    ? "selected"
                                    : ""
                                }
                                aria-current={
                                  n === l.primary && !reviewing
                                    ? "step"
                                    : undefined
                                }
                                onClick={() => go(n, tab === "notes" ? "notes" : "lesson")}
                              >
                                {done.includes(n) ? (
                                  <Check />
                                ) : n === l.primary && !reviewing ? (
                                  <span className="playing">
                                    <Play fill="currentColor" />
                                  </span>
                                ) : (
                                  <Circle />
                                )}
                                {title}
                              </button>
                            </React.Fragment>
                          ))}
                        {["quiz", "coding"].map((mode) => (
                          <button
                            key={mode}
                            className={
                              "assessmentLink " +
                              (m === i && tab === mode ? "selected" : "")
                            }
                            onClick={() =>
                              go(m === i ? id : items.at(-1).id, mode)
                            }
                            aria-current={
                              m === i && tab === mode ? "step" : undefined
                            }
                          >
                            {mode === "quiz" ? (
                              <>
                                <GraduationCap />
                                Quiz<b>{result.correct}/4</b>
                              </>
                            ) : (
                              <>
                                <CodeXml />
                                Coding
                                <b>{Math.round((result.coding / 6) * 100)}%</b>
                              </>
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </React.Fragment>
              );
            })}
            <div className="stageGoal">
              <a
                href="https://beej.us/guide/bgc/html/split/"
                target="_blank"
                rel="noreferrer"
              >
                Beej’s C guide <ExternalLink />
              </a>
              <a
                href="https://cs50.harvard.edu/x/2026/"
                target="_blank"
                rel="noreferrer"
              >
                Harvard CS50 <ExternalLink />
              </a>
            </div>
          </aside>
          {!drawer && <Tutor key={"c-" + l.id} lesson={l} tab={tab} go={go} />}
          <Celebration
            open={celebrateC}
            courseName="C Programming"
            userName={user?.name || ""}
            accent="c"
            stats={[
              [`${modules.length} / ${modules.length}`, "Modules"],
              [`${core.length} / ${core.length}`, "Lessons"],
              ["100%", "Complete"],
            ]}
            onClose={() => setCelebrateC(false)}
            onExplore={() => {
              setCelebrateC(false);
              showLibrary(false);
            }}
          />
          <article key={String(id) + tab + (user?.email ?? "")}>
            <div className="crumb">
              <button
                className="mobile"
                title="Course content"
                aria-label="Course content"
                onClick={() => S(true)}
              >
                <PanelLeft aria-hidden="true" />
              </button>
              <div
                className="moduleTabs"
                role="group"
                aria-label="Module sections"
              >
                {["lesson", "notes", "quiz", "coding"].map((t) => (
                  <button
                    key={t}
                    aria-pressed={tab === t}
                    onClick={() => go(id, t)}
                  >
                    {t === "lesson" ? (
                      <BookOpen />
                    ) : t === "notes" ? (
                      <FileText />
                    ) : t === "quiz" ? (
                      <GraduationCap />
                    ) : (
                      <CodeXml />
                    )}
                    {t[0].toUpperCase() + t.slice(1)}
                  </button>
                ))}
              </div>
              <div className="grow" />
              {!reviewing && (
                <button
                  className={saved.includes(id) ? "bookmarked" : ""}
                  title={
                    saved.includes(id) ? "Remove bookmark" : "Bookmark lesson"
                  }
                  aria-label={
                    saved.includes(id) ? "Remove bookmark" : "Bookmark lesson"
                  }
                  onClick={() => toggle("saved", id)}
                >
                  <Bookmark
                    aria-hidden="true"
                    fill={saved.includes(id) ? "currentColor" : "none"}
                  />
                </button>
              )}
              {!reviewing ? (
                <>
                  <button
                    title="Previous lesson"
                    aria-label="Previous lesson"
                    disabled={previous === undefined}
                    onClick={() => go(previous, tab === "notes" ? "notes" : "lesson")}
                  >
                    <ChevronLeft aria-hidden="true" />
                  </button>
                  <button
                    title={atEnd ? "Start quiz" : "Next lesson"}
                    aria-label={atEnd ? "Start quiz" : "Next lesson"}
                    onClick={forward}
                  >
                    <ChevronRight aria-hidden="true" />
                  </button>
                </>
              ) : (
                <span className="modulePoints">Score {result.total}/10</span>
              )}
            </div>
            {tab === "notes" ? (
              <StudyNotes
                track="c"
                moduleIndex={m}
                modules={modules}
                lesson={l}
                go={go}
                note={cModuleNotes[m]}
              />
            ) : reviewing ? (
              <Review
                id={key}
                tab={tab}
                number={pad(m)}
                record={record}
                save={grade}
                missing={core.filter(
                  (item) => item.module === m && !done.includes(item.id),
                )}
                go={go}
                select={(t) => go(id, t)}
                next={nextModule}
                Editor={Editor}
              />
            ) : (
              <>
                <div className="hero">
                  <div>
                    <strong>
                      {isGuide
                        ? platform +
                          " SETUP · " +
                          (guides.indexOf(id) + 1) +
                          " OF " +
                          guides.length
                        : "MODULE " + pad(m) + " · " + label(id).toUpperCase()}
                    </strong>
                    <h1 ref={articleHeading} tabIndex={-1}>
                      {l.title}
                    </h1>
                    <div className="meta">
                      <Clock3 />{" "}
                      {Math.ceil(
                        (l.body.length +
                          l.plain.length +
                          Object.values(l.keywords).join(" ").length +
                          l.detail.length +
                          l.code.length) /
                          700,
                      ) + 1}{" "}
                      min read <em /> <ChartNoAxesColumn />{" "}
                      {
                        [
                          "Beginner",
                          "Foundation",
                          "Intermediate",
                          "Advanced",
                          "Applied",
                          "Beyond C",
                        ][module.stage]
                      }
                    </div>
                  </div>
                  <Studio small />
                </div>
                {!isGuide && <ModuleCheck lesson={l} track="c" modules={modules} index={m} go={go} />}
                {l.examples.length > 1 && (
                  <label className="platform variant">
                    Example
                    <select
                      value={id}
                      onChange={(e) => go(Number(e.target.value))}
                    >
                      {l.examples.map((n) => (
                        <option key={n} value={n}>
                          {lessons[n].example}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <h2>{l.heading}</h2>
                {isGuide || id === 0 ? <p>{l.body}</p> : null}
                <p className="walkthrough">{l.plain}</p>
                {!isGuide && id !== 0 && l.body && <p>{l.body}</p>}
                {commands[id] && <pre className="shell">{commands[id]}</pre>}
                {id === 6 && (
                  <button className="complete" onClick={() => go(11)}>
                    GCC is ready · Skip installation <ArrowRight />
                  </button>
                )}
                {id === 11 &&
                  (builds[platform] ? (
                    <>
                      <p>
                        Save the complete example below as main.c in your cafe
                        folder. In that folder, run these commands one at a time
                        in{" "}
                        {platform === "Windows"
                          ? "PowerShell"
                          : "your terminal"}
                        . Run the second only if the build succeeds.
                      </p>
                      <pre className="shell">{builds[platform]}</pre>
                    </>
                  ) : (
                    <p>
                      Select Run example below, then Run code. Codnivo compiles
                      and runs the program in your browser without a local
                      installation.
                    </p>
                  ))}
                {isGuide && (
                  <a
                    className="reference"
                    href={source(id)[1]}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {source(id)[0]} <ExternalLink />
                  </a>
                )}
                <section className="keywords" aria-labelledby="keyword-heading">
                  <h3 id="keyword-heading">
                    <BookOpen aria-hidden="true" />
                    Important keywords
                  </h3>
                  <dl>
                    {Object.entries(l.keywords).map(([term, meaning]) => (
                      <div key={term}>
                        <dt>
                          <code>{term}</code>
                        </dt>
                        <dd>{meaning}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
                <div className="example">
                  <h2>
                    <span>
                      <Lightbulb />
                    </span>
                    {l.example}
                  </h2>
                  <p>
                    {l.detail
                      .split(/(printf\(\))/)
                      .map((t, i) => (i % 2 ? <code key={i}>{t}</code> : t))}
                  </p>
                </div>
                {l.code.includes("static int read_int(") ? (
                  <>
                    <pre className="shell lessonCode">{highlight(l.code.slice(l.code.indexOf("int main(void)")))}</pre>
                    <details className="sample">
                      <summary>How read_int validates input · includes and helper</summary>
                      <p>The editor includes this helper before main. A conversion failure leaves the destination unchanged. Only use it after a return value of 1.</p>
                      <pre className="shell">{highlight(l.code.slice(0,l.code.indexOf("int main(void)")))}</pre>
                    </details>
                  </>
                ) : <pre className="shell lessonCode">{highlight(l.code)}</pre>}
                <div className="exampleLinks">
                  <button
                    className="complete"
                    onClick={() => {
                      setDemo(l);
                      V("Compiler");
                      syncUrl("Compiler", id, tab);
                      window.scrollTo(0, 0);
                    }}
                  >
                    <Play /> Run example
                  </button>
                  <button className="orange" onClick={() => go(id, "coding")}>
                    <CodeXml /> Coding exercise
                  </button>
                </div>
                {l.expected && (
                  <details className="sample">
                    <summary>Expected output</summary>
                    <pre className="shell">{l.expected}</pre>
                  </details>
                )}
                {l.exercise && (
                  <div className="challenge">
                    <Lightbulb />
                    <div>
                      <b>Change one thing</b>
                      <p>{l.exercise}</p>
                    </div>
                  </div>
                )}
                <Practice key={id} lesson={l} />
                {!isGuide && (
                  <a
                    className="reference"
                    href={source(id)[1]}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {source(id)[0]} <ExternalLink />
                  </a>
                )}
                <div className="actions">
                  <button
                    className="complete"
                    onClick={() => toggle("done", l.primary)}
                  >
                    <Check />
                    {done.includes(l.primary)
                      ? "Completed"
                      : "Mark as complete"}
                  </button>
                  <button className="orange" onClick={forward}>
                    {atEnd
                      ? "Start quiz"
                      : guides.includes(next)
                        ? "Next setup step"
                        : "Next lesson"}
                    <ArrowRight />
                  </button>
                </div>
              </>
            )}
            <IndustryTrack trackId="c" />
          </article>
        </main>
      ) : (
        <article className={page === "Compiler" && activeTrack !== "c" ? "standalone labPage" : "standalone"} key={page}>
          <h1>
            {page === "Compiler"
              ? activeTrack === "git"
                ? "Git & GitHub Terminal"
                : activeTrack === "java"
                  ? "Java 21 Browser IDE"
                  : activeTrack === "stm32"
                    ? "STM32 Nucleo-F401RE 3D Simulator"
                    : activeTrack === "rpi"
                      ? "Raspberry Pi 4 3D Simulator"
                      : activeTrack === "python"
                        ? "Python 3 Browser Runner"
                        : activeTrack==="pico" ? "Raspberry Pi Pico 3D Simulator" : activeTrack === "esp32"
                          ? "ESP32 DevKit V1 3D Simulator"
                          : activeTrack === "arduino"
                            ? "Arduino Uno R3 3D Simulator"
                            : "C Compiler"
              : "Bookmarks"}
          </h1>
          {page === "Compiler" ? (
            <>
              <MotionRail selected={activeTrack}
                className="compilerSwitch"
                role="group"
                aria-label="Choose compiler or simulator"
              >
                <button
                  type="button"
                  aria-pressed={activeTrack === "c"}
                  onClick={() => {
                    setActiveTrack("c");
                    syncUrl("Compiler", id, tab, false, "c");
                  }}
                >
                  <Terminal aria-hidden="true" />
                  C Compiler (Clang)
                </button>
                <button
                  type="button"
                  aria-pressed={activeTrack === "python"}
                  onClick={pythonSimulator}
                >
                  <CodeXml aria-hidden="true" />
                  Python 3
                </button>
                <button
                  type="button"
                  aria-pressed={activeTrack === "arduino"}
                  onClick={() => {
                    setDemo(null);
                    setActiveTrack("arduino");
                    syncUrl("Compiler", ardLessonId ?? 0, "lesson", false, "arduino");
                  }}
                >
                  <Cpu aria-hidden="true" />
                  Arduino Uno R3
                </button>
                <button
                  type="button"
                  aria-pressed={activeTrack === "esp32"}
                  onClick={() => {
                    setDemo(null);
                    setActiveTrack("esp32");
                    syncUrl("Compiler", espLessonId ?? 0, "lesson", false, "esp32");
                  }}
                >
                  <Cpu aria-hidden="true" />
                  ESP32 DevKit V1
                </button>
                <button type="button" aria-pressed={activeTrack==="pico"} onClick={picoSimulator}>
                  <Cpu aria-hidden="true"/> Raspberry Pi Pico
                </button>
                <button type="button" aria-pressed={activeTrack==="rpi"} onClick={rpiSimulator}>
                  <Cpu aria-hidden="true"/> Raspberry Pi 4
                </button>
                <button type="button" aria-pressed={activeTrack==="stm32"} onClick={stm32Simulator}>
                  <Cpu aria-hidden="true"/> STM32 Nucleo
                </button>
                <button type="button" aria-pressed={activeTrack==="java"} onClick={javaSimulator}>
                  <CodeXml aria-hidden="true"/> Java 21
                </button>
                <button type="button" aria-pressed={activeTrack==="git"} onClick={gitSimulator}>
                  <Terminal aria-hidden="true"/> Git &amp; GitHub
                </button>
              </MotionRail>
              <SandboxProjects key={demo?.id ?? "workspace"} track={activeTrack}
                disabled={activeTrack === "c" && !!demo}
                onTrack={(track) => {
                  setDemo(null);
                  setActiveTrack(track);
                  syncUrl("Compiler", 0, "lesson", false, track);
                }}>
                <Tutor
                  key={"sandbox-" + activeTrack + "-" + (demo?.id ?? "pg")}
                  lesson={demo && activeTrack === "c" ? demo : null}
                  track={activeTrack}
                  tab={demo && activeTrack === "c" ? "lesson" : "sandbox"}
                  project={
                    activeTrack === "rpi"
                      ? "Raspberry Pi 4 Simulator"
                      : activeTrack === "python"
                        ? "Python 3 Sandbox"
                        : ({ c: "C17 Compiler", java: "Java 21", git: "Git terminal", stm32: "Nucleo-F401RE" }[activeTrack] || "3D sandbox")
                  }
                />
              {activeTrack === "git" ? (
                <Suspense fallback={<p role="status">Loading Git &amp; GitHub terminal…</p>}>
                  <GitLab key="git-pg" starter={"git init\ngit status\ngit add .\ngit commit -m \"First commit\"\ngit log --oneline"} title="Git Sandbox Terminal" />
                </Suspense>
              ) : activeTrack === "java" ? (
                <Suspense fallback={<p role="status">Loading Java IDE…</p>}>
                  <JavaLab key="java-pg" starter={javaLessons[0].code} title="Main.java Sandbox" />
                </Suspense>
              ) : activeTrack === "stm32" ? (
                <Suspense fallback={<p role="status">Loading STM32 Nucleo-F401RE 3D simulator…</p>}>
                  <ArduinoLab key="stm32-pg" board="stm32" />
                </Suspense>
              ) : activeTrack === "rpi" ? (
                <Suspense fallback={<p role="status">Loading Raspberry Pi 4 simulator…</p>}>
                  <RpiLab key="rpi-pg" exampleName="Traffic light" />
                </Suspense>
              ) : activeTrack === "python" ? (
                <Suspense fallback={<p role="status">Loading Python 3 runner…</p>}>
                  <PythonLab key="python-pg" full />
                </Suspense>
              ) : activeTrack==="pico" ? <Suspense fallback={<p role="status">Loading Pico simulator…</p>}><ArduinoLab key="pico-pg" board="pico"/></Suspense> : activeTrack === "esp32" ? (
                <Suspense
                  fallback={<p role="status">Loading ESP32 DevKit V1 simulator…</p>}
                >
                  <ArduinoLab key="esp32-pg" board="esp32" />
                </Suspense>
              ) : activeTrack === "arduino" ? (
                <Suspense
                  fallback={<p role="status">Loading Arduino Uno R3 simulator…</p>}
                >
                  <ArduinoLab key="uno-pg" board="uno" />
                </Suspense>
              ) : (
                <>
                  {demo && (
                    <button className="complete" onClick={() => go(demo.id)}>
                      <ChevronLeft />
                      Back to {demo.title}
                    </button>
                  )}
                  <Editor
                    key={demo?.id ?? "playground"}
                    full={!demo}
                    lesson={demo ?? lessons[0]}
                  />
                </>
              )}
              </SandboxProjects>
            </>
          ) : saved.length || pySaved.length || rpiSaved.length || ardSaved.length || espSaved.length || picoSaved.length || gitSaved.length || javaSaved.length || stm32Saved.length ? (
            <>
              {saved.length > 0 && (
                <section aria-labelledby="bm-c">
                  {(pySaved.length > 0 || rpiSaved.length > 0 || ardSaved.length > 0 || espSaved.length > 0 || picoSaved.length > 0 || gitSaved.length > 0 || javaSaved.length > 0 || stm32Saved.length > 0) && (
                    <h2 id="bm-c">C Programming</h2>
                  )}
                  {saved.map((n) => (
                    <div className="saved" key={"c-" + n}>
                      <button
                        onClick={() => {
                          setActiveTrack("c");
                          go(n);
                        }}
                      >
                        {label(n)} · {lessons[n].title}
                      </button>
                      <button
                        aria-label="Remove bookmark"
                        title="Remove bookmark"
                        onClick={() => toggle("saved", n)}
                      >
                        <X />
                      </button>
                    </div>
                  ))}
                </section>
              )}
              {gitSaved.length > 0 && (
                <section aria-labelledby="bm-git">
                  <h2 id="bm-git">Git &amp; GitHub</h2>
                  {gitSaved.map((n) => (
                    <div key={"git-" + n} className="saved">
                      <button onClick={() => openGit(n)}>Git {pad(n)} · {gitLessons[n].title}</button>
                      <button aria-label="Remove Git bookmark" onClick={() => {
                        const next = { ...gitProgress, saved: gitSaved.filter((x) => x !== n) };
                        setGitProgress(next);
                        storageSet("codnivo_git_progress", JSON.stringify(next));
                      }}><X /></button>
                    </div>
                  ))}
                </section>
              )}
              {javaSaved.length > 0 && (
                <section aria-labelledby="bm-java">
                  <h2 id="bm-java">Java 21</h2>
                  {javaSaved.map((n) => (
                    <div key={"java-" + n} className="saved">
                      <button onClick={() => openJava(n)}>Java {pad(n)} · {javaLessons[n].title}</button>
                      <button aria-label="Remove Java bookmark" onClick={() => {
                        const next = { ...javaProgress, saved: javaSaved.filter((x) => x !== n) };
                        setJavaProgress(next);
                        storageSet("codnivo_java_progress", JSON.stringify(next));
                      }}><X /></button>
                    </div>
                  ))}
                </section>
              )}
              {stm32Saved.length > 0 && (
                <section aria-labelledby="bm-stm32">
                  <h2 id="bm-stm32">STM32 Nucleo-F401RE</h2>
                  {stm32Saved.map((n) => (
                    <div key={"stm32-" + n} className="saved">
                      <button onClick={() => openStm32(n)}>STM32 {pad(n)} · {stm32Lessons[n].title}</button>
                      <button aria-label="Remove STM32 bookmark" onClick={() => {
                        const next = { ...stm32Progress, saved: stm32Saved.filter((x) => x !== n) };
                        setStm32Progress(next);
                        storageSet("codnivo_stm32_progress", JSON.stringify(next));
                      }}><X /></button>
                    </div>
                  ))}
                </section>
              )}
              {pySaved.length > 0 && (
                <section aria-labelledby="bm-py">
                  <h2 id="bm-py">Python 3</h2>
                  {pySaved.map((n) => (
                    <div key={"py-" + n} className="saved">
                      <button onClick={() => openPython(n)}>
                        Python {pad(n)} · {pythonLessons[n].title}
                      </button>
                      <button
                        aria-label="Remove Python bookmark"
                        onClick={() => {
                          const next = { ...pyProgress, saved: pySaved.filter((x) => x !== n) };
                          setPyProgress(next);
                          storageSet("codnivo_python_progress", JSON.stringify(next));
                        }}
                      >
                        <X />
                      </button>
                    </div>
                  ))}
                </section>
              )}
              {rpiSaved.length > 0 && (
                <section aria-labelledby="bm-rpi">
                  <h2 id="bm-rpi">Raspberry Pi 4</h2>
                  {rpiSaved.map((n) => (
                    <div key={"rpi-" + n} className="saved">
                      <button onClick={() => openRpi(n)}>
                        Pi 4 {pad(n)} · {rpiLessons[n].title}
                      </button>
                      <button
                        aria-label="Remove Raspberry Pi bookmark"
                        onClick={() => {
                          const next = { ...rpiProgress, saved: rpiSaved.filter((x) => x !== n) };
                          setRpiProgress(next);
                          storageSet("codnivo_rpi_progress", JSON.stringify(next));
                        }}
                      >
                        <X />
                      </button>
                    </div>
                  ))}
                </section>
              )}
              {ardSaved.length > 0 && (
                <section aria-labelledby="bm-ard">
                  <h2 id="bm-ard">Arduino &amp; Embedded C</h2>
                  {ardSaved.map((n) => (
                    <div className="saved" key={"ard-" + n}>
                      <button
                        onClick={() => {
                          setActiveTrack("arduino");
                          setArdLessonId(n);
                          V("Arduino");
                          syncUrl("Arduino", n, "lesson");
                          window.scrollTo(0, 0);
                        }}
                      >
                        Arduino {pad(n)} ·{" "}
                        {ardMeta?.[n]?.title ?? "Lab " + (n + 1)}
                      </button>
                      <button
                        aria-label="Remove Arduino bookmark"
                        title="Remove bookmark"
                        onClick={() => setArdSaved(removeArdSaved(n))}
                      >
                        <X />
                      </button>
                    </div>
                  ))}
                </section>
              )}
              {picoSaved.length>0 && <section aria-labelledby="bm-pico">
                <h2 id="bm-pico">Raspberry Pi Pico</h2>
                {picoSaved.map(n=><div key={n} className="saved">
                  <button onClick={()=>openPico(n)}>Pico {pad(n)} · {picoLessons[n].title}</button>
                  <button aria-label="Remove Pico bookmark" onClick={()=>{
                    const next={...picoProgress,saved:picoSaved.filter(x=>x!==n)};
                    setPicoProgress(next);
                    storageSet("codnivo_pico_progress",JSON.stringify(next));
                  }}><X/></button>
                </div>)}
              </section>}
              {espSaved.length > 0 && (
                <section aria-labelledby="bm-esp">
                  <h2 id="bm-esp">ESP32 &amp; IoT</h2>
                  {espSaved.map((n) => (
                    <div className="saved" key={"esp-" + n}>
                      <button
                        onClick={() => {
                          setActiveTrack("esp32");
                          setEspLessonId(n);
                          V("ESP32");
                          syncUrl("ESP32", n, "lesson");
                          window.scrollTo(0, 0);
                        }}
                      >
                        ESP32 {pad(n)} ·{" "}
                        {espMeta?.[n]?.title ?? "Lab " + (n + 1)}
                      </button>
                      <button
                        aria-label="Remove ESP32 bookmark"
                        title="Remove bookmark"
                        onClick={() => setEspSaved(removeEspSaved(n))}
                      >
                        <X />
                      </button>
                    </div>
                  ))}
                </section>
              )}
            </>
          ) : (
            <>
              <div className="emptySaved">
                <Bookmark aria-hidden="true" />
                <h2>Save a lesson for later</h2>
                <p>Use the bookmark button on a lesson or lab to find it here.</p>
              </div>
              <button
                className="orange"
                onClick={() => {
                  if (activeTrack === "git") return openGit();
                  if (activeTrack === "java") return openJava();
                  if (activeTrack === "stm32") return openStm32();
                  if (activeTrack === "rpi") return openRpi();
                  if (activeTrack === "python") return openPython();
                  if(activeTrack==="pico") return openPico();
                  if (activeTrack === "esp32") {
                    V("ESP32");
                    syncUrl("ESP32", espLessonId ?? 0, "lesson");
                  } else if (activeTrack === "arduino") {
                    V("Arduino");
                    syncUrl("Arduino", ardLessonId ?? 0, "lesson");
                  } else go(id);
                }}
              >
                Return to course
              </button>
            </>
          )}
        </article>
      )}
      <footer className="siteFooter">
        <span>© 2026 Codnivo · Learn Embedded Systems from Scratch</span>
        <div>
          <a href="/syllabus/c">C Syllabus</a>
          <a href="/syllabus/python">Python Syllabus</a>
          <a href="/syllabus/java">Java Syllabus</a>
          <a href="/syllabus/git">Git Syllabus</a>
          <a href="/syllabus/os">Operating Systems Syllabus</a>
          <a href="/syllabus/arduino">Arduino Syllabus</a>
          <a href="/syllabus/esp32">ESP32 Syllabus</a>
          <a href="/syllabus/pico">Pico Syllabus</a>
          <a href="/syllabus/stm32">STM32 Syllabus</a>
          <a href="/syllabus/rpi">Raspberry Pi Syllabus</a>
          <a href="/learn/">All lessons</a>
          <a href="/source" target="_blank" rel="noreferrer">Source code</a>
          <button type="button" onClick={() => M("contact")}>
            <Mail aria-hidden="true" />
            Contact me
          </button>
          <a href="/security" target="_blank" rel="noopener noreferrer">
            <ShieldCheck aria-hidden="true" />
            Security status
          </a>
        </div>
      </footer>
      <dialog
        ref={dialog}
        onCancel={() => M("")}
        onClick={(e) => {
          if (e.target === dialog.current) M("");
        }}
      >
        <div>
          <button
            className="close"
            title="Close"
            aria-label="Close"
            onClick={() => M("")}
          >
            <X aria-hidden="true" />
          </button>
          {modal === "contact" ? (
            <>
              <h2>Contact details</h2>
              <p>Reach out to Codnivo directly via email or LinkedIn.</p>
              <div className="contactRow">
                <div>
                  <span>Email</span>
                  <a
                    className="contactValue"
                    href="mailto:vuppurohith10@gmail.com"
                  >
                    vuppurohith10@gmail.com
                  </a>
                </div>
                <a
                  className="contactAction"
                  href="mailto:vuppurohith10@gmail.com"
                >
                  Send Email
                </a>
              </div>
              <div className="contactRow">
                <div>
                  <span>LinkedIn</span>
                  <a
                    className="contactValue"
                    href="https://www.linkedin.com/in/rohithvuppu/"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    linkedin.com/in/rohithvuppu
                  </a>
                </div>
                <a
                  className="contactAction"
                  href="https://www.linkedin.com/in/rohithvuppu/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open LinkedIn
                </a>
              </div>
            </>
          ) : modal === "revoke" ? (
            <>
              <h2>Sign out everywhere?</h2>
              <p>This ends all Codnivo sessions, including this one. Save any work on other devices first. Local drafts stay on each device.</p>
              <button className="orange" disabled={signingOut} onClick={() => signOut(true)}>
                {signingOut ? "Signing out…" : "Confirm sign out"}
              </button>
              <button className="link" disabled={signingOut} onClick={() => M("account")}>Cancel</button>
            </>
          ) : (
            user && (
              <>
                <h2>{user.name}</h2>
                <p>{user.email}</p>
                {user.owner && <p><a href="/admin">Admin dashboard</a></p>}
                <button className="orange" disabled={signingOut} onClick={() => signOut(false)}>
                  Sign out
                </button>
                <button className="link" disabled={signingOut} onClick={() => M("revoke")}>
                  Sign out everywhere
                </button>
                <p><a href="/security" target="_blank" rel="noopener noreferrer">Security status</a></p>
              </>
            )
          )}
        </div>
      </dialog>
    </>
  );
}
createRoot(document.querySelector("#root")).render(
  <NivoWorkspace>
    <RecoveryBoundary><App /></RecoveryBoundary>
  </NivoWorkspace>,
);
