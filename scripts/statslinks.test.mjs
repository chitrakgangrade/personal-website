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
const slugs = [...me.matchAll(/slug: "(\w+)", name: "(\w+)"/g)].map((m) => [m[1], m[2]]);

test("the header has a plain Stats link with no dot, after the four sides", () => {
  assert.match(hours, /<nav id="sides"[^>]*><\/nav><a href="\{\{BASE\}\}stats\/" id="statslink">Stats<\/a>/);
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
  assert.match(stats, /class="sidelinks"/);
});

test("the stats header has the four sides and no Stats item, so they stay on one row", () => {
  const nav = stats.slice(stats.indexOf('<nav class="sidelinks"'), stats.indexOf("</nav>"));
  assert.ok(nav.includes("SIDES.map"));
  assert.ok(!/>Stats</.test(nav) && !nav.includes("aria-current"));
  assert.ok(!stats.includes(".sidelinks a[aria-current]"));
});

test("the footer AI note is one line with only Text version and All in one file", () => {
  const call = hours.slice(hours.indexOf('$("links").after(make('));
  const line = call.slice(0, call.indexOf("\n"));
  assert.ok(line.includes(">Text version</a>") && line.includes(">All in one file</a>"));
  for (const gone of ["Copy for Claude", "Open in Claude", "Open in ChatGPT", "Asking an AI"]) assert.ok(!line.includes(gone), gone);
});

test("each stats section that a side links to links back to that side", () => {
  for (const [id, slug] of [["moving", "working"], ["building", "tinkering"], ["reading", "reading"], ["places", "travel"]]) {
    const part = stats.slice(stats.indexOf(`<h2 id="${id}"`));
    const next = part.slice(0, part.indexOf("</section>"));
    assert.ok(next.includes(`back("${slug}")`), `${id} has no way back to ${slug}`);
    assert.ok(slugs.some((s) => s[0] === slug));
  }
});

test("the loud front-page line is gone, and the footer link stays", () => {
  assert.ok(!hours.includes("{{STATS}}"));
  assert.ok(!hours.includes('class="aside" id="stats"'));
  assert.match(hours, /<a href="\{\{BASE\}\}stats\/">Stats<\/a>/);
});
