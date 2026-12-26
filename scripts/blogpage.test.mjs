// Checks the Blog page: a Blog link in every header, a list of published posts, and short lists on the four sides.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const hours = read("src/hours/hours.html");
const stats = read("src/pages/stats.astro");
const blog = read("src/pages/blog/index.astro");

test("every header has a Blog link right after Stats", () => {
  assert.match(hours, /id="statslink"><i class="of" style="--c: var\(--orange\)"><\/i>Stats<\/a><a href="\{\{BASE\}\}blog\/" id="bloglink"><i class="of" style="--c: var\(--violet\)"><\/i>Blog<\/a>/);
  assert.match(stats, /id="statslink"[^>]*><i class="of" style="--c: var\(--orange\)"><\/i>Stats<\/a>\s*<a href=\{withBase\("\/blog\/"\)\} id="bloglink"><i class="of" style="--c: var\(--violet\)"><\/i>Blog<\/a>/);
  assert.match(blog, /id="statslink"><i class="of" style="--c: var\(--orange\)"><\/i>Stats<\/a>\s*<a href=\{withBase\("\/blog\/"\)\} id="bloglink" aria-current="page"><i class="of" style="--c: var\(--violet\)"><\/i>Blog<\/a>/);
});

test("the Blog link is styled like Stats and sits in the same row on phones", () => {
  for (const src of [hours, stats]) {
    assert.match(src, /#bloglink \{ margin-left: clamp\(14px, 2\.2vw, 30px\); display: inline-flex; align-items: center; min-height: 44px;/);
    assert.match(src, /@media \(max-width: 700px\) \{ #statslink \{ order: 1; margin-left: auto; \} #bloglink \{ order: 1; \}/);
  }
  assert.match(blog, /@media \(max-width: 700px\) \{ #statslink \{ order: 1; margin-left: auto; \} #bloglink \{ order: 1; \}/);
  // Same narrow-phone tightening as the other two headers.
  assert.ok(blog.includes("@media (max-width: 480px) { #sides { gap: 10px; } #sides a { font-size: 16px; gap: 5px; } #sides .of { width: 11px; height: 11px; } }"));
});

test("the blog header rules are copied from the stats page", () => {
  for (const rule of ["#sides a { display: flex; align-items: center; gap: 7px; padding: 6px 0; }", "width: 14px; height: 14px; border-radius: 50%;", "#home { margin-right: 20px;", "header { position: relative; z-index: 6; font-size: 18px; }"]) {
    assert.ok(blog.includes(rule) && stats.includes(rule), rule);
  }
  for (const c of ["--pink: #ffa9c2", "--green: #3fcf8a", "--yellow: #ffcd1f", "--blue: #1b3c9c"]) assert.ok(blog.includes(c), c);
});

test("the blog page lists published posts only, newest first, with title, month, one-liner and a violet dot", () => {
  assert.match(blog, /await getPosts\(\)/); // getPosts drops drafts and sorts newest first
  assert.ok(!blog.includes("moved("), "no redirect any more");
  for (const bit of ["p.data.title", "monthYear(p.data.date)", "p.data.line ?? p.data.description", `<i class="of" style="--c: var(--violet)"></i>\n              <b>`]) assert.ok(blog.includes(bit), bit);
  assert.match(blog, /href=\{withBase\(`\/blog\/\$\{p\.id\}\/`\)\}/); // post addresses unchanged
  assert.match(blog, /rss\.xml/);
});

test("every post is violet, whatever side lists it: its page, its dot, the next post and its link preview", () => {
  assert.ok(read("src/hours/page.ts").includes('data-face="blog" data-start="blog"'));
  for (const bit of ['{ kind: "post", i, face: "blog" }', '${dot("blog")}<b>', 'next = "blog"', 'blog: "--violet"']) assert.ok(hours.includes(bit), bit);
  assert.ok(read("src/pages/og/[slug].png.ts").includes('title: post.data.title, side: "blog"'));
  assert.ok(!blog.includes("wears the colour of"));
  assert.match(hours, /const tuned = \(\) => \(face === "blog" \? "read" : face\)/); // the music button needs a side
});

test("the AI menu script exists and the page has the markup it needs", () => {
  assert.ok(existsSync(new URL("../public/site/aimenu.js", import.meta.url)));
  for (const id of ['id="aimenu"', 'class="aipop"', "copyai", "aimsg-top", "aibtn-t"]) assert.ok(blog.includes(id), id);
  assert.ok(blog.includes('src={withBase("/site/aimenu.js")}'));
});

test("the sides list only their own posts, then one link to all posts", () => {
  const line = hours.slice(hours.indexOf('$("posts").innerHTML ='));
  const code = line.slice(0, line.indexOf('"allposts"') + 60);
  assert.ok(code.includes("POSTS.filter((p) => ABOUT[slug(p)] === face)"));
  assert.match(code, /<li class="allposts"><a href="\{\{BASE\}\}blog\/">All posts<\/a><\/li>/);
});

test("the sitemap keeps /blog/ and a post only names a side that exists", () => {
  assert.ok(!read("astro.config.mjs").includes("(blog|"));
  const dir = new URL("../src/content/blog/", import.meta.url);
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".md"))) {
    const text = readFileSync(new URL(f, dir), "utf8");
    if (/^draft: true/m.test(text)) continue;
    const side = /^side: (\w+)/m.exec(text)?.[1]; // optional
    assert.ok([undefined, "work", "make", "walk", "read"].includes(side), f);
  }
});

test("the front page's script leaves the Blog link to the browser, and still handles posts and sides itself", () => {
  const part = hours.slice(hours.indexOf("  const KEYS ="), hours.indexOf("  const addr = "));
  const key = new Function("FACES", "ME", "POSTS", "slug", "HOME", "location", `${part}; return key;`)(["work"], { work: { slug: "working" } }, [{ url: "/blog/one/" }], (p) => p.url.split("/").at(-2), "/site/", { origin: "https://x.y" });
  const to = (p) => key(new URL(p, "https://x.y"));
  assert.equal(to("/site/blog/"), null);
  assert.equal(to("/site/blog"), null);
  assert.equal(to("/site/blog/one/"), "one");
  assert.equal(to("/site/working/"), "working");
  assert.equal(to("/site/"), "");
});

test("the Blog page has its own colour, and every header shows it", () => {
  for (const src of [hours, stats, blog]) assert.ok(src.includes("--violet: #b9a2ff"));
  assert.ok(blog.includes("--bg: #b9a2ff"));
});

test("the Blog page opens like the four sides: a headline, the clock and a line about now", () => {
  for (const bit of ['id="led"', 'id="dots"', 'id="note"', 'class="stop"', "so far, and nobody has asked"]) assert.ok(blog.includes(bit), bit);
  const at = ["content.js", "moments.js", "blog.js"].map((f) => blog.indexOf(`/site/${f}"`));
  assert.ok(at.every((x) => x > 0) && at[0] < at[2] && at[1] < at[2], "blog.js comes after what it needs");
  assert.ok(blog.includes('data-face="blog"'), "no way-back button from content.js");
  const js = read("public/site/blog.js"), same = (l) => js.includes(l.trim()) && hours.includes(l.trim());
  for (const start of ["  const F = ", "  const strip = ", "  const put = "]) assert.ok(same(hours.split("\n").find((l) => l.startsWith(start))), `${start} is the same on both pages`);
});
