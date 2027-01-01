import assert from "node:assert/strict";
import { readFileSync as read } from "node:fs";
import { boards, makeProject, projects } from "../src/simulators/hardware/boards.js";
import { wiring, circuit, onboard } from "../src/simulators/hardware/circuit.js";
import { onRequest } from "../functions/api/_middleware.js";

let labs = 0;
const types = new Set();
for (const b of Object.values(boards)) {
  const track = b.id === "uno" ? "arduino" : b.id;
  const course = (await import("../src/courses/" + track + "/" + track + "-course.js"))[track + "Lessons"];
  for (const l of [
    ...course,
    ...Object.keys(projects).map((id) => makeProject(b, id)),
  ]) {
    const net = circuit(b.id, l);
    const ids = new Set(net.parts.map((p) => p.id));
    assert.equal(ids.size, net.parts.length);
    for (const [left, right] of net.connections) {
      for (const end of [left, right])
        assert.ok(ids.has(end.split(":")[0]), end);
    }
    for (const p of l.parts || []) {
      types.add(p.type);
      const links = wiring(b, p);
      if (onboard(b, p)) {
        assert.equal(links.length, 0);
        continue;
      }
      assert.equal(
        links.filter((t) => t.kind === "ground").length,
        p.type === "touch" ? 0 : 1,
      );
      for (const { terminal, pin, color } of links) {
        assert.ok(
          pin === "EXT 5V" || b.headers.flat().includes(pin),
          b.name + " " + pin,
        );
        assert(Number.isInteger(color));
        assert(
          net.connections.some((edge) => edge.includes(p.id + ":" + terminal)),
        );
      }
      if (p.type === "ultrasonic" && b.volts < 5) {
        assert.equal(
          net.parts.filter(
            (r) => r.id.startsWith(p.id + "Echo") && r.attrs.value === "10000",
          ).length,
          2,
        );
      }
      if (links.some((t) => t.pin === "EXT 5V")) {
        assert(
          net.connections.some(
            ([a, z]) => a === "supply:GND" && z.endsWith(":GND.1"),
          ),
        );
      }
    }
    labs++;
  }
}
assert.equal(types.size, 18);
console.log(labs, "circuits passed, including all 18 component families");
const urls = [
  ...read("dist/sitemap.xml", "utf8").matchAll(/<loc>(.*?)<\/loc>/g),
].map((m) => m[1]);
assert.equal(new Set(urls).size, urls.length);
const titles = new Set();
for (const url of urls) {
  const path = new URL(url).pathname;
  const html = read(
    "dist" + path + (path.endsWith("/") ? "index" : "") + ".html",
    "utf8",
  );
  assert.ok(html.includes('rel="canonical" href="' + url + '"'), url);
  const title = html.match(/<title>(.*?)<\/title>/)?.[1];
  assert(title?.includes("Codnivo"), url);
  assert(!titles.has(title), title);
  titles.add(title);
  assert.match(html, /name="description"\s+content="[^"]+"/);
  const scripts = [
    ...html.matchAll(
      /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,
    ),
  ].map((m) => JSON.parse(m[1]));
  if (path.startsWith("/learn/") && path !== "/learn/")
    assert.equal(scripts[0].itemListElement.at(-1).item, url);
}
console.log(urls.length, "canonical pages verified");
for (const status of [200, 403, 429, 503]) {
  const response = await onRequest({
    request: new Request("https://codnivo.in/api/me"),
    next: async () =>
      new Response("data: ok", {
        status,
        headers: {
          "Set-Cookie": "test=ok; HttpOnly",
          "Content-Type": "text/event-stream",
        },
      }),
  });
  assert.equal(response.status, status);
  assert.equal(response.headers.get("Set-Cookie"), "test=ok; HttpOnly");
  assert.match(response.headers.get("cache-control"), /no-store/);
  assert.match(
    response.headers.get("content-security-policy"),
    /default-src 'none'/,
  );
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.equal(await response.text(), "data: ok");
}
console.log("Pages API security policy, cookies and response bodies passed");
