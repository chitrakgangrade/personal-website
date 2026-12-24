// The quiet minute easter egg: on every page, found by typing "om" or the footer dot, a minute long, can be left, still when motion is reduced, nothing from outside.
import { test } from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
const script = read("../public/site/quiet.js");
const QUIET = new Function(script.slice(0, script.indexOf("(() => {")) + "return QUIET;")();
const shell = read("../src/hours/hours.html");

test("it lasts a minute and says only what is known", () => {
  assert.equal(QUIET.seconds, 60);
  const steps = QUIET.steps.map(([, t]) => t).join(" ");
  assert.ok(/Transcendental Meditation/.test(steps) && /course/.test(steps) && /monastery in Lumbini/.test(steps));
  assert.ok(steps.includes("Truly incredible. I would recommend it highly, but also not for everyone."), "his own words on the monastery");
  assert.ok(QUIET.books.some(([t]) => t === "Why Buddhism Is True"));
  assert.ok(QUIET.steps.every(([when]) => ["Now", "2025"].includes(when)), "only dates he has given");
  const text = JSON.stringify(QUIET).toLowerCase();
  for (const w of ["since 20", "every day", "daily", "streak", "health", "stress", "mantra", "technique", "benefit", "calm", "peace"]) assert.ok(!text.includes(w), w);
});

test("the words can be reached during the minute and stay until closed", () => {
  assert.ok(!/q-skip|Skip to the words/.test(script), "the skip button is gone");
  assert.ok(/class="q-peek"/.test(script) && QUIET.more === "Read more", "a peek with a read-more link");
  assert.ok(script.includes("esc(QUIET.why)") && /\.q-peek-text \{[^}]*mask-image/.test(script), "the peek shows the first words and fades out");
  assert.ok(/\.q-peek-text \{[^}]*height: /.test(script), "fixed height, so nothing jumps");
  assert.ok(/q-peek"\)\.addEventListener\("click", \(e\) => \{ e\.stopPropagation\(\); finish\(\)/.test(script), "tapping the peek opens the text and does not close the cover");
  assert.ok(/button type="button" class="q-peek"/.test(script), "a real button, so the keyboard works");
  assert.ok(/classList\.contains\("done"\)\) close\(\)/.test(script), "a stray tap does not close the words");
  assert.ok(/class="q-link q-back"/.test(script));
});

test("the end screen is one left-aligned column", () => {
  assert.ok(/\.q-cover\.done \{[^}]*text-align: left/.test(script));
  assert.ok(/\.q-cover\.done \.q-in \{[^}]*justify-items: start/.test(script));
  assert.ok(/\.q-cover\.done \.q-dot \{[^}]*width: 14px/.test(script), "no big empty gap above the words");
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
  const el = () => ({ className: "", style: {}, classList: { add() {}, remove() {} }, append(x) { appended.push(x); }, addEventListener() {}, setAttribute() {}, querySelector() { return { textContent: "", addEventListener() {}, remove() {} }; }, insertAdjacentHTML() {}, focus() {}, remove() {}, set innerHTML(v) {}, get offsetWidth() { return 0; } });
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
  // Styled as a footer link: same size, colour and underline as the links beside it, no dimming.
  const rule = script.match(/\.q-link \{[^}]*\}/)[0];
  assert.ok(/color: inherit/.test(rule) && /font: inherit/.test(rule) && /text-decoration: underline/.test(rule) && /padding: 0/.test(rule));
  assert.ok(!/opacity|vertical-align|margin: 0 0 0/.test(rule));
});

test("it asks the network for nothing", () => {
  assert.ok(!/https?:|url\(|@import|fetch\(|XMLHttpRequest|new Audio|<audio/.test(script));
});
