// 97 is mostly writing, so this checks that no choice is left without its two endings, that every picture can be drawn,
// and that the balance holds in every deck: being only kind or only selfish loses, and thinking wins more often than guessing.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import vm from "node:vm";

const at = "public/play/97/", files = ["art.js", "story.js", "dark.js", "says.js", "rules.js"].map((f) => readFileSync(at + f, "utf8")).join("\n");
const { STORY, SAYS, REBORN, picture, P, karma, seeded, weight, heft, LEVELS, RULES } = vm.runInNewContext(files + "\n;({ STORY, SAYS, REBORN, picture, P, karma, seeded, weight, heft, LEVELS, RULES })", {});

test("every choice has a short and a long way, and each comes back in three pictures", () => {
  assert.equal(new Set(STORY.map((s) => s.id)).size, STORY.length); for (const l of [1, 2, 3]) assert.ok(STORY.filter((s) => s.lvl === l).length >= 10, `deck ${l}`);
  for (const s of STORY) for (const k of ["a", "b"]) {
    for (const word of ["say", "then", "of", "did", "who"]) assert.ok(s[k][word], `${s.id} ${k} ${word}`);
    assert.ok(s[k].steps > 0 && [1, 2, 3, 4, 5].includes(heft(s, k)) && s.age[0] < s.age[1], s.id); assert.equal(s[k].tale.length, 3, `${s.id} ${k}`);
    for (const [pic, line] of s[k].tale) { assert.ok(line.length <= 104, line); assert.doesNotMatch(picture(pic), /undefined|NaN/, `${s.id} ${k}: ${line}`); }
    assert.doesNotMatch(picture(s.pic) + picture(["office", ["court", 0, 0, 1, 0, { pro: [s.b.who], con: [s.a.who] }]]), /undefined|NaN/, s.id);
  }
});
test("the clerk always has something to say, and every next life can be drawn", () => {
  for (const [k, lines] of Object.entries(SAYS)) assert.ok(lines.length, k);
  for (const [, k] of readFileSync(at + "game.js", "utf8").matchAll(/SAYS\.([a-z]+)/g)) assert.ok(SAYS[k]?.length, `the page asks for ${k}`);
  assert.equal(LEVELS.length, 3);
  for (const [kind] of REBORN) assert.ok(kind === "person" || P[kind], kind);
});

function wins(choose, { players = 1, games = 3000, level = 1 } = {}) {
  let won = 0;
  for (let g = 0; g < games; g++) {
    const luck = seeded(g + 1), it = karma(STORY, Array.from({ length: players }, () => ({ kind: "person" })), seeded(g * 7 + 1), { level }); let e = it.next(), steps = 0;
    while (e.value.t !== "end") { assert.ok(++steps < 400); const v = e.value; for (const p of v.all) assert.ok(p.at >= 1 && p.at <= 100 && p.left >= 0); e = it.next(v.t === "choice" ? choose(v, luck) : v.t === "snake" && v.others.length ? v.others[0].i : 0); }
    if (e.value.winner) won++;
  }
  return won / games;
}
const careful = ({ p, card }) => { const n = weight(p), need = 97 - p.at - p.left * 7; return card.b.bad ? (need > 8 && n <= 0 ? "a" : "b") : n + card.w <= 0 || (need > 6 && n + card.w <= 4 && p.left > 3) ? "a" : "b"; };
for (const level of [1, 2, 3]) test(`only a balance gets you out, in deck ${level}`, () => {
  const kind = wins(() => "b", { level }), selfish = wins(() => "a", { level }), guess = wins((v, d) => (d() < .5 ? "a" : "b"), { level }), think = wins(careful, { level });
  assert.ok(kind < .2, `always kinder wins ${kind}`); assert.ok(selfish < .03, `always worse wins ${selfish}`); assert.ok(guess > .1 && guess < .4, `guessing wins ${guess}`); assert.ok(think > guess + .12 && think < .8, `thinking wins ${think}`);
});
test("dilemmas grow up with you, stay within the deck you picked, and don't repeat until they run out", () => {
  let seen = [];
  for (let g = 0; g < 4; g++) {
    const it = karma(STORY, [{ kind: "person" }], seeded(g + 5), { level: 3, seen }), now = []; let e = it.next();
    while (e.value.t !== "end") { const v = e.value; if (v.t === "choice") { now.push(v.card.id); assert.ok(!seen.includes(v.card.id), `${v.card.id} came back in life ${g + 1}`); if (v.p.age < 17) assert.equal(v.card.lvl, 1); if (v.p.age < 33) assert.ok(v.card.lvl < 3); } e = it.next(v.t === "choice" ? "ab"[now.length % 2] : 0); }
    seen = [...seen, ...now];
  }
  const it = karma(STORY, [{ kind: "person" }], seeded(3), { level: 1 }); let e = it.next(); while (e.value.t !== "end") { if (e.value.t === "choice") assert.equal(e.value.card.lvl, 1); e = it.next("a"); }
});
test("four players can finish a game, and the same choices give the same game on two phones", () => {
  assert.ok(wins(careful, { players: 4, games: 300 }) > 0);
  const run = () => { const it = karma(STORY, [{ kind: "person" }, { kind: "goat" }], seeded(97)), out = []; let e = it.next(), i = 0; while (e.value.t !== "end") { out.push([e.value.t, e.value.p.i, e.value.p.at]); e = it.next(e.value.t === "choice" ? "ab"[i++ % 2] : "take"); } return JSON.stringify(out); };
  assert.equal(run(), run());
});
test("both games have a picture for shared links and keep everything on this site", () => {
  for (const g of ["97", "bingo"]) { const html = readFileSync(`public/play/${g}/index.html`, "utf8"); assert.match(html, /og:image" content="[^"]+og\.png"/); assert.ok(existsSync(`public/play/${g}/og.png`)); assert.doesNotMatch(html, /<script src="http|fonts\.googleapis/); for (const [, f] of html.matchAll(/<script src="([^"?]+)/g)) assert.ok(existsSync(`public/play/${g}/${f}`), f); }
});

test("the Tinkering page lists every game, and each picture exists", () => {
  const { GAMES } = vm.runInNewContext(readFileSync("public/site/me.js", "utf8") + "\n;({ GAMES })", {});
  assert.equal(GAMES.length, 2); for (const [slug, ...rest] of GAMES) { assert.ok(rest.length === 4 && rest.every(Boolean), slug); for (const f of ["index.html", "card.webp"]) assert.ok(existsSync(`public/play/${slug}/${f}`), `${slug}/${f}`); }
});
test("the daily life never uses the darkest deck", () => {
  const f = vm.runInNewContext("(" + readFileSync(at + "game.js", "utf8").match(/dayLevel = (\(d\) => \([^;]+\));/)[1] + ")"); for (let d = 20812; d < 21200; d++) assert.ok([1, 2].includes(f(d)));
});
