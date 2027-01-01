import { chromium } from "playwright";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import {
  osLessons,
  osSequence,
  osModules,
  videoUrl,
} from "../src/courses/os/os-course.js";
import { models, schedule, paging } from "../src/courses/os/models.js";
assert.equal(schedule(5).at(-1).cells.join(""), "AAAAABBCCC");
assert.equal(schedule(1).at(-1).cells.join(""), "ABCABCACAA");
assert.equal(schedule(2).at(-1).cells.join(""), "AABBCCAACA");
assert.match(paging(false).at(-1).info, /5 faults/);
assert.match(paging(true).at(-1).info, /4 faults/);
assert.match(models.race.frames(false).at(-1).cells[2], /1$/);
assert.match(models.race.frames(true).at(-1).cells[2], /2$/);
assert.equal(osSequence.length, 84);
assert.equal(new Set(osSequence.map((l) => l.id)).size, 84);
const chapters = osSequence.filter((l) => l.seconds !== undefined);
assert.equal(chapters.length, 63);
assert.equal(chapters.at(-1).seconds, 88803);
for (const [i, l] of chapters.entries()) {
  assert.ok(l.example && (!i || l.seconds > chapters[i - 1].seconds));
  if (l.model) assert.ok(models[l.model]);
}
assert.deepEqual(
  models.timing.options.map((_, i) =>
    models.timing.frames(i).at(-1).cells.join(""),
  ),
  [
    "AAAAABBCCC",
    "AAAAABBCCC",
    "ABBCCCAAAA",
    "AAAAABBCCC",
    "AAACABCABC",
    "ABCCCBAAAA",
    "ABCBCCAAAA",
    "ABACBACACA",
  ],
);
assert.match(models.memory.frames(2).at(-1).info, /4 faults/);
assert.match(models.banker.frames(1).at(-1).info, /Unsafe/);
assert.match(models.address.frames(0).at(-1).info, /115/);
assert.match(models.disk.frames(3).at(-1).info, /90 tracks/);
assert.match(models.disk.frames(2).at(-1).info, /128 tracks/);
assert.match(models.deadline.frames(0).at(-1).info, /Missed by 3 ms/);
assert.match(models.deadline.frames(1).at(-1).info, /3 ms left/);
assert.match(models.pulse.frames(0).at(-1).metrics[0], /detected: 0/);
assert.match(models.pulse.frames(1).at(-1).metrics[0], /detected: 1/);
assert.match(models.inversion.frames(1).at(-1).info, /after 2 ms/);
assert.equal(osSequence.at(-1).id, 14);
const base = "http://127.0.0.1:3296";
const server = spawn(process.execPath, ["server/server.js"], {
  env: {
    ...process.env,
    PORT: "3296",
    DB_PATH: ":memory:",
    GOOGLE_CLIENT_ID: "",
    OFFLINE_TUTOR: "true",
  },
});
let browser;
try {
  await once(server.stdout, "data");
  browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  const p = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  p.setDefaultTimeout(12000);
  const errors = [],
    assets = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("request", (r) => {
    if (r.url().includes("/linux/root.bin")) assets.push(r.url());
  });
  const fit = async () =>
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "overflow " + p.url(),
    );
  await p.goto(base + "/syllabus/os");
  assert.equal(
    await p.locator('.mod li a[href*="page=os&lesson="]').count(),
    osSequence.length,
  );
  assert.deepEqual(
    await p
      .locator('a[href*="youtube.com/watch"]')
      .evaluateAll((links) => links.map((a) => a.href)),
    chapters.map((l) => videoUrl(l.seconds)),
  );
  await p.goto(base + "/?page=library&view=software");
  await p.locator(".featuredCard.os").click();
  const quiz = p.locator(".osQuiz");
  await p.getByRole("button", { name: "Step", exact: true }).click();
  assert.match(await p.locator(".osModel p").innerText(), /kernel/);
  await p.getByLabel("Reset simulation").click();
  await quiz.getByText(osLessons[0].q[2], { exact: true }).click();
  await quiz.getByText("Try again.", { exact: true }).waitFor();
  await quiz.getByText(osLessons[0].q[1], { exact: true }).click();
  await p.reload();
  await quiz.getByText("Correct.", { exact: true }).waitFor();
  for (const w of [320, 390, 768, 1280]) {
    await p.setViewportSize({ width: w, height: 844 });
    await fit();
  }
  const go = async (id) => {
    const detail = p
      .locator(".osList details")
      .nth(osModules.findIndex((m) => m.ids.includes(id)));
    if (!(await detail.evaluate((d) => d.open)))
      await detail.locator("summary").click();
    await p.locator(".osList button").nth(osLessons[id].position).click();
    await p
      .getByRole("heading", {
        level: 1,
        name: osLessons[id].title,
        exact: true,
      })
      .waitFor();
  };
  await p.getByText("Next lesson", { exact: true }).click();
  await p.waitForURL(/lesson=15/);
  assert.equal(await p.locator(".osField").count(), 1);
  await p.locator(".osField summary").click();
  assert.match(
    await p.locator(".osField p").innerText(),
    /camera delivers frames/,
  );
  await p.getByText("Previous", { exact: true }).click();
  await p.waitForURL(/lesson=0$/);
  await go(22);
  const compare = async (expected) => {
    await p.getByLabel("Simulation step").press("End");
    assert.equal(
      (
        await p
          .locator(".osTicks [data-job]")
          .evaluateAll((cells) => cells.map((el) => el.dataset.job))
      ).join(""),
      expected,
    );
  };
  await compare("BBCCCAAAAA");
  await p.getByLabel("Arrival times").selectOption("spread");
  await compare("AAAAABBCCC");
  await go(45);
  await p.getByLabel("Model setting").selectOption("1");
  await p.getByLabel("Simulation step").press("End");
  assert.match(await p.locator(".osModel p").innerText(), /Unsafe/);
  await go(2);
  await p.getByLabel("Model setting").selectOption("1");
  await p.getByLabel("Simulation step").press("End");
  assert.equal(await p.locator(".osTicks [data-job]").count(), 10);
  assert.equal(assets.length, 0);
  await p.getByRole("button", { name: "Start Linux", exact: true }).click();
  const shell = p.frameLocator(".osMachine iframe");
  const term = shell.locator(".xterm-rows");
  const ready = () =>
    shell.getByText("Ready", { exact: true }).waitFor({ timeout: 90000 });
  await ready();
  const guest = await p.locator(".osMachine iframe").elementHandle();
  await p.getByRole("button", {name: "Notes", exact: true}).click();
  await p.locator(".studyNotes").waitFor();
  assert.ok(await p.locator(".osMachine iframe").isHidden());
  await p.getByRole("button", {name: "Lesson", exact: true}).click();
  assert.ok(await guest.evaluate(frame => frame.isConnected));
  await ready();
  assert.equal(await shell.getByLabel("Linux memory").inputValue(), "256");
  await shell.getByText("Inspect system").click();
  await ready();
  await shell.locator(".osSnapshot").waitFor();
  console.log(await shell.locator(".osSnapshot").innerText());
  const matches = [
    /Bash 5/,
    /Open failed/,
    /kthreadd/,
    /VmSize|VmRSS/,
    /Parent 0/,
    /23/,
    /readings/,
    /sensor-1 OK/,
    /9\s+21\s+31/,
    /parent=\d+/,
    /wait status 143/,
    /sample=24/,
    /i.86|x86/,
    /station-ready/,
    /sensor-1 alert 34/,
  ];
  Object.assign(matches, {
    72: /10 ms LOW/,
    73: /Backlog 6/,
    74: /Margin 6 ms/,
    75: /End of stream/,
    76: /Queued 19 25/,
    77: /Published 8 26/,
    78: /slack -3 ms/,
    79: /Worst 3 ms/,
    80: /With boost 2 ms/,
    81: /Stale at 9/,
    82: /Recovered on 3/,
    83: /limit=30/,
  });
  const editor = shell.getByLabel("Bash script");
  for (const lesson of osSequence) {
    await go(lesson.id);
    await editor.evaluate(
      (el, code) =>
        new Promise((resolve, reject) => {
          const start = Date.now();
          const check = () =>
            el.value === code
              ? resolve()
              : Date.now() - start > 3000
                ? reject(Error("stale starter script"))
                : requestAnimationFrame(check);
          check();
        }),
      lesson.code,
    );
    const output = async () =>
      (await term.innerText())
        .split(/# lab\s*\n/)
        .at(-1)
        .trim();
    await shell.getByText("Run Bash", { exact: true }).click();
    await ready();
    await term
      .getByText(lesson.id === 14 ? /\[exit 1\]/ : /\[exit 0\]/)
      .last()
      .waitFor();
    await p.waitForTimeout(90);
    const text = await output();
    console.log(lesson.id, text.slice(-105));
    if (matches[lesson.id]) assert.match(text, matches[lesson.id]);
    assert.doesNotMatch(
      text,
      /command not found|syntax error|bad substitution|No such file or directory(?![\s\S]*Open failed)/,
    );
    assert.match(text, lesson.id === 14 ? /\[exit 1\]/ : /\[exit 0\]/);
  }
  assert.equal(assets.length, 1);
  await editor.fill("echo local-change");
  await go(3);
  await go(14);
  await p.setViewportSize({ width: 360, height: 800 });
  await fit();
  assert.equal(await editor.inputValue(), "echo local-change");
  assert.ok(
    await shell
      .locator(".linuxLab")
      .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
  );
  await shell.getByText("Restore script").click();
  assert.equal(await editor.inputValue(), osLessons[14].code);
  assert.deepEqual(errors, []);
  console.log(
    "Visual models, progress, script switching, 84 guest labs and responsive Linux layout passed.",
  );
} finally {
  await browser?.close();
  server.kill();
}
