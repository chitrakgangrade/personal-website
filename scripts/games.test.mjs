// The karma game is mostly writing, so this checks that no choice is left without a bill, and that every picture can be drawn.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import vm from "node:vm";

const at = "public/play/97/", { STORY, SAYS, REBORN, picture, P } = vm.runInNewContext(readFileSync(at + "art.js", "utf8") + readFileSync(at + "story.js", "utf8") + "\n;({ STORY, SAYS, REBORN, picture, P })", {});

test("every choice has two answers, and each comes back in three pictures", () => {
  assert.ok(STORY.filter((s) => s.early).length >= 3); assert.equal(new Set(STORY.map((s) => s.id)).size, STORY.length);
  for (const s of STORY) for (const k of ["a", "b"]) {
    for (const word of ["say", "then", "of", "did"]) assert.ok(s[k][word], `${s.id} ${k} ${word}`);
    assert.equal(s[k].bill.length, 3, `${s.id} ${k}`);
    for (const [pic, line] of s[k].bill) { assert.ok(line.length <= 90, line); assert.doesNotMatch(picture(pic), /undefined|NaN/, `${s.id} ${k}: ${line}`); }
    assert.doesNotMatch(picture(s.pic), /undefined|NaN/);
  }
});
test("the clerk always has something to say, and every next life can be drawn", () => {
  for (const [k, lines] of Object.entries(SAYS)) assert.ok(lines.length, k);
  for (const [kind] of REBORN) assert.ok(kind === "person" || P[kind], kind);
});
test("both games have a picture for shared links and keep everything on this site", () => {
  for (const g of ["97", "bingo"]) { const html = readFileSync(`public/play/${g}/index.html`, "utf8"); assert.match(html, /og:image" content="[^"]+og\.png"/); assert.ok(existsSync(`public/play/${g}/og.png`)); assert.doesNotMatch(html, /<script src="http|fonts\.googleapis/); }
});
