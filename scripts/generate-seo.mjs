import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { core, lessons, modules, stages } from "../catalog.js";
import {
  arduinoStages,
  arduinoModules,
  arduinoLessons,
} from "../arduino-course.js";

const site = "https://codnivo.in";
const repo = "https://github.com/vuppurohith10-lab/codenivo";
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

const pageStyle = `
  :root { color-scheme: light dark; font: 16px/1.6 system-ui, -apple-system, sans-serif; }
  body { margin: 0; background: #f6f7fa; color: #181a29; }
  main { max-width: 820px; margin: 0 auto; padding: 32px 20px 64px; }
  header { display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; margin-bottom: 24px; }
  a { color: #2f74d0; text-decoration: none; font-weight: 600; }
  a:hover { text-decoration: underline; }
  .cta { background: #2f74d0; color: #fff; padding: 10px 18px; border-radius: 10px; display: inline-flex; align-items: center; gap: 6px; }
  .cta:hover { text-decoration: none; background: #235fae; }
  .badge { display: inline-block; font-size: 12px; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; color: #2f74d0; background: #e8f1fc; padding: 4px 10px; border-radius: 999px; }
  h1 { font-size: clamp(26px, 4.5vw, 38px); letter-spacing: -0.03em; margin: 10px 0 8px; }
  article.card, section.mod { background: #fff; border: 1px solid #e4e5ed; border-radius: 16px; padding: 22px 24px; margin: 16px 0; }
  pre { background: #141824; color: #e2e8f0; padding: 14px 16px; border-radius: 12px; overflow-x: auto; font: 13.5px/1.55 ui-monospace, SFMono-Regular, Menlo, monospace; }
  dl { display: grid; gap: 8px; margin: 0; }
  dl div { background: #f3f4f8; padding: 10px 12px; border-radius: 10px; }
  dt { font-weight: 700; font-family: ui-monospace, monospace; font-size: 13.5px; }
  dd { margin: 2px 0 0; color: #454657; font-size: 14px; }
  ul.grid { margin: 0; padding-left: 20px; display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 6px 18px; }
  footer { margin-top: 40px; padding-top: 18px; border-top: 1px solid #e4e5ed; font-size: 13px; color: #64748b; display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
  @media (prefers-color-scheme: dark) {
    body { background: #11121a; color: #f6f6fe; }
    article.card, section.mod { background: #1a1b26; border-color: #303243; }
    dl div { background: #252638; }
    dd { color: #d5d6e6; }
    footer { border-color: #303243; color: #94a3b8; }
    a { color: #60a5fa; }
    .badge { background: #1e293b; color: #93c5fd; }
  }
`;

const footerHtml = `<footer>
  <span>Codnivo · Open source under <a href="${repo}/blob/main/LICENSE" rel="noopener noreferrer">ISC License</a></span>
  <span>
    <a href="${repo}" rel="noopener noreferrer">GitHub Repository</a> ·
    <a href="/syllabus.html">Syllabus</a> ·
    <a href="/learn/">All lessons</a> ·
    <a href="/security">Security</a>
  </span>
</footer>`;

function renderLessonPage({ title, badge, summary, keywords, code, runUrl, runLabel, reference, canonicalPath, prev, next }) {
  const kwHtml = keywords && Object.keys(keywords).length
    ? `<article class="card"><h2>Key terms in simple words</h2><dl>${Object.entries(keywords)
        .map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`)
        .join("")}</dl></article>`
    : "";
  const refHtml = reference
    ? `<p>Reference: <a href="${esc(reference[1])}" target="_blank" rel="noopener noreferrer">${esc(reference[0])}</a></p>`
    : "";
  const navHtml = prev || next
    ? `<nav style="display:flex;justify-content:space-between;gap:12px;margin-top:20px;flex-wrap:wrap">
        <span>${prev ? `<a href="${prev.urlPath}">← ${esc(prev.item.title)}</a>` : ""}</span>
        <span>${next ? `<a href="${next.urlPath}">${esc(next.item.title)} →</a>` : ""}</span>
      </nav>`
    : "";
  const desc = summary.slice(0, 155);
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${esc(title)} — Codnivo</title>
    <meta name="description" content="${esc(desc)}" />
    <link rel="canonical" href="${site}${canonicalPath}" />
    <link rel="icon" href="/mark.svg" type="image/svg+xml" />
    <meta property="og:title" content="${esc(title)} — Codnivo" />
    <meta property="og:description" content="${esc(desc)}" />
    <meta property="og:url" content="${site}${canonicalPath}" />
    <style>${pageStyle}</style>
  </head>
  <body>
    <main>
      <header>
        <a href="/learn/">← All lessons</a>
        <a class="cta" href="${runUrl}">${esc(runLabel)} →</a>
      </header>
      <span class="badge">${esc(badge)}</span>
      <h1>${esc(title)}</h1>
      <article class="card">
        <p>${esc(summary)}</p>
        <p><a class="cta" href="${runUrl}">${esc(runLabel)} →</a></p>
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
rmSync(learnDir, { recursive: true, force: true });
mkdirSync(learnArdDir, { recursive: true });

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

// Generate /learn/ index page
const learnIndex = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>All C &amp; Arduino Lessons — Codnivo</title>
    <meta name="description" content="Browse all ${cPages.length} C17 and Beyond C lessons plus ${aPages.length} Arduino Uno R3 labs with simple explanations and interactive sandboxes." />
    <link rel="canonical" href="${site}/learn/" />
    <link rel="icon" href="/mark.svg" type="image/svg+xml" />
    <style>${pageStyle}</style>
  </head>
  <body>
    <main>
      <header>
        <a href="/">← Codnivo Home</a>
        <a class="cta" href="/?lesson=0">Try a lesson →</a>
      </header>
      <h1>All Codnivo Lessons</h1>
      <p>${cPages.length} C17 &amp; Beyond C lessons and ${aPages.length} interactive Arduino Uno R3 labs.</p>
      <section class="mod">
        <h2>C17 &amp; Beyond C (${cPages.length} lessons)</h2>
        <ul class="grid">
          ${cPages.map((e) => `<li><a href="${e.urlPath}">${esc(e.item.title)}</a></li>`).join("\n          ")}
        </ul>
      </section>
      <section class="mod">
        <h2>Arduino Uno R3 Labs (${aPages.length} labs)</h2>
        <ul class="grid">
          ${aPages.map((e) => `<li><a href="${e.urlPath}">${esc(e.item.title)}</a> (<a href="/?page=arduino&amp;lab=${e.item.id}">Lab #${e.item.id + 1}</a>)</li>`).join("\n          ")}
        </ul>
      </section>
      ${footerHtml}
    </main>
  </body>
</html>
`;
writeFileSync(path.join(learnDir, "index.html"), learnIndex);

// Build syllabus linking every C lesson and every unique Arduino lab URL
const cPageById = new Map(cPages.map((p) => [p.item.id, p]));
const aPageById = new Map(aPages.map((p) => [p.item.id, p]));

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

const syllabus = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>C, Beyond C &amp; Arduino Syllabus — Codnivo</title>
    <meta
      name="description"
      content="Complete syllabus for Codnivo's free C17 & Beyond C (${modules.length} modules, ${core.length} lessons) and Arduino Uno R3 (${arduinoModules.length} modules, ${arduinoLessons.length} labs) courses."
    />
    <meta name="robots" content="index, follow" />
    <link rel="canonical" href="${site}/syllabus.html" />
    <link rel="icon" href="/mark.svg" type="image/svg+xml" />
    <style>${pageStyle}</style>
  </head>
  <body>
    <main>
      <header>
        <a href="/">← Codnivo</a>
        <a class="cta" href="/?lesson=0">Try a lesson →</a>
      </header>
      <h1>C &amp; Beyond C Course Syllabus</h1>
      <p>
        ${core.length} core lessons across ${modules.length} modules and ${stages.length} stages.
        Includes quizzes, graded coding exercises, simple verified notes, and an in-browser WebAssembly Clang compiler.
      </p>
${stageSections}
      <hr style="margin:48px 0;border:0;border-top:1px solid #cbd5e1" />
      <h1>Arduino &amp; Embedded C Syllabus</h1>
      <p>
        ${arduinoLessons.length} interactive labs across ${arduinoModules.length} modules and ${arduinoStages.length} stages, each with its own direct link, Wokwi-style Uno R3 simulator, plain-English code explanation, verified notes, and AI tutor.
      </p>
      ${arduinoSections}
      ${footerHtml}
    </main>
  </body>
</html>
`;

const sitemapEntries = [
  { loc: `${site}/`, priority: "1.0" },
  { loc: `${site}/syllabus.html`, priority: "0.9" },
  { loc: `${site}/learn/`, priority: "0.9" },
  { loc: `${site}/security`, priority: "0.4" },
  ...cPages.map((p) => ({ loc: `${site}${p.urlPath}`, priority: "0.7" })),
  ...aPages.map((p) => ({ loc: `${site}${p.urlPath}`, priority: "0.7" })),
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
writeFileSync(path.join(publicDir, "syllabus.html"), syllabus);
console.log(
  `Generated sitemap.xml (${sitemapEntries.length} URLs), syllabus.html, and ${cPages.length + aPages.length} /learn/* pages.`,
);
