import { writeFileSync } from "node:fs";
import path from "node:path";
import { core, modules, stages } from "../catalog.js";
import { arduinoStages, arduinoModules, arduinoLessons } from "../arduino-course.js";

const site = "https://codnivo.in";
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${site}/</loc>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${site}/syllabus.html</loc>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
</urlset>
`;

const stageSections = stages
  .map(([stageName, summary], stageIdx) => {
    const stageMods = modules
      .map((m, i) => ({ m, i }))
      .filter(({ m }) => m.stage === stageIdx)
      .map(({ m, i }) => {
        const items = m.items
          .filter((item) => core.includes(item))
          .map(
            (item) =>
              `<li><a href="/?lesson=${item.id}">${esc(item.title)}</a></li>`,
          )
          .join("\n            ");
        return `
        <article class="mod">
          <h3>${String(i + 1).padStart(2, "0")} · ${esc(m.name)}</h3>
          <p>${esc(m.goal)}</p>
          <ul>
            ${items}
          </ul>
        </article>`;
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
          .map(
            (item) =>
              `<li><a href="/?page=arduino">${esc(item.title)}</a></li>`,
          )
          .join("\n            ");
        return `
        <article class="mod">
          <h3>${String(m.index + 1).padStart(2, "0")} · ${esc(m.name)}</h3>
          <p>${esc(m.goal)}</p>
          <ul>
            ${items}
          </ul>
        </article>`;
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
    <title>C &amp; Arduino Programming Syllabus — Codnivo</title>
    <meta
      name="description"
      content="Complete syllabus for Codnivo's free C17 (${modules.length} modules, ${core.length} lessons) and Arduino Uno R3 (${arduinoModules.length} modules, ${arduinoLessons.length} lessons) courses."
    />
    <meta name="robots" content="index, follow" />
    <link rel="canonical" href="${site}/syllabus.html" />
    <link rel="icon" href="/mark.svg" type="image/svg+xml" />
    <meta property="og:title" content="C Programming Syllabus — Codnivo" />
    <meta
      property="og:description"
      content="Explore all ${modules.length} modules and ${core.length} C programming lessons on Codnivo."
    />
    <meta property="og:url" content="${site}/syllabus.html" />
    <meta property="og:image" content="${site}/nivo.webp" />
    <style>
      :root { color-scheme: light dark; font: 16px/1.6 system-ui, -apple-system, sans-serif; }
      body { margin: 0; background: #f6f7fa; color: #181a29; }
      main { max-width: 860px; margin: 0 auto; padding: 32px 20px 64px; }
      header { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 24px; }
      a { color: #bc4113; text-decoration: none; font-weight: 600; }
      a:hover { text-decoration: underline; }
      .cta { background: #ec4c11; color: #fff; padding: 10px 18px; border-radius: 10px; }
      .cta:hover { text-decoration: none; background: #d4420e; }
      h1 { font-size: clamp(28px, 5vw, 42px); letter-spacing: -0.04em; margin: 0 0 8px; }
      section { margin-top: 36px; }
      .mod { background: #fff; border: 1px solid #e4e5ed; border-radius: 14px; padding: 18px 20px; margin: 14px 0; }
      .mod h3 { margin: 0 0 6px; font-size: 18px; }
      .mod p { margin: 0 0 10px; color: #454657; font-size: 14px; }
      ul { margin: 0; padding-left: 20px; display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 6px 18px; }
      @media (prefers-color-scheme: dark) {
        body { background: #11121a; color: #f6f6fe; }
        .mod { background: #1a1b26; border-color: #303243; }
        .mod p { color: #d5d6e6; }
        a { color: #ffa17a; }
      }
    </style>
  </head>
  <body>
    <main>
      <header>
        <a href="/">← Codnivo</a>
        <a class="cta" href="/">Start learning free</a>
      </header>
      <h1>C Programming Course Syllabus</h1>
      <p>
        ${core.length} core lessons across ${modules.length} modules and ${stages.length} stages.
        Every module includes quizzes, graded coding exercises, and an in-browser WebAssembly Clang compiler.
      </p>
${stageSections}
      <hr style="margin:48px 0;border:0;border-top:1px solid #cbd5e1" />
      <h1>Arduino &amp; Embedded C Syllabus</h1>
      <p>
        ${arduinoLessons.length} interactive labs across ${arduinoModules.length} modules and ${arduinoStages.length} stages, featuring a Wokwi-style Arduino Uno R3 simulator, Serial Monitor, wiring diagrams and AI tutor.
      </p>
      ${arduinoSections}
    </main>
  </body>
</html>
`;

const publicDir = path.join(process.cwd(), "public");
writeFileSync(path.join(publicDir, "sitemap.xml"), sitemap);
writeFileSync(path.join(publicDir, "syllabus.html"), syllabus);
console.log(
  `Generated public/sitemap.xml and public/syllabus.html (${modules.length} modules, ${core.length} lessons).`,
);
