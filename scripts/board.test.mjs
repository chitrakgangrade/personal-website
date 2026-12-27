// The shows on the dot board: everything fits, every letter exists, nothing takes too long, and you see them all before one comes back.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const read = (f) => readFileSync(f, "utf8"), B = vm.runInNewContext(`${read("public/site/board.js")};BOARD`, {}), facts = { late: 12, books: 107 };
const pages = ["work", "make", "walk", "read", "blog"], shows = [...pages.flatMap((p) => B.SHOWS[p](facts).map((s) => [p, s])), ...B.SHOWS.blog({ late: 0 }).map((s) => ["blog, on time", s]), ...[2, 9, 13, 20].flatMap((h) => B.ANYWHERE(h).map((s) => [`anywhere at ${h}`, s])), ["last", B.LAST]];
const long = (b) => { let t = 0; while (B.picture(b, t)) t += 1 / 60; return t; };

test("every letter can be drawn, and everything that stands still fits on the board", () => {
  for (const [p, show] of shows) for (const b of show) {
    for (const c of b.text) assert.ok(B.F[c], `${p}: no letter ${c} for “${b.text}”`);
    if (b.kind !== "tow") for (let t = 0; t < 12; t += 0.05) { const q = B.picture(b, t); if (!q) break; assert.ok(q.cols.length <= B.COLS + 1, `${p}: “${b.text}” is ${q.cols.length} dots wide`); }
    if (b.kind === "tow") { assert.ok(B.CAST[b.who], b.who); assert.ok(b.text.length <= 56, b.text); if (b.chaser) assert.ok(B.CAST[b.chaser]); }
  }
});

test("a show is short, and moves", () => { for (const [p, show] of shows) { const t = show.reduce((s, b) => s + long(b), 0); assert.ok(t > 1.5 && t < 11, `${p}: “${B.words(show)}” takes ${t.toFixed(1)} s`); assert.ok(show.length > 1); } });

test("you see all of them before one comes back, and each page has its own", () => {
  for (const p of pages) { const l = B.programme(p, facts, 13), w = l.map(B.words); assert.equal(new Set(w).size, w.length); assert.ok(w.length >= 8, p); assert.equal(w.at(-1), B.words(B.LAST)); assert.ok(B.SHOWS[p](facts).some((s) => B.words(s) === w[0]), `${p} starts with one of its own`); }
  const all = pages.flatMap((p) => B.SHOWS[p](facts).map(B.words)); assert.equal(new Set(all).size, all.length);
});

test("the numbers are true", () => {
  const me = read("public/site/me.js"); assert.match(me, /35 countries so far, and Italy nine times/); assert.ok(B.SHOWS.walk(facts).some((s) => B.words(s).includes("ITALY 9"))); assert.ok(B.SHOWS.read(facts).some((s) => B.words(s).includes("107 BOOKS"))); assert.ok(B.SHOWS.blog({ late: 1 })[0][0].text.includes("1 DAY LATE"));
});

test("both pages use the same board, and it comes before what needs it", () => {
  const hours = read("src/hours/hours.html"), blog = read("src/pages/blog/index.astro"); assert.ok(hours.indexOf("site/board.js") > 0 && hours.indexOf("site/board.js") < hours.indexOf("BOARD.mount")); assert.ok(blog.indexOf("/site/board.js") > 0 && blog.indexOf("/site/board.js") < blog.indexOf("/site/blog.js")); assert.ok(read("public/site/blog.js").includes("BOARD.mount"));
});
