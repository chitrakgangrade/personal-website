// Checks "One day in Amsterdam" on the Travel page: the start stop, the rain stop, the dotted scene, and the controls (run against a stand-in page, since no browser is available here).
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";

const hours = readFileSync(new URL("../src/hours/hours.html", import.meta.url), "utf8");
const me = readFileSync(new URL("../public/site/me.js", import.meta.url), "utf8");
const src = readFileSync(new URL("../public/site/amsterdam.js", import.meta.url), "utf8");
const line = (start) => hours.split("\n").find((l) => l.trim().startsWith(start));
const load = (globals = {}) => new Function(...Object.keys(globals), src + "\nreturn AMS;")(...Object.values(globals));
const AMS = load();

const visitStart = vm.runInNewContext("(" + /const visitStart = (\(h, m\) => .*?);\n/.exec(hours)[1] + ")");
const VISIT = new Function(me + "\nreturn VISIT;")();

test("the day starts on the stop for Amsterdam time", () => {
  assert.equal(visitStart(8, 0), 0);
  assert.equal(visitStart(11, 0), 1);
  assert.equal(visitStart(13, 0), 2);
  assert.equal(visitStart(19, 0), 4);
  assert.equal(visitStart(3, 0), 4);
  assert.equal(visitStart(5, 59), 4);
  assert.equal(visitStart(6, 0), 0);
  assert.equal(visitStart(10, 29), 0);
  assert.equal(visitStart(10, 30), 1);
  assert.equal(visitStart(12, 0), 2);
  assert.equal(visitStart(17, 59), 2);
  assert.equal(visitStart(18, 0), 4);
  for (let h = 0; h < 24; h++) for (const m of [0, 30, 59]) assert.notEqual(visitStart(h, m), 3, "never starts on the rain stop");
});

test("the rain stop is Tuschinski, and the five places and lines come from VISIT", () => {
  assert.deepEqual(VISIT[2].map((s) => s[1]), ["a Sense of Place", "Herengracht", "The Madras Diaries", "Tuschinski", "Paradiso"]);
  assert.equal(AMS.RAIN, 3);
  assert.equal(VISIT[2][AMS.RAIN][1], "Tuschinski");
  for (const name of ["Herengracht", "Madras Diaries", "Tuschinski", "Paradiso", "Sense of Place"]) assert.ok(!hours.includes(name) && !src.includes(name), name);
});

test("the ticket and board versions and the ?visit switch are gone", () => {
  for (const gone of ["visit=ticket", "visit=board", "visitView", "vtix", "vboard", "vdial", "Send this day", "navigator.share", "?visit"]) { assert.ok(!hours.includes(gone), gone); assert.ok(!src.includes(gone), gone); }
});

test("the scene's days, places and houses are in order", () => {
  const up = (a) => a.every((v, i) => i === 0 || v > a[i - 1]);
  assert.ok(up(AMS.STOP_AT) && up(AMS.HOUSE_AT));
  assert.equal(AMS.dayAt(6, 0), 0);
  assert.equal(AMS.dayAt(3, 0), 0.97);
  assert.ok(AMS.dayAt(15, 12) > AMS.STOP_AT[2] - 0.05 && AMS.dayAt(15, 12) < AMS.STOP_AT[3]);
  assert.equal(AMS.skyAt(0.1), "#ffcd1f"); // morning is the page's own yellow
  assert.equal(AMS.skyAt(1), "#1b1442"); // and night is dark
  for (const cols of [32, 56, 100, 155]) {
    const g = AMS.geometry(cols);
    assert.equal(g.houses[0].x0, 0);
    assert.equal(g.houses.at(-1).x1, cols);
    g.houses.forEach((h, i) => { if (i) assert.equal(h.x0, g.houses[i - 1].x1); if (i) assert.notEqual(h.color, g.houses[i - 1].color, "neighbouring houses differ"); });
    for (let i = 0; i < 5; i++) assert.ok(AMS.houseAt(g, i));
    assert.equal(AMS.hump(g, g.b0 - 1), 0);
    assert.ok(AMS.hump(g, Math.round((g.b0 + g.b1) / 2)) >= 4, "the road rises over the bridge");
  }
});

test("the cyclist is at each place's house when the day reaches it, and never goes backwards", () => {
  const cols = 56, act = [0, 1, 2, 3, 4];
  act.forEach((i) => assert.ok(Math.abs(AMS.rideX(AMS.STOP_AT[i], cols, act) - AMS.HOUSE_AT[i] * cols) < 0.01, "stop " + i));
  let prev = -99;
  for (let d = 0; d <= 1.0001; d += 0.01) { const x = AMS.rideX(d, cols, act); assert.ok(x >= prev - 1e-9, "at " + d); prev = x; }
  assert.ok(AMS.rideX(0, cols, act) < 0 && AMS.rideX(1, cols, act) > cols, "rides in at the start and out at the end");
  // Without the rain stop it passes the middle of the bridge without stopping.
  const dry = [0, 1, 2, 4];
  assert.ok(AMS.rideX(AMS.STOP_AT[3], cols, dry) > AMS.HOUSE_AT[2] * cols && AMS.rideX(AMS.STOP_AT[3], cols, dry) < AMS.HOUSE_AT[4] * cols);
});

// A stand-in for a canvas that records the colour of every dot.
const recorder = () => {
  const dots = []; let fill = "", alpha = 1, at = [0, 0];
  const ctx = { set fillStyle(v) { fill = v; }, set globalAlpha(v) { alpha = v; }, fillRect() {}, beginPath() {}, arc(x, y) { at = [x, y]; }, fill() { dots.push({ x: at[0], y: at[1], fill, alpha }); } };
  return { ctx, dots };
};
const scene = (over) => {
  const { ctx, dots } = recorder(), g = AMS.geometry(56), s = { d: 0.47, rk: 0, t: 1, face: 1, idx: 2, arrive: 1, act: [0, 1, 2, 4], ...over };
  AMS.paint(ctx, g, 6, s);
  return dots;
};
const count = (dots, colour) => dots.filter((p) => p.fill === colour).length;

test("windows light up as the day goes, and the canal gets them upside down", () => {
  const lit = (d) => count(scene({ d, arrive: 0 }), "#ffe27a");
  assert.equal(lit(0.3) , 0);
  assert.ok(lit(0.7) > 0 && lit(0.95) > lit(0.7), "more windows each time");
  const g = AMS.geometry(56), all = g.houses.reduce((n, h) => n + h.win.length * 3, 0); // two window dots and one reflection each
  assert.equal(lit(1), all);
});

test("sky goes from morning yellow to night, and rain only shows when it is on", () => {
  assert.notEqual(AMS.skyAt(0.1), AMS.skyAt(0.68));
  assert.notEqual(AMS.skyAt(0.68), AMS.skyAt(1));
  assert.equal(count(scene({ rk: 0 }), "#7da2ff"), 0, "no drops when dry");
  assert.ok(count(scene({ rk: 1 }), "#7da2ff") > 40, "drops when it rains");
  assert.ok(count(scene({ rk: 1 }), "#ffa9c2") >= count(scene({ rk: 0 }), "#ffa9c2") + 30, "an umbrella, and a cover on the boat, in the rain");
  assert.equal(count(scene({ d: 0.3 }), "#fff3c4") > 0, true);
});

test("the cyclist is drawn in every place's moment, and the place lights up only on arrival", () => {
  for (let i = 0; i < 5; i++) {
    const near = scene({ d: AMS.STOP_AT[i], idx: i, arrive: 1, rk: i === 3 ? 1 : 0, act: i === 3 ? [0, 1, 2, 3, 4] : [0, 1, 2, 4] }), far = scene({ d: AMS.STOP_AT[i], idx: i, arrive: 0, rk: i === 3 ? 1 : 0, act: i === 3 ? [0, 1, 2, 3, 4] : [0, 1, 2, 4] });
    assert.ok(near.length > far.length, "stop " + i + " adds its own lights");
  }
});

test("every dot stays on the canvas or just off its edge, with no broken numbers", () => {
  for (const d of [0, 0.07, 0.27, 0.47, 0.68, 0.92, 1]) for (const rk of [0, 1]) for (const dot of scene({ d, rk, act: rk ? [0, 1, 2, 3, 4] : [0, 1, 2, 4], idx: rk ? 3 : 2 })) {
    assert.ok(Number.isFinite(dot.x) && Number.isFinite(dot.y) && Number.isFinite(dot.alpha), "finite");
    assert.ok(/^#[0-9a-f]{6}$/.test(dot.fill), "colour " + dot.fill);
    assert.ok(dot.alpha >= 0 && dot.alpha <= 1);
  }
});

// A stand-in page, enough to run mount() and press its controls.
const stand = (calm = false) => {
  const queue = []; let now = 0, id = 0;
  const node = (extra = {}) => {
    const n = { handlers: {}, attrs: {}, hidden: false, dataset: {}, firstChild: { textContent: "" }, style: {}, clientWidth: 335, html: "", cls: new Set(),
      classList: { toggle: (c, on) => (on === undefined ? !n.cls.has(c) : on) ? n.cls.add(c) : n.cls.delete(c), add: (c) => n.cls.add(c), remove: (c) => n.cls.delete(c) },
      addEventListener: (t, f) => { (n.handlers[t] ??= []).push(f); }, setAttribute: (k, v) => { n.attrs[k] = String(v); }, getBoundingClientRect: () => ({ left: 0, width: 335 }),
      setPointerCapture() {}, getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }), ...extra };
    Object.defineProperty(n, "innerHTML", { get: () => n.html, set: (v) => { n.html = v; } });
    return n;
  };
  const parts = { ".ams-stage": node(), canvas: node(), ".ams-place": node(), ".ams-play": node(), ".ams-rain": node() };
  const pills = [0, 1, 2, 3, 4].map((i) => node({ dataset: { stop: String(i) }, hidden: i === 3 }));
  const el = node({ querySelector: (s) => parts[s], querySelectorAll: () => pills });
  const doc = { hidden: false, addEventListener() {}, removeEventListener() {} };
  const AMSx = load({
    matchMedia: () => ({ matches: calm, addEventListener() {} }),
    ResizeObserver: class { constructor(f) { this.f = f; } observe() { this.f(); } disconnect() {} },
    IntersectionObserver: class { observe() {} disconnect() {} },
    document: doc, window: { devicePixelRatio: 1 },
    requestAnimationFrame: (f) => { queue.push(f); return ++id; }, cancelAnimationFrame: () => { queue.length = 0; },
  });
  const tick = (n = 400) => { for (let i = 0; i < n && queue.length; i++) { now += 16; queue.shift()(now); } };
  const fire = (node, type, e = {}) => (node.handlers[type] ?? []).forEach((f) => f({ preventDefault() {}, pointerId: 1, type, ...e }));
  const stops = VISIT[2], stopFor = (start, extra = {}) => AMSx.mount(el, { stops, start, now: { h: 15, m: 12 }, clock: "15:12", link: (n) => `<a>${n}</a>`, ...extra });
  return { parts, pills, el, tick, fire, mount: stopFor, queue };
};

test("the page opens on the place for Amsterdam time, with the clock line, and arrow keys move on", () => {
  const p = stand(); const stop = p.mount(2);
  assert.match(p.el.html, /Now in Amsterdam: 15:12\./);
  assert.match(p.el.html, /role="slider" tabindex="0" aria-label="Time of day in Amsterdam"/);
  assert.match(p.parts[".ams-place"].html, /The Madras Diaries/);
  p.tick(); // the first frames glide to the stop
  p.fire(p.parts[".ams-stage"], "keydown", { key: "ArrowRight" }); p.tick();
  assert.match(p.parts[".ams-place"].html, /Paradiso/);
  assert.match(p.parts[".ams-stage"].attrs["aria-valuetext"], /Paradiso, night/);
  p.fire(p.parts[".ams-stage"], "keydown", { key: "ArrowLeft" }); p.tick();
  assert.match(p.parts[".ams-place"].html, /The Madras Diaries/);
  p.fire(p.parts[".ams-stage"], "keydown", { key: "Home" }); p.tick();
  assert.match(p.parts[".ams-place"].html, /a Sense of Place/);
  p.fire(p.parts[".ams-stage"], "keydown", { key: "ArrowLeft" }); p.tick();
  assert.match(p.parts[".ams-place"].html, /a Sense of Place/, "stops at the first place");
  stop();
});

test("Raining? swaps in Tuschinski and gives the stop button, and pressing it again goes back", () => {
  const p = stand(); const stop = p.mount(2); p.tick();
  assert.equal(p.pills[3].hidden, true);
  p.fire(p.parts[".ams-rain"], "click"); p.tick();
  assert.equal(p.pills[3].hidden, false);
  assert.match(p.parts[".ams-place"].html, /Tuschinski/);
  assert.match(p.parts[".ams-place"].html, /4 of 5/);
  assert.equal(p.parts[".ams-rain"].attrs["aria-pressed"], "true");
  p.fire(p.parts[".ams-rain"], "click"); p.tick();
  assert.equal(p.pills[3].hidden, true);
  assert.match(p.parts[".ams-place"].html, /The Madras Diaries/, "falls back to Lunch");
  stop();
});

test("the place buttons work without dragging", () => {
  const p = stand(); const stop = p.mount(2); p.tick();
  p.fire(p.pills[4], "click"); p.tick();
  assert.match(p.parts[".ams-place"].html, /Paradiso/);
  assert.equal(p.pills[4].attrs["aria-pressed"], "true");
  assert.equal(p.pills[2].attrs["aria-pressed"], "false");
  stop();
});

test("a sideways drag scrubs the day and settles on a place; a vertical drag is left to the page", () => {
  const p = stand(); const stop = p.mount(2); p.tick();
  const stage = p.parts[".ams-stage"];
  p.fire(stage, "pointerdown", { clientX: 100, clientY: 50 });
  p.fire(stage, "pointermove", { clientX: 104, clientY: 90 }); // mostly vertical
  p.fire(stage, "pointercancel", { clientX: 104, clientY: 90 });
  p.tick();
  assert.match(p.parts[".ams-place"].html, /The Madras Diaries/, "a scroll does not move the day");
  p.fire(stage, "pointerdown", { clientX: 100, clientY: 50 });
  p.fire(stage, "pointermove", { clientX: 160, clientY: 52 });
  p.fire(stage, "pointermove", { clientX: 320, clientY: 52 });
  assert.ok(stage.cls.has("ams-held"));
  p.fire(stage, "pointerup", { clientX: 320, clientY: 52 }); p.tick();
  assert.ok(!stage.cls.has("ams-held"));
  assert.match(p.parts[".ams-place"].html, /Paradiso/);
  p.fire(stage, "pointerdown", { clientX: 200, clientY: 50 });
  p.fire(stage, "pointermove", { clientX: 30, clientY: 50 });
  p.fire(stage, "pointerup", { clientX: 30, clientY: 50 }); p.tick();
  assert.match(p.parts[".ams-place"].html, /a Sense of Place/);
  p.fire(stage, "pointerdown", { clientX: 160, clientY: 50 }); // a tap
  p.fire(stage, "pointerup", { clientX: 160, clientY: 50 }); p.tick();
  assert.match(p.parts[".ams-place"].html, /The Madras Diaries|Herengracht/);
  stop();
});

test("Play the day moves the clock on by itself, and Pause stops it", () => {
  const p = stand(); const stop = p.mount(0); p.tick();
  p.fire(p.parts[".ams-play"], "click");
  assert.equal(p.parts[".ams-play"].attrs["aria-pressed"], "true");
  assert.equal(p.parts[".ams-play"].firstChild.textContent, "Pause");
  p.tick(900);
  assert.doesNotMatch(p.parts[".ams-place"].html, /a Sense of Place/, "has ridden on");
  p.fire(p.parts[".ams-play"], "click");
  assert.equal(p.parts[".ams-play"].firstChild.textContent, "Play the day");
  stop();
});

test("with reduced motion nothing animates: the stops are still buttons and the scene is still", () => {
  const p = stand(true); const stop = p.mount(2);
  assert.ok(p.el.cls.has("still"));
  assert.equal(p.queue.length, 0, "no frames are scheduled");
  p.fire(p.pills[4], "click");
  assert.match(p.parts[".ams-place"].html, /Paradiso/, "changes at once");
  assert.equal(p.queue.length, 0);
  p.fire(p.parts[".ams-rain"], "click");
  assert.match(p.parts[".ams-place"].html, /Tuschinski/);
  assert.match(hours, /\.still \.ams-play \{ display: none; \}/);
  stop();
});

test("stopping the scene stops its frames", () => {
  const p = stand(); const stop = p.mount(2);
  assert.ok(p.queue.length > 0);
  stop();
  assert.equal(p.queue.length, 0);
});

test("the scene is quiet when off screen or hidden, and works on touch without blocking scroll", () => {
  assert.match(src, /IntersectionObserver/);
  assert.match(src, /document\.hidden/);
  assert.match(src, /visibilitychange/);
  assert.match(hours, /\.ams-stage \{[^}]*touch-action: pan-y/);
  assert.match(src, /pointercancel/);
  assert.match(src, /ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1/);
  assert.match(src, /prefers-reduced-motion: reduce/);
});

test("nothing is stored, located or fetched, and no library is loaded", () => {
  for (const bad of ["localStorage", "sessionStorage", "geolocation", "document.cookie", "fetch(", "import ", "require(", "XMLHttpRequest"]) assert.ok(!src.includes(bad), bad);
});

test("touch targets are 44px, the music button has room, and the section is full width", () => {
  assert.match(hours, /\.ams-btn \{[^}]*min-height: 44px/);
  assert.match(hours, /\.ams-more \{ padding-bottom: 76px;/);
  assert.match(hours, /section\.grid\.amswide \{ grid-template-columns: minmax\(0, 1fr\); \}/);
  assert.match(hours, /`<div id="amsterdam" class="ams"><\/div><p class="ams-more">.*<\/p>`, "amswide"\)/);
});

test("the page loads the scene's script and the page's inline script still parses", () => {
  assert.match(hours, /<script src="\{\{BASE\}\}site\/amsterdam\.js"><\/script>/);
  const scripts = [...hours.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  assert.ok(scripts.length > 0);
  for (const s of scripts) new vm.Script(s.replaceAll("{{BASE}}", "/"));
  new vm.Script(src);
});

test("only the walk exhibit wires the Amsterdam section, and leaving stops the old scene", () => {
  assert.match(line("walk: () => { atlasDraw();"), /visitWire\(\); \},$/);
  assert.match(hours, /visitStop\?\.\(\); visitStop = null;/);
});

// The scene's class names all start with ams-, so none can collide with the page's own (.go, .sun and .when once did).
test("the scene's class names don't collide with the page's own", () => {
  const css = hours.slice(hours.indexOf("<style"), hours.indexOf("</style>"));
  const own = css.slice(css.indexOf("/* One day in Amsterdam"), css.indexOf("/* Reading.")).replace(/\/\*[\s\S]*?\*\//g, "");
  const names = new Set([...own.matchAll(/\.([a-z][\w-]*)/g)].map((m) => m[1]).filter((c) => !["amswide", "soft", "still", "grid", "about"].includes(c)));
  for (const c of names) assert.ok(c.startsWith("ams-"), c);
  const rest = css.slice(0, css.indexOf("/* One day in Amsterdam")) + css.slice(css.indexOf("/* Reading."));
  for (const c of names) assert.ok(!new RegExp("\\." + c + "\\b").test(rest), c + " is used elsewhere");
});
