// The Tinkering page is a list, and each thing on it has a page of its own. This checks that every entry is complete, so adding one is safe.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import vm from "node:vm";

const { THINGS, STATES, CHORES } = vm.runInNewContext(readFileSync("public/site/me.js", "utf8") + "\n;({ THINGS, STATES, CHORES })", {});
const shows = readFileSync("public/site/things.js", "utf8");

test("every thing has all its words, kept short", () => {
  assert.equal(new Set(THINGS.map((t) => t.slug)).size, THINGS.length);
  for (const t of THINGS) {
    assert.match(t.slug, /^[a-z0-9-]+$/); assert.ok(STATES[t.state], `${t.slug} ${t.state}`); assert.match(t.since, /^[A-Z][a-z]+ 20\d\d$/);
    for (const k of ["name", "line", "what", "why", "wrong", "show"]) assert.ok(t[k], `${t.slug} ${k}`);
    assert.ok(t.line.length <= 80, `${t.slug}: the line is too long for the list`); assert.ok([t.what, t.why, t.wrong].join(" ").split(" ").length <= 90, `${t.slug}: too many words`);
    assert.ok(t.show === "picture" ? t.card && t.go : new RegExp(`\\b${t.show}\\(\\) \\{`).test(shows), `${t.slug} has something to show`);
    if (t.card) assert.ok(existsSync(`public/${t.card[0]}`), t.card[0]); if (t.post) assert.ok(existsSync(`src/content/blog/${t.post[0]}.md`), t.post[0]);
  }
});
test("every group has something in it", () => { for (const s of Object.keys(STATES)) assert.ok(THINGS.some((t) => t.state === s), s); });
test("private projects stay unnamed", () => { assert.doesNotMatch(JSON.stringify([THINGS, CHORES]) + shows, /autopilot|travelshoppr|garmin|€/i); });
test("Warren keeps its old address, is named, links out, and shows only made-up Spotify messages", () => {
  const w = THINGS.find((t) => t.slug === "news-bot");
  assert.equal(w.name, "Warren"); assert.match(w.go[1], /^https:\/\//); assert.equal(w.go[0], "See Warren");
  assert.match(w.what, /not financial advice/);
  const news = shows.match(/news\(\) \{.*\},\n/)[0];
  assert.match(news, /Spotify/); assert.match(news, /Example/); assert.match(news, /not financial advice/);
  assert.doesNotMatch(news, /\+\d|shares|trading window|employer/i);
});
