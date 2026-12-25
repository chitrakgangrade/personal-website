// 97 is mostly writing, so this checks that no choice is left without its two endings, that every picture can be drawn,
// and that the balance holds: being only kind or only selfish loses, and thinking wins more often than guessing.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import vm from "node:vm";

const at = "public/play/97/", files = ["art.js", "story.js", "rules.js"].map((f) => readFileSync(at + f, "utf8")).join("\n");
const { STORY, SAYS, REBORN, picture, P, karma, seeded, weight, RULES } = vm.runInNewContext(files + "\n;({ STORY, SAYS, REBORN, picture, P, karma, seeded, weight, RULES })", {});

test("every choice has a short and a long way, and each comes back in three pictures", () => {
  assert.equal(new Set(STORY.map((s) => s.id)).size, STORY.length); assert.ok(STORY.filter((s) => s.w === 1).length >= 4);
  for (const s of STORY) for (const k of ["a", "b"]) {
    for (const word of ["say", "then", "of", "did", "who"]) assert.ok(s[k][word], `${s.id} ${k} ${word}`);
    assert.ok(s[k].steps > 0 && [1, 2, 3].includes(s.w), s.id); assert.equal(s[k].tale.length, 3, `${s.id} ${k}`);
    for (const [pic, line] of s[k].tale) { assert.ok(line.length <= 100, line); assert.doesNotMatch(picture(pic), /undefined|NaN/, `${s.id} ${k}: ${line}`); }
    assert.doesNotMatch(picture(s.pic) + picture(["office", ["court", 0, 0, 1, 0, { pro: [s.b.who], con: [s.a.who] }]]), /undefined|NaN/, s.id);
  }
});
test("the clerk always has something to say, and every next life can be drawn", () => {
  for (const [k, lines] of Object.entries(SAYS)) assert.ok(lines.length, k);
  for (const [kind] of REBORN) assert.ok(kind === "person" || P[kind], kind);
});

function wins(choose, players = 1, games = 3000) {
  let won = 0;
  for (let g = 0; g < games; g++) {
    const dice = seeded(g + 1), it = karma(STORY, Array.from({ length: players }, () => ({ kind: "person" })), seeded(g * 7 + 1)); let e = it.next(), steps = 0;
    while (e.value.t !== "end") { assert.ok(++steps < 400); const v = e.value; for (const p of v.all) assert.ok(p.at >= 1 && p.at <= 100 && p.left >= 0); e = it.next(v.t === "choice" ? choose(v, dice) : v.t === "snake" && v.others.length ? v.others[0].i : 0); }
    if (e.value.winner) won++;
  }
  return won / games;
}
const careful = ({ p, card }) => { const n = weight(p) + card.w; return n <= 0 || (97 - p.at - p.left * 7 > 8 && n <= 3 && p.left > 2) ? "a" : "b"; };
test("only a balance gets you out", () => {
  const kind = wins(() => "b"), selfish = wins(() => "a"), guess = wins((v, d) => (d() < .5 ? "a" : "b")), think = wins(careful);
  assert.ok(kind < .06, `always kind wins ${kind}`); assert.ok(selfish < .03, `always selfish wins ${selfish}`); assert.ok(guess > .1 && guess < .4, `guessing wins ${guess}`); assert.ok(think > guess + .12 && think < .75, `thinking wins ${think}`);
});
test("four players can finish a game, and the same choices give the same game on two phones", () => {
  assert.ok(wins(careful, 4, 300) > 0);
  const run = () => { const it = karma(STORY, [{ kind: "person" }, { kind: "goat" }], seeded(97)), out = []; let e = it.next(), i = 0; while (e.value.t !== "end") { out.push([e.value.t, e.value.p.i, e.value.p.at]); e = it.next(e.value.t === "choice" ? "ab"[i++ % 2] : "take"); } return JSON.stringify(out); };
  assert.equal(run(), run());
});
test("both games have a picture for shared links and keep everything on this site", () => {
  for (const g of ["97", "bingo"]) { const html = readFileSync(`public/play/${g}/index.html`, "utf8"); assert.match(html, /og:image" content="[^"]+og\.png"/); assert.ok(existsSync(`public/play/${g}/og.png`)); assert.doesNotMatch(html, /<script src="http|fonts\.googleapis/); for (const [, f] of html.matchAll(/<script src="([^"]+)"/g)) assert.ok(existsSync(`public/play/${g}/${f}`), f); }
});
