// The Amsterdam bell: one shared sound, still an Audio file, and it can be rung again and again.
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";

const read = (f) => readFileSync(f, "utf8");
const load = (extra = {}) => vm.runInNewContext(`${read("public/site/ams-bell.js")}\n;AMS_BELL`, { Blob: class { constructor(p) { this.p = p; } }, URL: { createObjectURL: () => "blob:x" }, ...extra });

test("the sound is made once, in one file, and nothing else draws a bell", () => {
  assert.doesNotMatch(read("public/site/ams-guide.js"), /1480|new Audio|bellSound/);
  assert.doesNotMatch(read("src/ride/ride.js"), /1480|new Audio|const bell =/);
  assert.match(read("src/pages/amsterdam.astro"), /ams-bell\.js[\s\S]*ams-game\.js/);
  assert.match(read("src/pages/amsterdam/ride.astro"), /ams-bell\.js/);
});

test("it is a short bell with uneven overtones and two or three uneven strikes", () => {
  const B = load();
  assert.ok(B.LENGTH >= 0.6 && B.LENGTH <= 0.8);
  assert.ok(B.BASE >= 2600 && B.BASE <= 3200);
  const ratios = B.PARTS.map((p) => p[0]);
  for (const r of ratios.slice(1)) assert.ok(Math.abs(r - Math.round(r)) > 0.05, `${r} is too close to a whole multiple`);
  assert.ok(B.STRIKES.length >= 2 && B.STRIKES.length <= 3);
  const gaps = B.STRIKES.slice(1).map((s, i) => s[0] - B.STRIKES[i][0]);
  assert.ok(gaps.every((g) => g >= 0.06 && g <= 0.11));
  assert.notEqual(gaps[0], gaps[1]);
});

test("the samples are clean: right length, no clipping, no jump at the start or the end", () => {
  const B = load(), s = B.samples();
  assert.equal(s.length, Math.round(B.RATE * B.LENGTH));
  assert.ok(s.every((v) => Number.isFinite(v) && Math.abs(v) <= 0.81));
  assert.ok(Math.abs(s[0]) < 0.01 && Math.abs(s[s.length - 1]) < 0.01);
  assert.ok(Math.max(...s.map(Math.abs)) > 0.5);
  assert.deepEqual([...B.samples()], [...s]); // same sound every time
});

test("the file is a valid mono 16-bit WAV", () => {
  const B = load(), v = new DataView(B.wav());
  assert.equal(String.fromCharCode(v.getUint8(0), v.getUint8(1), v.getUint8(2), v.getUint8(3)), "RIFF");
  assert.equal(v.getUint16(20, true), 1); assert.equal(v.getUint16(22, true), 1); assert.equal(v.getUint16(34, true), 16);
  assert.equal(v.getUint32(24, true), B.RATE);
  assert.equal(v.byteLength, 44 + v.getUint32(40, true));
});

test("ringing plays an Audio element from the start, on a silent phone too, and quick repeats never throw", () => {
  const log = []; let plays = 0;
  class Audio { constructor() { log.push("new"); } pause() { log.push("pause"); } set currentTime(x) { log.push(`t${x}`); } play() { plays++; return Promise.reject(new Error("blocked")); } }
  const nav = { audioSession: {} };
  const B = load({ Audio, navigator: nav });
  for (let i = 0; i < 5; i++) B.ring();
  assert.equal(nav.audioSession.type, "playback");
  assert.equal(log.filter((x) => x === "new").length, 1);
  assert.equal(plays, 5);
  assert.deepEqual(log.slice(0, 4), ["new", "pause", "t0", "pause"]);
});

test("the 3D ride can find the bell: it is published on globalThis, as a plain script's const is not", () => {
  const ctx = vm.createContext({ Blob: class {}, URL: { createObjectURL: () => "blob:x" } });
  vm.runInContext(read("public/site/ams-bell.js"), ctx);
  assert.equal(typeof vm.runInContext("globalThis.AMS_BELL.ring", ctx), "function");
  assert.match(read("src/ride/ride.js"), /globalThis\.AMS_BELL\?\.ring\(\)/);
});

test("a phone that cannot play sound is not an error", () => {
  const B = load({ Audio: class { constructor() { throw new Error("no audio"); } }, navigator: {} });
  assert.doesNotThrow(() => B.ring());
});
