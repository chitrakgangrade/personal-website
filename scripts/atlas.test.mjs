// Checks the travel atlas data in public/site/me.js: the country count, no future years, no private words.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const src = readFileSync(new URL("../public/site/me.js", import.meta.url), "utf8");
const { ATLAS, ATLAS_YEARS } = vm.runInNewContext(src + "\n;({ ATLAS, ATLAS_YEARS })", {});

test("the atlas has 35 countries, the same number as the stats page", () => {
  assert.equal(ATLAS.length, 35);
  assert.equal(new Set(ATLAS.map((a) => a[0])).size, 35);
});

test("India and the Netherlands are home, with no trip count", () => {
  const home = ATLAS.filter((a) => a[1] === "Home").map((a) => a[0]);
  assert.equal(home.sort().join(","), "India,Netherlands");
  assert.ok(ATLAS.filter((a) => a[1] === "Home").every((a) => a[2] === 0));
});

test("no trip is dated after the current year, and first is never after last", () => {
  const now = new Date().getUTCFullYear();
  for (const a of ATLAS) {
    if (a[3] === null) continue;
    assert.ok(a[4] <= now && a[3] <= a[4], a[0]);
  }
  assert.ok(ATLAS_YEARS[1] <= now);
});

test("the three countries I keep going back to have the trip counts I gave", () => {
  const trips = Object.fromEntries(ATLAS.map((a) => [a[0], a[2]]));
  assert.equal(trips.Italy, 9);
  assert.equal(trips["United Kingdom"], 9);
  assert.equal(trips.Spain, 8);
});

test("the atlas and the dive list hold no private words", () => {
  const text = JSON.stringify(ATLAS).toLowerCase();
  for (const w of ["knee", "alpi", "passport", "@"]) assert.ok(!text.includes(w), w);
});

test("the tab is called Travel, and the old addresses still open it", () => {
  const { ME } = vm.runInNewContext(src + "\n;({ ME })", {});
  assert.equal(ME.walk.name, "Travel");
  assert.equal(ME.walk.slug, "travel");
  const page = readFileSync(new URL("../src/hours/hours.html", import.meta.url), "utf8");
  assert.ok(page.includes("walking|travelling"));
  assert.ok(/travel: "walk", travelling: "walk", walking: "walk"/.test(page));
});

test("at 'all of it' the slider counts every stamp, undated ones too", () => {
  const page = readFileSync(new URL("../src/hours/hours.html", import.meta.url), "utf8");
  assert.ok(page.includes("const known = (a) => year > ATLAS_YEARS[1] ||"));
});

test("the dives sit inside five countries, with no dive total", () => {
  const dived = ATLAS.filter((a) => a[7]);
  assert.equal(dived.map((a) => a[0]).sort().join(","), "India,Indonesia,Japan,Maldives,Thailand");
  assert.ok(!/\d+ dives/.test(JSON.stringify(dived.map((a) => a[7]))));
});

test("every country has a drawing, made of dots on a 9-wide grid", () => {
  const { MOTIF } = vm.runInNewContext(src + "\n;({ MOTIF })", {});
  for (const a of ATLAS) {
    const rows = MOTIF[a[0]];
    assert.ok(rows && rows.length >= 3, a[0]);
    assert.ok(rows.every((r) => r.length === 9 && /^[.#]+$/.test(r)), a[0]);
    assert.ok(rows.join("").includes("#"), a[0]);
  }
});

test("every reason points at countries on the map and has a line, and the distance chart is gone", () => {
  const { REASONS } = vm.runInNewContext(src + "\n;({ REASONS })", {});
  for (const [key, [name, where, line]] of Object.entries(REASONS)) {
    assert.ok(name && line && line.length <= 110, key);
    if (where) for (const c of where) assert.ok(ATLAS.some((a) => a[0] === c), `${key}: ${c}`);
    else assert.ok(["back", "dived"].includes(key), key);
  }
  const page = readFileSync(new URL("../src/hours/hours.html", import.meta.url), "utf8");
  assert.ok(!/orbit|ORBIT|DIST\b/.test(page + src));
});

test("the tab no longer talks about hills, walks or hiking in its intro", () => {
  const { ME } = vm.runInNewContext(src + "\n;({ ME })", {});
  const intro = JSON.stringify([ME.walk.say, ME.walk.about, ME.walk.write, ME.make.then]).toLowerCase();
  for (const w of ["hill", "walk", "hik", "mountain"]) assert.ok(!intro.includes(w), w);
});

test("the page script parses, and the stamp helpers draw every country", () => {
  const page = readFileSync(new URL("../src/hours/hours.html", import.meta.url), "utf8");
  const scripts = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  for (const s of scripts) assert.doesNotThrow(() => new Function(s.replace(/\{\{[A-Z]+\}\}/g, "")));
  // Run only the helpers that draw stamps, against the real data.
  const start = page.indexOf("const glyph = "), end = page.indexOf("const EXHIBIT = {");
  assert.ok(start > 0 && end > start);
  const out = vm.runInNewContext(src + "\n" + page.slice(start, end) + "\n;({ svgs: ATLAS.map((a, i) => glyph(a) + stampStyle(a, i)) })", {});
  assert.ok(out.svgs.every((s) => s.includes("<circle") && !s.includes("undefined") && !s.includes("NaN")));
});

test("stamps carry a trip count, except home, Switzerland and the Maldives", () => {
  const page = readFileSync(new URL("../src/hours/hours.html", import.meta.url), "utf8");
  const start = page.indexOf("const counted = "), end = page.indexOf("const EXHIBIT = {");
  const out = vm.runInNewContext(src + "\n" + page.slice(start, end).replace(/const stampStyle[\s\S]*$/, "") + "\n;({ marks: ATLAS.map((a) => [a[0], postmark(a)]), italy: tripsLine(ATLAS[0]), once: tripsLine(ATLAS.find((a) => a[0] === 'Slovenia')), SORTED, BY_YEAR })", {});
  const mark = Object.fromEntries(out.marks);
  assert.ok(mark.Italy.includes("9×"));
  assert.ok(mark.Slovenia.includes("1×"));
  for (const n of ["India", "Netherlands", "Switzerland", "Maldives"]) assert.equal(mark[n], "", n);
  assert.equal(out.marks.filter((m) => m[1]).length, 31);
  assert.equal(out.italy, "Nine trips, 2021 to 2026");
  assert.equal(out.once, "One trip, 2025");
  assert.equal(ATLAS[out.SORTED[0]][0], "Italy");
  assert.equal(out.SORTED.length, 35);
  assert.equal(out.BY_YEAR.map((i) => ATLAS[i][0]).slice(0, 4).join(), "United States,Taiwan,Sri Lanka,Russia");
  assert.equal(ATLAS[out.BY_YEAR[34]][1], "Home");
});

test("the tab's colour line is not about hiking, and the last peak is Everest", () => {
  const { ME } = vm.runInNewContext(src + "\n;({ ME })", {});
  assert.ok(!/trail|hik|walk/i.test(ME.walk.like));
  const page = readFileSync(new URL("../src/hours/hours.html", import.meta.url), "utf8");
  assert.ok(page.includes("the last peak is Everest.") && !page.includes("last peak is Everest Base Camp"));
});

test("the stamp details sit in the page, not in a bar stuck over the stamps", () => {
  const page = readFileSync(new URL("../src/hours/hours.html", import.meta.url), "utf8");
  assert.ok(!/\.atlas-told \{[^}]*position: sticky/.test(page));
  assert.ok(page.indexOf('id="atlas-told"') < page.indexOf('class="stamps"'));
});

test("the page has one 'Up and down' section and no separate dive list", () => {
  const page = readFileSync(new URL("../src/hours/hours.html", import.meta.url), "utf8");
  assert.equal(page.split("<h2>Up and down</h2>").length, 2);
  assert.ok(!page.includes("DIVES["));
});

test("the count is the same in the headline, the atlas and the stats page", () => {
  const { ME } = vm.runInNewContext(src + "\n;({ ME })", {});
  assert.match(ME.walk.say, new RegExp(`^${ATLAS.length} countries`));
  assert.ok(readFileSync(new URL("../src/data/life.json", import.meta.url), "utf8").includes(`"countriesEver": ${ATLAS.length}`));
});

test("a memory belongs to a country on the map, is short, and an opened stamp leads with it, not with a distance", () => {
  const { MEMORY } = vm.runInNewContext(src + "\n;({ MEMORY })", {});
  for (const [name, line] of Object.entries(MEMORY)) { assert.ok(ATLAS.some((a) => a[0] === name), name); assert.ok(line.length <= 150, `${name}: ${line.length}`); }
  const page = readFileSync(new URL("../src/hours/hours.html", import.meta.url), "utf8");
  assert.ok(page.includes("MEMORY[a[0]]") && !page.includes("km from Amsterdam."));
});
