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

test("the loud front-page line is gone, and the footer link stays", () => {
  assert.ok(!hours.includes("{{STATS}}"));
  assert.ok(!hours.includes('class="aside" id="stats"'));
  assert.match(hours, /<a href="\{\{BASE\}\}stats\/">Stats<\/a>/);
});
