// Checks that the stats page can be found from every side and from posts, quietly, and that every link lands on a real section.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const hours = readFileSync(new URL("../src/hours/hours.html", import.meta.url), "utf8");
const stats = readFileSync(new URL("../src/pages/stats.astro", import.meta.url), "utf8");
const links = [...hours.matchAll(/\{\{BASE\}\}stats\/(#\w+)?/g)].map((m) => m[1]);

test("every side and the posts link to the stats page, each to its own section", () => {
  const counted = hours.match(/const COUNTED = \{([\s\S]*?)\n  \};/)[1];
  for (const side of ["work", "make", "walk", "read"]) assert.match(counted, new RegExp(`${side}: .*stats/#\\w+`));
  assert.match(hours, /id="postcount"[^>]*>[^<]*<a href="\{\{BASE\}\}stats\/#reading"/);
});

test("every section a link points to exists on the stats page", () => {
  for (const hash of links.filter(Boolean)) assert.ok(stats.includes(`id="${hash.slice(1)}"`), `${hash} is missing on the stats page`);
});

const me = readFileSync(new URL("../public/site/me.js", import.meta.url), "utf8");
const slugs = [...me.matchAll(/^    slug: "(\w+)", name: "(\w+)"/gm)].map((m) => [m[1], m[2]]);

test("the header has a Stats link with its own orange dot, after the four sides", () => {
  assert.match(hours, /<nav id="sides"[^>]*><\/nav><a href="\{\{BASE\}\}stats\/" id="statslink"><i class="of" style="--c: var\(--orange\)"><\/i>Stats<\/a>/);
  assert.match(hours, /#statslink \{[^}]*color: var\(--soft\)/);
  assert.match(hours, /#statslink \{[^}]*min-height: 44px/);
});

test("the footer lists Stats, RSS, then the other links, with one soft static line", () => {
  assert.match(hours, /<a href="\{\{BASE\}\}stats\/">Stats<\/a><a href="\{\{BASE\}\}rss\.xml">RSS<\/a>` \+ LINKS[^;]*Other versions/);
  assert.match(hours, /<span class="soft">A few things here react when you press them\.<\/span>/);
  assert.match(hours, /footer nav a \{[^}]*min-height: 44px/);
});

test("the stats page links to all four sides by their real slugs", () => {
  assert.equal(slugs.length, 4);
  const listed = [...stats.matchAll(/\["(\w+)", "(\w+)"\]/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(listed, slugs);
  assert.match(stats, /<nav id="sides"/);
});

test("the stats header matches the front page: name, dotted sides, Stats as current page, AI menu", () => {
  const head = stats.slice(stats.indexOf("<header>"), stats.indexOf("</header>"));
  assert.match(head, /id="home"/);
  const nav = head.slice(head.indexOf('<nav id="sides"'), head.indexOf("</nav>"));
  assert.ok(nav.includes("SIDES.map") && nav.includes('class="of"'), "sides carry their dots");
  assert.match(head, /id="statslink" aria-current="page"><i class="of" style="--c: var\(--orange\)"><\/i>Stats<\/a>/);
  for (const t of ["Copy for Claude", "Open in Claude", "Open in ChatGPT", "Text version"]) assert.ok(head.includes(t), t);
  // Same sizes and spacing as the front page: these rules are copied, so compare them.
  for (const rule of ["#sides a { display: flex; align-items: center; gap: 7px; padding: 6px 0; }", "width: 14px; height: 14px; border-radius: 50%;", "#home { margin-right: 20px;"]) {
    assert.ok(stats.includes(rule) && hours.includes(rule), rule);
  }
  assert.ok(!head.includes('class="years"'), "the year buttons are not in the header");
});

test("the year buttons sit under each year's title, and the dots use the front page colours", () => {
  for (const year of ["2026", "2027"]) {
    const main = stats.slice(stats.indexOf(`data-panel="${year}"`));
    const upToSection = main.slice(0, main.indexOf("<section"));
    assert.ok(upToSection.includes('class="years"'), `${year} has its year buttons under the title`);
  }
  for (const [slug, v] of [["working", "--pink"], ["tinkering", "--green"], ["travel", "--yellow"], ["reading", "--blue"]]) assert.ok(stats.includes(`${slug}: "${v}"`));
});

test("the stats header dots are filled and the header type is the front page's size", () => {
  // The dots read var(--pink) etc., so the page must define them, with the same values as the front page.
  for (const c of ["--pink: #ffa9c2", "--green: #3fcf8a", "--yellow: #ffcd1f", "--blue: #1b3c9c"]) assert.ok(stats.includes(c) && hours.includes(c), c);
  // The body drops to 17px on phones here; the header must stay at 18px so the four sides fit one row.
  assert.match(stats, /\n\s*header \{[^}]*font-size: 18px/);
  for (const rule of ["#sides { margin-left: auto;", "#statslink { margin-left: clamp(14px, 2.2vw, 30px);"]) assert.ok(stats.includes(rule), rule);
  assert.ok(hours.includes("@media (max-width: 700px) { #statslink { order: 1; margin-left: auto; }") && stats.includes("@media (max-width: 700px) { #statslink { order: 1; margin-left: auto; }"));
});

test("both headers tighten the four sides on narrow phones, in the same way, so they keep gaps and leave room for another link", () => {
  const rule = "@media (max-width: 480px) { #sides { gap: 10px; } #sides a { font-size: 16px; gap: 5px; } #sides .of { width: 11px; height: 11px; } }";
  assert.ok(hours.includes(rule) && stats.includes(rule));
  // Rough width at 375px: 4 names at 16px (about 220px) + 4 dots with 5px gaps (64px) + 3 gaps of 10px = about 314px, inside the 335px row.
  assert.ok(220 + 4 * (11 + 5) + 3 * 10 < 375 - 40);
});

test("the AI menu icons on the stats page are the same shapes as on the front page", async () => {
  const { claudeMark, openaiMark, pageMark } = await import("../src/utils/ai-marks.mjs");
  for (const m of [claudeMark, openaiMark, pageMark]) assert.ok(hours.includes(m), "icon differs from hours.html");
});

test("the footer AI note is one line with only Text version and All in one file", () => {
  const call = hours.slice(hours.indexOf('$("links").after(make('));
  const line = call.slice(0, call.indexOf("\n"));
  assert.ok(line.includes(">Text version</a>") && line.includes(">All in one file</a>"));
  for (const gone of ["Copy for Claude", "Open in Claude", "Open in ChatGPT", "Asking an AI"]) assert.ok(!line.includes(gone), gone);
});

test("no 'Back to the … side' links; sections link out only with a reason to go", () => {
  assert.ok(!/Back to the \{/.test(stats) && !stats.includes('class="back"'));
  const section = (id) => { const p = stats.slice(stats.indexOf(`<h2 id="${id}"`)); return p.slice(0, p.indexOf("</section>")); };
  assert.ok(!section("moving").includes('class="more"'), "Moving has no link");
  for (const [id, slug, words] of [["building", "tinkering", "Check out what I have built"], ["reading", "reading", "See the bookshelf"], ["places", "travel", "See the stamps"]]) {
    const next = section(id);
    assert.ok(next.includes(`back("${slug}")`) && next.includes(`>${words}</a>`), `${id}: ${words}`);
    assert.ok(slugs.some((s) => s[0] === slug));
  }
});

test("Stats has a colour of its own, the same on every page, and text on it is readable", () => {
  const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
  for (const p of ["src/hours/hours.html", "src/hours/ThingPage.astro", "src/pages/blog/index.astro", "src/pages/stats.astro"]) assert.ok(read(p).includes("--orange: #ff8a4c") && read(p).includes('style="--c: var(--orange)"></i>Stats'), p);
  const [, bg, ink, soft] = stats.match(/--bg: (#\w{6}); --ink: (#\w{6}); --soft: (#\w{6})/);
  assert.equal(bg, "#ff8a4c");
  assert.ok(stats.includes(`name="theme-color" content="${bg}"`), "browser bar");
  assert.ok(read("src/og/card.ts").includes(`stats: { bg: "${bg}"`), "link preview picture");
  const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
  assert.ok(ratio(ink, bg) >= 7 && ratio(soft, bg) >= 4.5);
});

test("the loud front-page line is gone, and the footer link stays", () => {
  assert.ok(!hours.includes("{{STATS}}"));
  assert.ok(!hours.includes('class="aside" id="stats"'));
  assert.match(hours, /<a href="\{\{BASE\}\}stats\/">Stats<\/a>/);
});
