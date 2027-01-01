import { tracks } from "../src/data/learning-catalog.js";
import * as technicalNotes from "../src/data/technical-notes.js";
import { osModules, osLessons, sources, videoUrl, timecode } from "../src/courses/os/os-course.js";
import { picoLessons, picoModules, picoStages } from "../src/courses/pico/pico-course.js";
import {
  pythonLessons,
  pythonModules,
  pythonStages,
  pythonProjectsCount,
} from "../src/courses/python/python-course.js";
import { rpiLessons, rpiModules, rpiStages } from "../src/courses/rpi/rpi-course.js";
import { gitLessons, gitModules, gitStages } from "../src/courses/git/git-course.js";
import { javaLessons, javaModules, javaStages } from "../src/courses/java/java-course.js";
import { stm32Lessons, stm32Modules, stm32Stages } from "../src/courses/stm32/stm32-course.js";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { core, modules, stages } from "../src/courses/c/catalog.js";
import {
  arduinoStages,
  arduinoModules,
  arduinoLessons,
} from "../src/courses/arduino/arduino-course.js";
import {
  esp32Stages,
  esp32Modules,
  esp32Lessons,
} from "../src/courses/esp32/esp32-course.js";

const site = "https://codnivo.in";
const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

function slugify(title, used) {
  const base =
    title
      .toLowerCase()
      .replaceAll("++", "pp")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "lesson";
  let slug = base;
  let n = 2;
  while (used.has(slug)) {
    slug = `${base}-${n++}`;
  }
  used.add(slug);
  return slug;
}

const cUsed = new Set();
const cPages = core.map((item) => {
  const mod = modules[item.module];
  return {
    item,
    mod,
    slug: slugify(item.title, cUsed),
    urlPath: "",
  };
});
for (const entry of cPages) entry.urlPath = `/learn/${entry.slug}`;

const aUsed = new Set();
const aPages = arduinoLessons.map((item) => {
  const mod = arduinoModules.find((m) => m.ids.includes(item.id));
  return {
    item,
    mod,
    slug: slugify(item.title, aUsed),
    urlPath: "",
  };
});
for (const entry of aPages) entry.urlPath = `/learn/arduino/${entry.slug}`;

const eUsed = new Set();
const ePages = esp32Lessons.map((item) => {
  const mod = esp32Modules.find((m) => m.ids.includes(item.id));
  return {
    item,
    mod,
    slug: slugify(item.title, eUsed),
    urlPath: "",
  };
});
for (const entry of ePages) entry.urlPath = `/learn/esp32/${entry.slug}`;

const picoUsed = new Set();
const picoPages = picoLessons.map((item) => {
  const mod = picoModules.find((m) => m.ids.includes(item.id));
  return {
    item,
    mod,
    slug: slugify(item.title, picoUsed),
    urlPath: "",
  };
});
for (const entry of picoPages) entry.urlPath = `/learn/pico/${entry.slug}`;

const pyUsed = new Set();
const pyPages = pythonLessons.map((item) => {
  const mod = pythonModules.find((m) => m.ids.includes(item.id));
  return {
    item,
    mod,
    slug: slugify(item.title, pyUsed),
    urlPath: "",
  };
});
for (const entry of pyPages) entry.urlPath = `/learn/python/${entry.slug}`;

const rpiUsed = new Set();
const rpiPages = rpiLessons.map((item) => {
  const mod = rpiModules.find((m) => m.ids.includes(item.id));
  return {
    item,
    mod,
    slug: slugify(item.title, rpiUsed),
    urlPath: "",
  };
});
for (const entry of rpiPages) entry.urlPath = `/learn/rpi/${entry.slug}`;

const pageStyle = `
  .moduleNotes { margin: 12px 0 18px; padding: 12px 0; border-block: 1px solid #8896b34d; }
  .moduleNotes summary { cursor: pointer; font-weight: 650; }
  .moduleNotes details { margin: 8px 0 12px; }
  .mod { overflow-wrap: anywhere; }
  :root { color-scheme: light dark; font: 16px/1.6 system-ui, -apple-system, sans-serif; }
  body { margin: 0; background: #f6f7fa; color: #181a29; }
  main { max-width: 900px; margin: 0 auto; padding: 32px 20px 64px; }
  header { display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; margin-bottom: 24px; }
  .brand { display: inline-flex; align-items: center; gap: 10px; font-size: 20px; font-weight: 800; color: #0f172a; letter-spacing: -0.03em; text-decoration: none; }
  .brand:hover { text-decoration: none; }
  .brand img { width: 32px; height: 32px; }
  a { color: #0047ff; text-decoration: none; font-weight: 600; }
  a:hover { text-decoration: underline; }
  .cta { background: #0047ff; color: #fff; padding: 10px 18px; border-radius: 10px; display: inline-flex; align-items: center; gap: 6px; }
  .cta:hover { text-decoration: none; background: #0039cc; }
  .badge { display: inline-block; font-size: 12px; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; color: #0047ff; background: #e8efff; padding: 4px 10px; border-radius: 999px; }
  .badge.ard { color: #0b6e85; background: #e0f5f9; }
  .badge.esp { color: #5b21b6; background: #ede9fe; }
  .badge.py { color: #92400e; background: #fef3c7; }
  .badge.rpi { color: #9f1239; background: #ffe4e6; }
  h1 { font-size: clamp(26px, 4.5vw, 38px); letter-spacing: -0.03em; margin: 10px 0 8px; }
  .tabs { display: flex; gap: 10px; border-bottom: 1px solid #e4e5ed; margin: 20px 0 26px; flex-wrap: wrap; }
  .tabs a { padding: 11px 16px; border-bottom: 3px solid transparent; color: #64748b; font-size: 15px; }
  .tabs a.active { color: #0047ff; border-bottom-color: #0047ff; font-weight: 700; }
  .tabs a.active.ard { color: #0b6e85; border-bottom-color: #0ea5e9; }
  .tabs a.active.esp { color: #6d28d9; border-bottom-color: #7c3aed; }
  .tabs a.active.py { color: #b45309; border-bottom-color: #f59e0b; }
  .tabs a.active.rpi { color: #be123c; border-bottom-color: #be123c; }
  .tabs a:hover { text-decoration: none; color: #0f172a; }
  .chooser { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 20px; margin-top: 24px; }
  .trackCard { display: flex; flex-direction: column; gap: 12px; background: #fff; border: 1px solid #e4e5ed; border-radius: 18px; padding: 26px; color: inherit; transition: transform .2s, box-shadow .2s, border-color .2s; }
  .trackCard:hover { transform: translateY(-3px); border-color: #0047ff; box-shadow: 0 14px 32px -18px rgba(0, 71, 255, .28); text-decoration: none; }
  .trackCard.ard:hover { border-color: #0ea5e9; box-shadow: 0 14px 32px -18px rgba(14, 165, 233, .28); }
  .trackCard.esp:hover { border-color: #7c3aed; box-shadow: 0 14px 32px -18px rgba(124, 58, 237, .28); }
  .trackCard.py:hover { border-color: #f59e0b; box-shadow: 0 14px 32px -18px rgba(245, 158, 11, .28); }
  .trackCard.rpi:hover { border-color: #be123c; box-shadow: 0 14px 32px -18px rgba(190, 18, 60, .28); }
  .trackCard h2 { margin: 0; font-size: 22px; color: #0f172a; }
  .trackCard p { margin: 0; color: #454657; font-size: 14.5px; }
  .trackCard .go { margin-top: auto; font-weight: 700; color: #0047ff; }
  .trackCard.ard .go { color: #0b6e85; }
  .trackCard.esp .go { color: #6d28d9; }
  .trackCard.py .go { color: #b45309; }
  .trackCard.rpi .go { color: #be123c; }
  article.card, section.mod { background: #fff; border: 1px solid #e4e5ed; border-radius: 16px; padding: 22px 24px; margin: 16px 0; }
  pre { background: #141824; color: #e2e8f0; padding: 14px 16px; border-radius: 12px; overflow-x: auto; font: 13.5px/1.55 ui-monospace, SFMono-Regular, Menlo, monospace; }
  dl { display: grid; gap: 8px; margin: 0; }
  dl div { background: #f3f4f8; padding: 10px 12px; border-radius: 10px; }
  dt { font-weight: 700; font-family: ui-monospace, monospace; font-size: 13.5px; }
  dd { margin: 2px 0 0; color: #454657; font-size: 14px; }
  ul.grid { margin: 0; padding-left: 20px; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 230px), 1fr)); gap: 6px 18px; }
  .supportCard { margin-top: 32px; display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; padding: 18px 22px; border: 1px solid #f4dc6a; border-radius: 16px; background: #fffbeb; }
  .supportCard > div { flex: 1 1 260px; min-width: 0; }
  .supportCard strong { display: block; font-size: 16px; color: #181a29; }
  .supportCard span { display: block; font-size: 13.5px; color: #52525b; margin-top: 2px; }
  .coffeeBtn { display: inline-flex; align-items: center; gap: 7px; background: #ffdd00; color: #181a29; padding: 10px 16px; border-radius: 10px; font-weight: 700; text-decoration: none; font-size: 14px; white-space: nowrap; }
  .coffeeBtn:hover { filter: brightness(0.96); text-decoration: none; }
  footer { margin-top: 28px; padding-top: 20px; border-top: 1px solid #e4e5ed; font-size: 13.5px; color: #64748b; display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
  footer span { display: inline-flex; gap: 12px; flex-wrap: wrap; align-items: center; }
  .adNote { font-size: 12px; color: #64748b; margin-top: 10px; }
  @media (prefers-color-scheme: dark) {
    .supportCard { background: #262211; border-color: #6b5916; }
    .supportCard strong { color: #fef9c3; }
    .supportCard span { color: #d6d3d1; }
    body { background: #11121a; color: #f6f6fe; }
    .brand, .trackCard h2 { color: #f8fafc; }
    article.card, section.mod, .trackCard { background: #1a1b26; border-color: #303243; }
    .trackCard p, dd { color: #d5d6e6; }
    dl div { background: #252638; }
    .tabs, footer { border-color: #303243; }
    footer { color: #94a3b8; }
    a { color: #60a5fa; }
    .tabs a.active { color: #60a5fa; border-bottom-color: #60a5fa; }
    .tabs a.active.ard { color: #38bdf8; border-bottom-color: #38bdf8; }
    .tabs a.active.esp { color: #a78bfa; border-bottom-color: #a78bfa; }
    .tabs a.active.py { color: #fbbf24; border-bottom-color: #fbbf24; }
    .tabs a:hover { color: #fff; }
    .badge { background: #1e293b; color: #93c5fd; }
    .badge.ard { background: #12343d; color: #7dd3fc; }
    .badge.esp { background: #2e1065; color: #c4b5fd; }
    .badge.py { background: #451a03; color: #fcd34d; }
  }
`;

const headerHtml = (ctaHref = "/?lesson=0", ctaText = "Start learning") => `
<header><div data-nosnippet style="display:contents">
  <a class="brand" href="/">
    <img src="/mark.svg" alt="" />
    Codnivo
  </a>
  <a class="cta" href="${esc(ctaHref)}">${esc(ctaText)} →</a>
</div></header>`;

const footerHtml = `<aside class="supportCard" aria-label="Support Codnivo"><div data-nosnippet style="display:contents">
  <div>
    <strong>Support Codnivo</strong>
    <span>Help keep all 10 courses and 3D embedded simulators free for learners.</span>
  </div>
  <a class="coffeeBtn" href="https://buymeacoffee.com/rohith2005" target="_blank" rel="noopener noreferrer">☕ Buy me a coffee →</a>
</div></aside>
<footer><div data-nosnippet style="display:contents">
  <span>© 2026 Codnivo</span>
  <span>
    <a href="/syllabus">Syllabus</a> ·
    <a href="/source">Source code</a> ·
    <a href="/privacy">Privacy</a> ·
    <a href="/contact">Contact me</a> ·
    <a href="https://buymeacoffee.com/rohith2005" target="_blank" rel="noopener noreferrer">Support</a> ·
    <a href="/security">Security</a> ·
    <a href="/wiring">Wiring guide</a>
  </span>
</div></footer>`;

function renderLessonPage({
  title,
  badge,
  isArduino = false,
  summary,
  keywords,
  code,
  runUrl,
  runLabel,
  reference,
  canonicalPath,
  prev,
  next,
}) {
  const kwHtml =
    keywords && Object.keys(keywords).length
      ? `<article class="card"><h2>Key terms in simple words</h2><dl>${Object.entries(
          keywords,
        )
          .map(
            ([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`,
          )
          .join("")}</dl></article>`
      : "";
  const refHtml = reference
    ? `<p>Reference: <a href="${esc(reference[1])}" target="_blank" rel="noopener noreferrer">${esc(reference[0])}</a></p>`
    : "";
  const navHtml =
    prev || next
      ? `<nav style="display:flex;justify-content:space-between;gap:12px;margin-top:20px;flex-wrap:wrap">
        <span>${prev ? `<a href="${prev.urlPath}">← ${esc(prev.item.title)}</a>` : ""}</span>
        <span>${next ? `<a href="${next.urlPath}">${esc(next.item.title)} →</a>` : ""}</span>
      </nav>`
      : "";
  const track = isArduino
    ? badge.split(" · ")[0]
    : badge.startsWith("Python")
      ? "Python 3"
      : "C programming";
  const pageTitle = new RegExp("\\b" + track.split(" ")[0] + "\\b", "i").test(title)
    ? title + " | Codnivo"
    : title + " | " + track + " | Codnivo";
  const intro = summary.replace(/\s+/g," ").trim();
  const sentence = intro.match(/^.{30,156}?[.!?](?=\s|$)/)?.[0];
  const desc = intro.length <= 160 ? intro : sentence ||
    (intro.slice(0,154).replace(/\s+\S*$/, "").replace(/[,;:.]+$/, "") + "…");
  const crumbs = {
    "@context": "https://schema.org", "@type":"BreadcrumbList",
    itemListElement: [["Codnivo", "/"], ["Lessons", "/learn/"],
      [track, "/syllabus/" + (isArduino ? canonicalPath.split("/")[2] : badge.startsWith("Python") ? "python" : "c")],
      [title, canonicalPath]].map(([name,url],i)=>({
        "@type":"ListItem",position:i+1,name,item:site+url
      })),
  };
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${esc(pageTitle)}</title>
    <script type="application/ld+json">${JSON.stringify(crumbs).replaceAll("<","\\u003c")}</script>
    <meta property="og:site_name" content="Codnivo" />
    <meta property="og:type" content="article" />
    <meta property="og:image" content="${site}/codnivo-logo.jpg" />
    <meta name="description" content="${esc(desc)}" />
    <link rel="canonical" href="${site}${canonicalPath}" />
    <link rel="icon" href="/mark.svg" type="image/svg+xml" />
    <meta property="og:title" content="${esc(pageTitle)}" />
    <meta property="og:description" content="${esc(desc)}" />
    <meta property="og:url" content="${site}${canonicalPath}" />
    <style>${pageStyle}</style>
    <link rel="stylesheet" href="/system.css" />
  </head>
  <body class="reference">
    <main>
      ${headerHtml(runUrl, runLabel)}
      <span class="badge ${isArduino ? "ard" : ""}">${esc(badge)}</span>
      <h1>${esc(title)}</h1>
      <article class="card">
        <p>${esc(summary)}</p>
        <p><a class="cta" href="${esc(runUrl)}">${esc(runLabel)} →</a></p>
        <a href="${esc(runUrl)}&amp;tab=notes">Read module notes and check your understanding</a>
      </article>
      ${kwHtml}
      ${code ? `<article class="card"><h2>Example code</h2><pre><code>${esc(code)}</code></pre></article>` : ""}
      ${refHtml}
      ${navHtml}
      ${footerHtml}
    </main>
  </body>
</html>
`;
}

const publicDir = path.join(process.cwd(), "public");
const learnDir = path.join(publicDir, "learn");
const learnArdDir = path.join(learnDir, "arduino");
const learnPicoDir = path.join(learnDir, "pico");
const learnPyDir = path.join(learnDir, "python");
const learnRpiDir = path.join(learnDir, "rpi");
const learnEspDir = path.join(learnDir, "esp32");
const syllabusDir = path.join(publicDir, "syllabus");
rmSync(learnDir, { recursive: true, force: true });
rmSync(syllabusDir, { recursive: true, force: true });
mkdirSync(learnArdDir, { recursive: true });
mkdirSync(learnPicoDir, { recursive: true });
mkdirSync(learnPyDir, { recursive: true });
mkdirSync(learnRpiDir, { recursive: true });
mkdirSync(learnEspDir, { recursive: true });
mkdirSync(syllabusDir, { recursive: true });

// Generate C & Beyond C lesson pages
cPages.forEach((entry, i) => {
  const html = renderLessonPage({
    title: entry.item.title,
    badge: `${stages[entry.mod.stage][0]} · ${entry.mod.name}`,
    summary: entry.item.plain || entry.item.body || entry.item.detail || "",
    keywords: entry.item.keywords,
    code: entry.item.code,
    runUrl: `/?lesson=${entry.item.id}`,
    runLabel: "Open in browser compiler",
    reference: entry.item.reference,
    canonicalPath: entry.urlPath,
    prev: cPages[i - 1],
    next: cPages[i + 1],
  });
  writeFileSync(path.join(learnDir, `${entry.slug}.html`), html);
});

// Generate Arduino lab pages (each linking to its own unique ?page=arduino&lab=<id>)
aPages.forEach((entry, i) => {
  const html = renderLessonPage({
    title: entry.item.title,
    badge: `Arduino Uno R3 · ${entry.mod?.name ?? "Lab"}`,
    isArduino: true,
    summary: entry.item.plain || entry.item.detail || "",
    keywords: entry.item.keywords,
    code: entry.item.code,
    runUrl: `/?page=arduino&lab=${entry.item.id}`,
    runLabel: "Open in Uno R3 simulator",
    reference: entry.item.reference,
    canonicalPath: entry.urlPath,
    prev: aPages[i - 1],
    next: aPages[i + 1],
  });
  writeFileSync(path.join(learnArdDir, `${entry.slug}.html`), html);
});

// Generate ESP32 lab pages (each linking to its own unique ?page=esp32&lab=<id>)
ePages.forEach((entry, i) => {
  const html = renderLessonPage({
    title: entry.item.title,
    badge: `ESP32 DevKit V1 · ${entry.mod?.name ?? "Lab"}`,
    isArduino: true,
    summary: entry.item.plain || entry.item.detail || "",
    keywords: entry.item.keywords,
    code: entry.item.code,
    runUrl: `/?page=esp32&lab=${entry.item.id}`,
    runLabel: "Open in ESP32 simulator",
    reference: entry.item.reference,
    canonicalPath: entry.urlPath,
    prev: ePages[i - 1],
    next: ePages[i + 1],
  });
  writeFileSync(path.join(learnEspDir, `${entry.slug}.html`), html);
});

// Generate Pico lab pages (each linking to its own unique ?page=pico&lab=<id>)
picoPages.forEach((entry, i) => {
  const html = renderLessonPage({
    title: entry.item.title,
    badge: `Raspberry Pi Pico · ${entry.mod?.name ?? "Lab"}`,
    isArduino: true,
    summary: entry.item.plain || entry.item.detail || "",
    keywords: entry.item.keywords,
    code: entry.item.code,
    runUrl: `/?page=pico&lab=${entry.item.id}`,
    runLabel: "Open in Pico simulator",
    reference: entry.item.reference,
    canonicalPath: entry.urlPath,
    prev: picoPages[i - 1],
    next: picoPages[i + 1],
  });
  writeFileSync(path.join(learnPicoDir, `${entry.slug}.html`), html);
});

// Generate Python 3 lesson pages (each linking to its own unique ?page=python&lesson=<id>)
pyPages.forEach((entry, i) => {
  const html = renderLessonPage({
    title: entry.item.title,
    badge: `Python 3 · ${entry.mod?.name ?? "Lesson"}${entry.item.project ? " · Project" : ""}`,
    summary: entry.item.plain || entry.item.detail || "",
    keywords: entry.item.keywords,
    code: entry.item.code,
    runUrl: `/?page=python&lesson=${entry.item.id}`,
    runLabel: "Open in Python runner",
    reference: entry.item.reference,
    canonicalPath: entry.urlPath,
    prev: pyPages[i - 1],
    next: pyPages[i + 1],
  });
  writeFileSync(path.join(learnPyDir, `${entry.slug}.html`), html);
});

// Generate Raspberry Pi 4 lab pages
rpiPages.forEach((entry, i) => {
  const html = renderLessonPage({
    title: entry.item.title,
    badge: `Raspberry Pi 4 · ${entry.mod?.name ?? "Lab"}`,
    isArduino: true,
    summary: entry.item.plain || entry.item.detail || "",
    keywords: entry.item.keywords,
    code: entry.item.code,
    runUrl: `/?page=rpi&lesson=${entry.item.id}`,
    runLabel: "Open in Pi 4 simulator",
    reference: entry.item.reference,
    canonicalPath: entry.urlPath,
    prev: rpiPages[i - 1],
    next: rpiPages[i + 1],
  });
  writeFileSync(path.join(learnRpiDir, `${entry.slug}.html`), html);
});

// The public syllabus and the app read the same notes. The public copy works
// before the learner opens the interactive course or signs in.
function lessonUrl(track, id) {
  if (track === "c") return "/?lesson=" + id;
  const field = ["arduino", "esp32", "pico", "stm32"].includes(track) ? "lab" : "lesson";
  return "/?page=" + track + "&" + field + "=" + id;
}

function notesPreview(track, group, index = group.index) {
  const { summary, example } = technicalNotes[track + "ModuleNotes"][index];
  if (example.module !== group.name) throw Error("Mismatched notes for " + group.name);
  const url = lessonUrl(track, group.items[0].id) + "&tab=notes";
  return `<details class="moduleNotes">
    <summary>Study notes and worked example</summary>
    <p>${esc(summary)}</p>
    <p><strong>${esc(example.scenario)}</strong> ${esc(example.reasoning)}</p>
    <p>${esc(example.question)}</p>
    <details><summary>Reveal explanation</summary><p>${esc(example.answer)}</p></details>
    <a href="${esc(url)}">Open full module notes →</a>
  </details>`;
}

const lessonLists = { c: cPages, arduino: aPages, esp32: ePages, pico: picoPages, python: pyPages, rpi: rpiPages };
const courseIndex = tracks.map(([track, name, lessons, groups]) => {
  const pages = new Map(lessonLists[track]?.map(p => [p.item.id, p.urlPath]));
  const links = lessons.map(item => {
    const url = lessonUrl(track, item.id);
    const reading = pages.get(item.id);
    const label = esc(item.title);
    return reading
      ? `<li><a href="${esc(reading)}">${label}</a> · <a href="${esc(url)}">Open</a></li>`
      : `<li><a href="${esc(url)}">${label}</a></li>`;
  }).join("\n");
  return `<section class="mod" id="${track}">
    <h2>${esc(name)}</h2>
    <p><a href="/syllabus/${track}">Syllabus</a> · <a href="${esc(lessonUrl(track, lessons[0].id))}&amp;tab=notes">Study notes for ${groups.length} modules</a></p>
    <ul class="grid">${links}</ul>
  </section>`;
}).join("\n");


// Generate /learn/ index page
const learnIndex = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>All courses and study notes | Codnivo</title>
    <meta name="description" content="Find Codnivo lessons and module notes for programming, Git, electronics, Raspberry Pi and operating systems. Review worked examples and try a self-check." />
    <link rel="canonical" href="${site}/learn/" />
    <link rel="icon" href="/mark.svg" type="image/svg+xml" />
    <style>${pageStyle}</style>
    <link rel="stylesheet" href="/system.css" />
  </head>
  <body class="reference">
    <main>
      ${headerHtml("/?lesson=0", "Try a lesson")}
      <h1>All Codnivo lessons and study notes</h1>
      <nav aria-label="Jump to course">${tracks.map(([track, name]) => `<a href="#${track}">${esc(name)}</a>`).join(" · ")}</nav>
      ${courseIndex}
      ${footerHtml}
    </main>
  </body>
</html>
`;
writeFileSync(path.join(learnDir, "index.html"), learnIndex);

const cPageById = new Map(cPages.map((p) => [p.item.id, p]));
const aPageById = new Map(aPages.map((p) => [p.item.id, p]));
const picoPageById = new Map(picoPages.map((p) => [p.item.id, p]));
const ePageById = new Map(ePages.map((p) => [p.item.id, p]));
const pyPageById = new Map(pyPages.map((p) => [p.item.id, p]));
const rpiPageById = new Map(rpiPages.map((p) => [p.item.id, p]));

const stageSections = stages
  .map(([stageName, summary], stageIdx) => {
    const stageMods = modules
      .map((m, i) => ({ m, i }))
      .filter(({ m }) => m.stage === stageIdx)
      .map(({ m, i }) => {
        const items = m.items
          .filter((item) => core.includes(item))
          .map((item) => {
            const p = cPageById.get(item.id);
            return `<li><a href="${p.urlPath}">${esc(item.title)}</a> · <a href="/?lesson=${item.id}" style="font-size:12.5px;opacity:.8">Run</a></li>`;
          })
          .join("\n            ");
        return `
        <section class="mod">
          <h3>${String(i + 1).padStart(2, "0")} · ${esc(m.name)}</h3>
          <p>${esc(m.goal)}</p>
          ${notesPreview("c", m, i)}
          <ul class="grid">
            ${items}
          </ul>
        </section>`;
      })
      .join("\n");
    return `
      <section>
        <h2>Stage ${stageIdx + 1}: ${esc(stageName)}</h2>
        <p>${esc(summary)}</p>
${stageMods}
      </section>`;
  })
  .join("\n");

const arduinoSections = arduinoStages
  .map(([stageName, summary], stageIdx) => {
    const stageMods = arduinoModules
      .filter((m) => m.stage === stageIdx)
      .map((m) => {
        const items = m.items
          .map((item) => {
            const p = aPageById.get(item.id);
            return `<li><a href="/?page=arduino&amp;lab=${item.id}">${esc(item.title)}</a> · <a href="${p.urlPath}" style="font-size:12.5px;opacity:.8">Notes</a></li>`;
          })
          .join("\n            ");
        return `
        <section class="mod">
          <h3>${String(m.index + 1).padStart(2, "0")} · ${esc(m.name)}</h3>
          <p>${esc(m.goal)}</p>
          ${notesPreview("arduino", m)}
          <ul class="grid">
            ${items}
          </ul>
        </section>`;
      })
      .join("\n");
    return `
      <section>
        <h2>Arduino Stage ${stageIdx + 1}: ${esc(stageName)}</h2>
        <p>${esc(summary)}</p>
        ${stageMods}
      </section>`;
  })
  .join("\n");

// 1) /syllabus — Clean chooser page (C, Arduino & ESP32 kept SEPARATE, never merged!)
const esp32Sections = esp32Stages
  .map(([stageName, summary], stageIdx) => {
    const stageMods = esp32Modules
      .filter((m) => m.stage === stageIdx)
      .map((m) => {
        const items = m.items
          .map((item) => {
            const p = ePageById.get(item.id);
            return `<li><a href="/?page=esp32&amp;lab=${item.id}">${esc(item.title)}</a> · <a href="${p.urlPath}" style="font-size:12.5px;opacity:.8">Notes</a></li>`;
          })
          .join("\n            ");
        return `
        <section class="mod">
          <h3>${String(m.index + 1).padStart(2, "0")} · ${esc(m.name)}</h3>
          <p>${esc(m.goal)}</p>
          ${notesPreview("esp32", m)}
          <ul class="grid">
            ${items}
          </ul>
        </section>`;
      })
      .join("\n");
    return `
      <section>
        <h2>ESP32 Stage ${stageIdx + 1}: ${esc(stageName)}</h2>
        <p>${esc(summary)}</p>
        ${stageMods}
      </section>`;
  })
  .join("\n");

const picoSections = picoStages
  .map(([stageName, summary], stageIdx) => {
    const stageMods = picoModules
      .filter((m) => m.stage === stageIdx)
      .map((m) => {
        const items = m.items
          .map((item) => {
            const p = picoPageById.get(item.id);
            return `<li><a href="/?page=pico&amp;lab=${item.id}">${esc(item.title)}</a> · <a href="${p.urlPath}" style="font-size:12.5px;opacity:.8">Notes</a></li>`;
          })
          .join("\n            ");
        return `
        <section class="mod">
          <h3>${String(m.index + 1).padStart(2, "0")} · ${esc(m.name)}</h3>
          <p>${esc(m.goal)}</p>
          ${notesPreview("pico", m)}
          <ul class="grid">
            ${items}
          </ul>
        </section>`;
      })
      .join("\n");
    return `
      <section>
        <h2>Pico Stage ${stageIdx + 1}: ${esc(stageName)}</h2>
        <p>${esc(summary)}</p>
        ${stageMods}
      </section>`;
  })
  .join("\n");

const syllabusHub = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Course syllabi · Programming, operating systems and electronics | Codnivo</title>
    <meta
      name="description"
      content="Explore Codnivo’s courses in programming, Git, operating systems, Bash and embedded electronics. Browse lessons and open interactive browser labs."
    />
    <meta name="robots" content="index, follow" />
    <link rel="canonical" href="${site}/syllabus" />
    <link rel="icon" href="/mark.svg" type="image/svg+xml" />
    <style>${pageStyle}</style>
    <link rel="stylesheet" href="/system.css" />
  </head>
  <body class="reference">
    <main>
      ${headerHtml("/?page=library", "Open Dashboard")}
      <span class="badge">Learn Embedded Systems from Scratch</span>
      <h1>Choose a Syllabus</h1>
      <p>Choose C, Python 3, Java, Git &amp; GitHub, Operating Systems, Arduino Uno R3, ESP32, Raspberry Pi Pico, STM32 Nucleo-F401RE, or Raspberry Pi 4. Each track has its own syllabus and interactive lab.</p>
      <div class="chooser">
        <a class="trackCard" href="/syllabus/c">
          <span class="badge">Track 1 · Software Foundations</span>
          <h2>C Programming Syllabus</h2>
          <p>${core.length} lessons across ${modules.length} modules — printf to pointers, memory, structs, data structures, and Beyond C.</p>
          <span class="go">View C Syllabus (${modules.length} modules) →</span>
        </a>
        <a class="trackCard ard" href="/syllabus/arduino">
          <span class="badge ard">Track 2 · 5V Hardware Labs</span>
          <h2>Arduino Uno R3 Syllabus</h2>
          <p>${arduinoLessons.length} hands-on labs across ${arduinoModules.length} modules — LEDs, PWM, sensors, servo, LCD1602, interrupts, EEPROM &amp; stations.</p>
          <span class="go">View Arduino Syllabus (${arduinoModules.length} modules) →</span>
        </a>
        <a class="trackCard esp" href="/syllabus/esp32">
          <span class="badge esp">Track 3 · 3.3V Wi-Fi &amp; IoT</span>
          <h2>ESP32 DevKit V1 Syllabus</h2>
          <p>${esp32Lessons.length} hands-on labs across ${esp32Modules.length} modules — 12-bit ADC, LEDC PWM, touch, deep sleep, Wi-Fi STA/AP &amp; IoT Hub.</p>
          <span class="go">View ESP32 Syllabus (${esp32Modules.length} modules) →</span>
        </a>
        <a class="trackCard ard" href="/syllabus/pico">
          <span class="badge ard">Track 4 · RP2040 Arduino C++</span>
          <h2>Raspberry Pi Pico Syllabus</h2>
          <p>${picoLessons.length} labs in ${picoModules.length} modules. Start with GPIO, read sensors and build a desk monitor.</p>
          <span class="go">View Pico syllabus →</span>
        </a>
        <a class="trackCard py" href="/syllabus/python">
          <span class="badge py">Track 5 · Beginner to Advanced</span>
          <h2>Python 3 Syllabus</h2>
          <p>${pythonLessons.length} lessons across ${pythonModules.length} modules with ${pythonProjectsCount} projects — variables, games, OOP, files, APIs &amp; PyQt5 desktop apps.</p>
          <span class="go">View Python Syllabus (${pythonModules.length} modules) →</span>
        </a>
        <a class="trackCard rpi" href="/syllabus/rpi">
          <span class="badge rpi">Track 6 · Linux SBC &amp; AI Vision</span>
          <h2>Raspberry Pi 4 Syllabus</h2>
          <p>${rpiLessons.length} labs across ${rpiModules.length} modules — GPIO, I²C sensors, SPI TFT LCD, MCP3008, NeoPixels &amp; Pi Camera vision.</p>
          <span class="go">View Raspberry Pi Syllabus (${rpiModules.length} modules) →</span>
        </a>
        <a class="trackCard" href="/syllabus/git">
          <span class="badge">Track 7 · Version Control</span>
          <h2>Git &amp; GitHub Syllabus</h2>
          <p>${gitLessons.length} timestamped lessons across ${gitModules.length} modules — init, staging, commits, branches, conflicts, rebase &amp; PRs.</p>
          <span class="go">View Git &amp; GitHub Syllabus (${gitModules.length} modules) →</span>
        </a>
        <a class="trackCard" href="/syllabus/java">
          <span class="badge">Track 8 · OOP &amp; JVM</span>
          <h2>Java 21 Syllabus</h2>
          <p>${javaLessons.length} lessons across ${javaModules.length} modules — variables, loops, games, OOP, collections, files &amp; multithreading.</p>
          <span class="go">View Java Syllabus (${javaModules.length} modules) →</span>
        </a>
        <a class="trackCard" href="/syllabus/stm32">
          <span class="badge">Track 9 · ARM Cortex-M4</span>
          <h2>STM32 Nucleo-F401RE Syllabus</h2>
          <p>${stm32Lessons.length} labs across ${stm32Modules.length} modules — HAL GPIO, USART2, 12-bit ADC, timers/PWM, I2C, EXTI, DMA, IWDG &amp; Flash.</p>
          <span class="go">View STM32 Syllabus (${stm32Modules.length} modules) →</span>
        </a>
        <a class="trackCard" href="/syllabus/os">
          <span class="badge">Track 10 · Linux</span>
          <h2>Operating Systems Syllabus</h2>
          <p>${osLessons.length} lessons covering processes, synchronization, memory, storage, Bash and embedded Linux.</p>
          <span class="go">View Operating Systems Syllabus →</span>
        </a>
      </div>
      ${footerHtml}
    </main>
  </body>
</html>
`;

// 2) /syllabus/c — ONLY C Programming & Beyond C
const syllabusC = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>C Programming Syllabus — Codnivo Embedded Systems</title>
    <meta
      name="description"
      content="Complete C17 & Beyond C syllabus (${modules.length} modules, ${core.length} lessons) to build strong embedded systems programming foundations."
    />
    <meta name="robots" content="index, follow" />
    <link rel="canonical" href="${site}/syllabus/c" />
    <link rel="icon" href="/mark.svg" type="image/svg+xml" />
    <style>${pageStyle}</style>
    <link rel="stylesheet" href="/system.css" />
  </head>
  <body class="reference">
    <main>
      ${headerHtml("/?lesson=0", "Start C Course")}
      <nav class="tabs" aria-label="Syllabi">
        <a href="/syllabus">All Syllabi</a>
        <a class="active" href="/syllabus/c">C Programming (${modules.length})</a>
        <a href="/syllabus/python">Python (${pythonModules.length})</a>
        <a href="/syllabus/arduino">Arduino Uno R3 (${arduinoModules.length})</a>
        <a href="/syllabus/esp32">ESP32 (${esp32Modules.length})</a>
        <a href="/syllabus/pico">Pico (${picoModules.length})</a>
        <a href="/contact">Contact me</a>
      </nav>
      <span class="badge">Embedded Systems · Track 1</span>
      <h1>C Programming Syllabus</h1>
      <p>
        ${core.length} core lessons across ${modules.length} modules and ${stages.length} stages.
        Includes quizzes, graded coding exercises, simple verified notes, and an in-browser WebAssembly Clang compiler.
      </p>
${stageSections}
      ${footerHtml}
    </main>
  </body>
</html>
`;

// 3) /syllabus/arduino — ONLY Arduino Uno R3
const syllabusArduino = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Arduino Uno R3 Syllabus — Codnivo Embedded Systems</title>
    <meta
      name="description"
      content="Complete Arduino Uno R3 & Embedded C syllabus (${arduinoModules.length} modules, ${arduinoLessons.length} interactive labs) with live browser simulator."
    />
    <meta name="robots" content="index, follow" />
    <link rel="canonical" href="${site}/syllabus/arduino" />
    <link rel="icon" href="/mark.svg" type="image/svg+xml" />
    <style>${pageStyle}</style>
    <link rel="stylesheet" href="/system.css" />
  </head>
  <body class="reference">
    <main>
      ${headerHtml("/?page=arduino&lab=0", "Open Arduino Lab")}
      <nav class="tabs" aria-label="Syllabi">
        <a href="/syllabus">All Syllabi</a>
        <a href="/syllabus/c">C Programming (${modules.length})</a>
        <a href="/syllabus/python">Python (${pythonModules.length})</a>
        <a class="active ard" href="/syllabus/arduino">Arduino Uno R3 (${arduinoModules.length})</a>
        <a href="/syllabus/esp32">ESP32 (${esp32Modules.length})</a>
        <a href="/syllabus/pico">Pico (${picoModules.length})</a>
        <a href="/contact">Contact me</a>
      </nav>
      <span class="badge ard">Embedded Systems · Track 2</span>
      <h1>Arduino Uno R3 Syllabus</h1>
      <p>
        ${arduinoLessons.length} interactive labs across ${arduinoModules.length} modules and ${arduinoStages.length} stages, each with its own direct link, 3D Uno R3 simulator, plain-English code explanation, verified notes, and AI tutor.
      </p>
      ${arduinoSections}
      ${footerHtml}
    </main>
  </body>
</html>
`;

// 4) /syllabus/esp32 — ONLY ESP32 DevKit V1
const syllabusEsp32 = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>ESP32 DevKit V1 Syllabus — Codnivo Embedded Systems</title>
    <meta
      name="description"
      content="Complete ESP32 DevKit V1 Wi-Fi & IoT syllabus (${esp32Modules.length} modules, ${esp32Lessons.length} interactive labs) with live browser simulator."
    />
    <meta name="robots" content="index, follow" />
    <link rel="canonical" href="${site}/syllabus/esp32" />
    <link rel="icon" href="/mark.svg" type="image/svg+xml" />
    <style>${pageStyle}</style>
    <link rel="stylesheet" href="/system.css" />
  </head>
  <body class="reference">
    <main>
      ${headerHtml("/?page=esp32&lab=0", "Open ESP32 Lab")}
      <nav class="tabs" aria-label="Syllabi">
        <a href="/syllabus">All Syllabi</a>
        <a href="/syllabus/c">C Programming (${modules.length})</a>
        <a href="/syllabus/python">Python (${pythonModules.length})</a>
        <a href="/syllabus/arduino">Arduino Uno R3 (${arduinoModules.length})</a>
        <a class="active esp" href="/syllabus/esp32">ESP32 (${esp32Modules.length})</a>
        <a href="/syllabus/pico">Pico (${picoModules.length})</a>
        <a href="/contact">Contact me</a>
      </nav>
      <span class="badge esp">Embedded Systems · Track 3</span>
      <h1>ESP32 DevKit V1 Syllabus</h1>
      <p>
        ${esp32Lessons.length} interactive labs across ${esp32Modules.length} modules and ${esp32Stages.length} stages, covering 3.3V GPIOs, 12-bit ADC, LEDC PWM, capacitive touch, I2C LCD, sensors, interrupts, Flash/EEPROM, deep sleep, Wi-Fi STA/AP, and a Smart IoT Hub capstone.
      </p>
      ${esp32Sections}
      ${footerHtml}
    </main>
  </body>
</html>
`;

const syllabusPico = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Raspberry Pi Pico Syllabus — Codnivo Embedded Systems</title>
    <meta
      name="description"
      content="Complete Raspberry Pi Pico RP2040 syllabus (${picoModules.length} modules, ${picoLessons.length} interactive labs) with live browser simulator."
    />
    <meta name="robots" content="index, follow" />
    <link rel="canonical" href="${site}/syllabus/pico" />
    <link rel="icon" href="/mark.svg" type="image/svg+xml" />
    <style>${pageStyle}</style>
    <link rel="stylesheet" href="/system.css" />
  </head>
  <body class="reference">
    <main>
      ${headerHtml("/?page=pico&lab=0", "Open Pico Lab")}
      <nav class="tabs" aria-label="Syllabi">
        <a href="/syllabus">All Syllabi</a>
        <a href="/syllabus/c">C Programming (${modules.length})</a>
        <a href="/syllabus/python">Python (${pythonModules.length})</a>
        <a href="/syllabus/arduino">Arduino Uno R3 (${arduinoModules.length})</a>
        <a href="/syllabus/esp32">ESP32 (${esp32Modules.length})</a>
        <a class="active ard" href="/syllabus/pico">Pico (${picoModules.length})</a>
        <a href="/contact">Contact me</a>
      </nav>
      <span class="badge ard">Embedded Systems · Track 4</span>
      <h1>Raspberry Pi Pico Syllabus</h1>
      <p>
        ${picoLessons.length} interactive labs across ${picoModules.length} modules and ${picoStages.length} stages, using Arduino C++ on the original RP2040 Pico. Follow the pin map, try each sketch and build a desk monitor with a temperature alarm.
      </p>
      ${picoSections}
      ${footerHtml}
    </main>
  </body>
</html>
`;

const sitemapEntries = [
  { loc: `${site}/`, priority: "1.0" },
  { loc: `${site}/syllabus`, priority: "0.9" },
  { loc: `${site}/syllabus/c`, priority: "0.9" },
  { loc: `${site}/syllabus/python`, priority: "0.9" },
  { loc: `${site}/syllabus/arduino`, priority: "0.9" },
  { loc: `${site}/syllabus/esp32`, priority: "0.9" },
  { loc: `${site}/syllabus/pico`, priority: "0.9" },
  { loc: `${site}/syllabus/rpi`, priority: "0.9" },
  { loc: `${site}/syllabus/git`, priority: "0.9" },
  { loc: `${site}/syllabus/java`, priority: "0.9" },
  { loc: `${site}/syllabus/os`, priority: "0.9" },
  { loc: `${site}/syllabus/stm32`, priority: "0.9" },
  { loc: `${site}/learn/`, priority: "0.9" },
  { loc: `${site}/contact`, priority: "0.5" },
  { loc: `${site}/privacy`, priority: "0.4" },
  { loc: `${site}/wiring`, priority: "0.7" },
  { loc: `${site}/security`, priority: "0.4" },
  ...cPages.map((p) => ({ loc: `${site}${p.urlPath}`, priority: "0.7" })),
  ...pyPages.map((p) => ({ loc: `${site}${p.urlPath}`, priority: "0.7" })),
  ...aPages.map((p) => ({ loc: `${site}${p.urlPath}`, priority: "0.7" })),
  ...ePages.map((p) => ({ loc: `${site}${p.urlPath}`, priority: "0.7" })),
  ...picoPages.map((p) => ({ loc: `${site}${p.urlPath}`, priority: "0.7" })),
  ...rpiPages.map((p) => ({ loc: `${site}${p.urlPath}`, priority: "0.7" })),
];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapEntries
  .map(
    (e) =>
      `  <url>\n    <loc>${e.loc}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>${e.priority}</priority>\n  </url>`,
  )
  .join("\n")}
</urlset>
`;

writeFileSync(path.join(publicDir, "sitemap.xml"), sitemap);
writeFileSync(path.join(publicDir, "syllabus.html"), syllabusHub);
writeFileSync(path.join(syllabusDir, "c.html"), syllabusC);
writeFileSync(path.join(syllabusDir, "arduino.html"), syllabusArduino);
writeFileSync(path.join(syllabusDir, "pico.html"), syllabusPico.replace(/[ \t]+$/gm, ""));
writeFileSync(path.join(syllabusDir, "esp32.html"), syllabusEsp32);
const pythonSections = pythonStages
  .map(([stageName, summary], stageIdx) => {
    const stageMods = pythonModules
      .filter((m) => m.stage === stageIdx)
      .map((m) => {
        const items = m.items
          .map((item) => {
            const p = pyPageById.get(item.id);
            return `<li><a href="/?page=python&amp;lesson=${item.id}">${item.project ? "⭐ " : ""}${esc(item.title)}</a> · <a href="${p.urlPath}" style="font-size:12.5px;opacity:.8">Notes</a></li>`;
          })
          .join("\n            ");
        return `
        <section class="mod">
          <h3>${String(m.index + 1).padStart(2, "0")} · ${esc(m.name)}</h3>
          <p>${esc(m.goal)}</p>
          ${notesPreview("python", m)}
          <ul class="grid">
            ${items}
          </ul>
        </section>`;
      })
      .join("\n");
    return `
      <section>
        <h2>Python Stage ${stageIdx + 1}: ${esc(stageName)}</h2>
        <p>${esc(summary)}</p>
        ${stageMods}
      </section>`;
  })
  .join("\n");
const syllabusPython = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Python 3 Syllabus (Beginner to Advanced) — Codnivo</title>
    <meta
      name="description"
      content="Complete beginner-to-advanced Python 3 syllabus (${pythonModules.length} modules, ${pythonLessons.length} lessons, ${pythonProjectsCount} projects) including OOP, files, APIs & PyQt5 GUI apps."
    />
    <meta name="robots" content="index, follow" />
    <link rel="canonical" href="${site}/syllabus/python" />
    <link rel="icon" href="/mark.svg" type="image/svg+xml" />
    <style>${pageStyle}</style>
    <link rel="stylesheet" href="/system.css" />
  </head>
  <body class="reference">
    <main>
      ${headerHtml("/?page=python&lesson=0", "Start Python Course")}
      <nav class="tabs" aria-label="Syllabi">
        <a href="/syllabus">All Syllabi</a>
        <a href="/syllabus/c">C Programming (${modules.length})</a>
        <a class="active py" href="/syllabus/python">Python (${pythonModules.length})</a>
        <a href="/syllabus/arduino">Arduino Uno R3 (${arduinoModules.length})</a>
        <a href="/syllabus/esp32">ESP32 (${esp32Modules.length})</a>
        <a href="/syllabus/pico">Pico (${picoModules.length})</a>
        <a href="/contact">Contact me</a>
      </nav>
      <span class="badge py">Python 3 · Track 5 · Beginner to Advanced</span>
      <h1>Python 3 Syllabus</h1>
      <p>
        ${pythonLessons.length} interactive lessons across ${pythonModules.length} modules and ${pythonStages.length} stages, featuring ${pythonProjectsCount} hands-on ⭐ projects — from variables and games to OOP, decorators, file I/O, APIs, and PyQt5 desktop apps.
      </p>
      ${pythonSections}
      ${footerHtml}
    </main>
  </body>
</html>
`;
writeFileSync(path.join(syllabusDir, "python.html"), syllabusPython);
const rpiSections = rpiStages
  .map(([stageName, summary], stageIdx) => {
    const stageMods = rpiModules
      .filter((m) => m.stage === stageIdx)
      .map((m) => {
        const items = m.items
          .map((item) => {
            const p = rpiPageById.get(item.id);
            return `<li><a href="/?page=rpi&amp;lesson=${item.id}">${esc(item.title)}</a> · <a href="${p.urlPath}" style="font-size:12.5px;opacity:.8">Notes</a></li>`;
          })
          .join("\n            ");
        return `
        <section class="mod">
          <h3>${String(m.index + 1).padStart(2, "0")} · ${esc(m.name)}</h3>
          <p>${esc(m.goal)}</p>
          ${notesPreview("rpi", m)}
          <ul class="grid">
            ${items}
          </ul>
        </section>`;
      })
      .join("\n");
    return `
      <section>
        <h2>Raspberry Pi Stage ${stageIdx + 1}: ${esc(stageName)}</h2>
        <p>${esc(summary)}</p>
        ${stageMods}
      </section>`;
  })
  .join("\n");
const syllabusRpi = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Raspberry Pi 4 Syllabus — Codnivo Embedded &amp; Linux Systems</title>
    <meta name="description" content="Complete Raspberry Pi 4 syllabus (${rpiModules.length} modules, ${rpiLessons.length} labs) covering GPIO, I2C, SPI TFT LCD, MCP3008, WS2812B & AI Camera vision." />
    <meta name="robots" content="index, follow" />
    <link rel="canonical" href="${site}/syllabus/rpi" />
    <link rel="icon" href="/mark.svg" type="image/svg+xml" />
    <style>${pageStyle}</style>
    <link rel="stylesheet" href="/system.css" />
  </head>
  <body class="reference">
    <main>
      ${headerHtml("/?page=rpi&lesson=0", "Open Raspberry Pi Lab")}
      <nav class="tabs" aria-label="Syllabi">
        <a href="/syllabus">All Syllabi</a>
        <a href="/syllabus/c">C Programming (${modules.length})</a>
        <a href="/syllabus/python">Python (${pythonModules.length})</a>
        <a href="/syllabus/arduino">Arduino Uno R3 (${arduinoModules.length})</a>
        <a href="/syllabus/esp32">ESP32 (${esp32Modules.length})</a>
        <a href="/syllabus/pico">Pico (${picoModules.length})</a>
        <a class="active rpi" href="/syllabus/rpi">Raspberry Pi 4 (${rpiModules.length})</a>
        <a href="/contact">Contact me</a>
      </nav>
      <span class="badge rpi">Raspberry Pi 4 · Track 6 · Linux SBC &amp; AI Vision</span>
      <h1>Raspberry Pi 4 Syllabus</h1>
      <p>${rpiLessons.length} hands-on labs across ${rpiModules.length} modules and ${rpiStages.length} stages paired with Codnivo's integrated 3D Raspberry Pi simulator.</p>
      ${rpiSections}
      ${footerHtml}
    </main>
  </body>
</html>
`;
writeFileSync(path.join(syllabusDir, "rpi.html"), syllabusRpi);

function buildExtraSyllabus(slug, title, badge, intro, stageList, modList, launchHref, launchLabel) {
  const sections = stageList.map(([stageName, summary], sIdx) => {
    const mods = modList.filter((m) => m.stage === sIdx).map((m) => {
      const items = m.items.map((item) => `<li><a href="/?page=${slug}&amp;${slug === "stm32" ? "lab" : "lesson"}=${item.id}">${esc(item.title)}</a>${slug === "os" && item.seconds !== undefined ? ` <a href="${esc(videoUrl(item.seconds))}" target="_blank" rel="noreferrer">Video · ${timecode(item.seconds)}</a>` : ""}</li>`).join("\n            ");
      return `<section class="mod"><h3>${String(m.index + 1).padStart(2, "0")} · ${esc(m.name)}</h3><p>${esc(m.goal)}</p>${notesPreview(slug, m)}<ul class="grid">${items}</ul>${slug === "os" ? m.refs.map(k => `<a href="${esc(sources[k][1])}">${esc(sources[k][0])}</a>`).join(" · ") : ""}</section>`;
    }).join("\n");
    return `<section><h2>Stage ${sIdx + 1}: ${esc(stageName)}</h2><p>${esc(summary)}</p>${mods}</section>`;
  }).join("\n");
  return `<!doctype html><html lang="en"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${esc(title)} — Codnivo</title><meta name="description" content="${esc(intro)}" /><meta name="robots" content="index, follow" /><link rel="canonical" href="${site}/syllabus/${slug}" /><link rel="icon" href="/mark.svg" type="image/svg+xml" /><style>${pageStyle}</style><link rel="stylesheet" href="/system.css" /></head><body class="reference"><main>${headerHtml(launchHref, launchLabel)}<nav class="tabs" aria-label="Syllabi"><a href="/syllabus">All Syllabi</a><a href="/syllabus/c">C</a><a href="/syllabus/python">Python</a><a href="/syllabus/java">Java</a><a href="/syllabus/git">Git</a><a href="/syllabus/arduino">Arduino</a><a href="/syllabus/esp32">ESP32</a><a href="/syllabus/pico">Pico</a><a href="/syllabus/stm32">STM32</a><a href="/syllabus/rpi">Pi 4</a><a href="/syllabus/os">OS</a></nav><span class="badge">${esc(badge)}</span><h1>${esc(title)}</h1><p>${esc(intro)}</p>${sections}${footerHtml}</main></body></html>`;
}
writeFileSync(path.join(syllabusDir, "os.html"), buildExtraSyllabus("os", "Operating Systems Syllabus", "Track 10 · Linux", "Learn operating systems through visual models and an in-browser Alpine Linux machine with Bash.", [
  ["Operating systems", "Follow the seven chapters in video order. Each lesson includes a worked example, a knowledge check and an optional Bash exercise."],
  ["Linux practice", "Work inside an isolated x86 guest with a real Bash shell."],
  ["Applied OS concepts", "Explore interrupts, process communication, timing budgets and service recovery with real-world examples."],
  ["Embedded Linux", "Compare hardware targets, stage a tool and build a sensor logger."],
], osModules.map((m,index) => ({...m,index,stage:m.start!==undefined?0:m.applied?2:m.refs.includes("pi")?3:1,goal:m.challenge[0]})), "/?page=os", "Open Operating Systems"));
writeFileSync(path.join(syllabusDir, "git.html"), buildExtraSyllabus("git", "Git & GitHub Syllabus", "Track 7 · Version Control", `${gitLessons.length} timestamped lessons across ${gitModules.length} modules and ${gitStages.length} stages.`, gitStages, gitModules, "/?page=git&lesson=0", "Start Git Course"));
writeFileSync(path.join(syllabusDir, "java.html"), buildExtraSyllabus("java", "Java 21 Syllabus", "Track 8 · OOP & JVM", `${javaLessons.length} lessons across ${javaModules.length} modules and ${javaStages.length} stages with hands-on projects.`, javaStages, javaModules, "/?page=java&lesson=0", "Start Java Course"));
writeFileSync(path.join(syllabusDir, "stm32.html"), buildExtraSyllabus("stm32", "STM32 Nucleo-F401RE Syllabus", "Track 9 · ARM Cortex-M4", `${stm32Lessons.length} labs across ${stm32Modules.length} modules and ${stm32Stages.length} stages — from blinking PA5 to Smart Monitor capstone.`, stm32Stages, stm32Modules, "/?page=stm32&lab=0", "Open STM32 Lab"));

console.log(
  `Generated sitemap.xml (${sitemapEntries.length} URLs), separate /syllabus hub + 10 tracks, and ${cPages.length + pyPages.length + aPages.length + ePages.length + picoPages.length + rpiPages.length} /learn/* pages.`,
);
