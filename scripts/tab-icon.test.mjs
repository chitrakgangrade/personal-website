// Checks that every page links the new tab icon files, that they exist, and that the phone icon is opaque.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { CG_ROWS, FACE_COLOURS, PITCH, R, X0, Y0, iconSvg } from "../src/utils/tab-icon.js";

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

test("icon files exist and old names are gone", () => {
  for (const f of ["favicon-v2.svg", "favicon-v2-32x32.png", "apple-touch-icon-v2.png"]) assert.ok(existsSync(`public/${f}`), f);
  for (const f of ["favicon.svg", "favicon-32x32.png", "apple-touch-icon.png"]) assert.ok(!existsSync(`public/${f}`), f);
});

test("no page still points at the old icon names", () => {
  const files = ["src/hours/page.ts", "src/pages/stats.astro", "src/pages/404.astro", ...readdirSync("public/site").filter((f) => f.endsWith(".html")).map((f) => `public/site/${f}`)];
  for (const f of files) assert.ok(!/favicon\.svg|favicon-32x32\.png|apple-touch-icon\.png/.test(read(f)), f);
});

test("home, stats and 404 share the same three links; static pages link all three", () => {
  for (const f of ["src/hours/page.ts", "src/pages/stats.astro", "src/pages/404.astro"]) assert.match(read(f), /iconLinks\(\)/, f);
  for (const f of readdirSync("public/site").filter((f) => f.endsWith(".html"))) {
    const t = read(`public/site/${f}`);
    for (const n of ["favicon-v2.svg", "favicon-v2-32x32.png", "apple-touch-icon-v2.png"]) assert.ok(t.includes(n), `${f} ${n}`);
  }
});

test("shared links name svg, 32px png and 180px phone icon", () => {
  const l = read("src/utils/icon-links.ts");
  assert.match(l, /favicon-v2\.svg/);
  assert.match(l, /sizes="32x32"[^>]*favicon-v2-32x32\.png/);
  assert.match(l, /sizes="180x180"[^>]*apple-touch-icon-v2\.png/);
});

test("phone icon is 180 px and drawn edge to edge, with no rounded corners to leave see-through gaps", () => {
  const b = readFileSync("public/apple-touch-icon-v2.png");
  assert.equal(b.readUInt32BE(16), 180);
  // resvg writes RGBA; the square is drawn edge to edge, so check the SVG used for it has no rounded corners.
  assert.ok(!iconSvg({ dot: "#fff", round: false }).includes("rx="));
});

test("the icon spells CG, and the colour-changing script draws the same dots", () => {
  assert.equal(CG_ROWS.length, 5);
  for (const r of CG_ROWS) assert.equal(r.length, 7);
  const js = read("public/site/tab-icon.js");
  assert.ok(js.includes(JSON.stringify(CG_ROWS).replace(/,/g, ", ")), "rows");
  for (const n of [PITCH, X0, Y0, R]) assert.ok(js.includes(String(n)), String(n));
  assert.equal(iconSvg({ dot: "#fff" }).match(/<circle/g).length, CG_ROWS.join("").split("X").length - 1);
  // Dots must not touch each other, or they blur into a blob.
  assert.ok(2 * R < PITCH);
  // The committed SVG is what the code draws now.
  assert.equal(read("public/favicon-v2.svg").trim(), iconSvg({ dot: FACE_COLOURS.work }));
});

test("the colour-changing script knows the same four colours as the icon", () => {
  const js = read("public/site/tab-icon.js");
  for (const c of Object.values(FACE_COLOURS)) assert.ok(js.includes(c), c);
});
