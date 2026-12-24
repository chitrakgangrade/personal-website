// The quiet minute easter egg: on every page, found by typing "om" or the footer dot, a minute long, can be left, still when motion is reduced, nothing from outside.
import { test } from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
const script = read("../public/site/quiet.js");
const QUIET = new Function(script.slice(0, script.indexOf("(() => {")) + "return QUIET;")();
const shell = read("../src/hours/hours.html");

test("it lasts a minute and says only what is known", () => {
  assert.equal(QUIET.seconds, 60);
  assert.ok(/Transcendental Meditation/.test(QUIET.intro));
  assert.ok(QUIET.books.some(([t]) => t === "Why Buddhism Is True"));
  const text = JSON.stringify(QUIET).toLowerCase();
  for (const w of ["since 20", "every day", "daily", "streak", "health", "stress", "lumbini", "monastery", "mantra", "technique"]) assert.ok(!text.includes(w), w);
});

test("how it helps and what I think stay out until they are written", () => {
  assert.equal(QUIET.helps, "");
  assert.equal(QUIET.thoughts, "");
  assert.ok(/filter\(Boolean\)/.test(script), "empty fields are skipped, so no placeholder text can reach the page");
});

test("it is on every kind of page and no longer a button on Reading", () => {
  assert.ok(shell.includes('site/quiet.js'));
  assert.ok(read("../src/pages/stats.astro").includes("site/quiet.js"));
  assert.ok(read("../src/pages/404.astro").includes("site/quiet.js"));
  assert.ok(!shell.includes("data-hush") && !shell.includes("quiet-dot"));
});

test("nothing starts by itself: it opens only on typing om or pressing the dot", () => {
  assert.ok(/typed === "om"/.test(script) && /addEventListener\("click", \(\) => open\(b\)\)/.test(script));
  assert.ok(/INPUT\|TEXTAREA\|SELECT/.test(script), "typing in a field never opens it");
  assert.ok(!/\bopen\(\);?\s*$/m.test(script.split("\n").slice(-3).join("\n")), "no call on load");
  assert.ok(/\.q-cover\.on \.q-dot \{[^}]*animation/.test(script));
  assert.ok(!/(?<!\.on |\.done )\.q-dot \{[^}]*animation/.test(script), "the dot is still until the cover is on");
});

test("Escape, a press and a page change end it, and reduced motion stops the dot", () => {
  assert.ok(/e\.key === "Escape"/.test(script) && /addEventListener\("click", close\)/.test(script) && /addEventListener\("hashchange", close\)/.test(script));
  assert.ok(/prefers-reduced-motion: reduce\) \{[^`]*animation: none/.test(script));
});

test("the count is not read out every second", () => {
  assert.ok(/q-say" aria-hidden="true"/.test(script) && /role="status"/.test(script));
});

// Runs the real script against a tiny fake page and counts how many times the minute opens.
const run = (footers) => {
  const listeners = {}, appended = [];
  let pending = null;
  const el = () => ({ className: "", style: {}, classList: { add() {}, remove() {} }, append(x) { appended.push(x); }, addEventListener() {}, setAttribute() {}, querySelector() { return { textContent: "" }; }, insertAdjacentHTML() {}, focus() {}, remove() {}, set innerHTML(v) {}, get offsetWidth() { return 0; } });
  let opened = 0;
  const body = { ...el(), append() { opened++; }, style: {}, tagName: "BODY" };
  const feet = footers.map(() => ({ querySelector: () => null, append(x) { appended.push(x); } }));
  const g = { window: {}, document: { createElement: el, getElementById: () => ({}), head: el(), body, activeElement: null, querySelectorAll: () => feet, querySelector: () => null }, getComputedStyle: () => ({ backgroundColor: "#fff", color: "#000" }), addEventListener: (t, f) => { listeners[t] = f; }, setInterval: () => 1, clearInterval() {}, setTimeout: (f) => { pending = f; return 1; }, clearTimeout: () => { pending = null; } };
  new Function(...Object.keys(g), script)(...Object.values(g));
  // After the last key, a pause: run whatever timer is still waiting.
  const type = (s) => { for (const k of s) listeners.keydown({ key: k, target: { tagName: "DIV" } }); pending?.(); };
  return { type, opened: () => opened, marks: () => appended.length };
};

test("typing the word om opens it, but words that only contain om do not", () => {
  const a = run([1]); a.type("om"); assert.equal(a.opened(), 1);
  for (const w of ["from", "some", "come", "omg ", "tomorrow"]) { const b = run([1]); b.type(w); assert.equal(b.opened(), 0, w); }
  const c = run([1]); c.type("hi om"); assert.equal(c.opened(), 1);
});

test("a visible labelled mark goes in every footer, so a curious visitor can find it", () => {
  assert.equal(QUIET.mark, "Take a minute");
  assert.equal(run([1, 2, 3]).marks(), 3);
  assert.ok(/\.q-dot-btn \{[^}]*opacity: \.7/.test(script));
});

test("it asks the network for nothing", () => {
  assert.ok(!/https?:|url\(|@import|fetch\(|XMLHttpRequest|new Audio|<audio/.test(script));
});
