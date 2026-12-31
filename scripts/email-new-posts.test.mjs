// The new-post email: old posts are never sent, a post is sent once, and the email is the post's own words.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { readFeed, postsToSend, emailFor, postBody, FIRST_DAY, LOGO, SIGNUP_URL, niceDay, readMinutes } from "./email-new-posts.mjs";

const item = (slug, day, title = "A post", description = "One line.") =>
  `<item><title>${title}</title><link>https://chitrakgangrade.com/blog/${slug}/</link><description>${description}</description><pubDate>${new Date(`${day}T00:00:00Z`).toUTCString()}</pubDate></item>`;
const now = new Date("2026-12-30T15:00:00Z");

test("the feed is read into title, link, line and day, and odd links are skipped", () => {
  const posts = readFeed(`<rss><channel>${item("new-one", "2026-12-29", "Tea &amp; me")}<item><title>x</title><link>https://evil.example/</link><pubDate>Mon, 28 Dec 2026 00:00:00 GMT</pubDate></item></channel></rss>`);
  assert.deepEqual(posts, [{ title: "Tea & me", link: "https://chitrakgangrade.com/blog/new-one/", description: "One line.", day: "2026-12-29" }]);
});

test("posts from before switching on, or older than three days, are never emailed", () => {
  const posts = readFeed(item("old", "2026-12-24") + item("too-late", "2026-12-26") + item("fresh", "2026-12-29") + item("future", "2027-01-05"));
  assert.ok(FIRST_DAY >= "2026-12-28");
  assert.deepEqual(postsToSend(posts, [], now).map((p) => p.link.split("/")[4]), ["fresh"]);
});

test("a post Kit already has an email for is not sent again", () => {
  const posts = readFeed(item("fresh", "2026-12-29"));
  assert.equal(postsToSend(posts, [{ description: "New post: https://chitrakgangrade.com/blog/fresh/" }], now).length, 0);
  assert.equal(postsToSend(posts, [{ content: '<a href="https://chitrakgangrade.com/blog/fresh/">' }], now).length, 0);
});

test("the email uses the post's own words, goes to everyone, an hour later, and isn't made public", () => {
  const e = emailFor({ title: "Tea <b>& me", link: "https://chitrakgangrade.com/blog/tea/", description: "One line." }, now);
  assert.equal(e.subject, "Tea <b>& me");
  assert.match(e.content, /Tea &lt;b&gt;&amp; me/);
  assert.match(e.content, /href="https:\/\/chitrakgangrade\.com\/blog\/tea\/"/);
  assert.equal(e.public, false);
  assert.equal(e.send_at, "2026-12-30T16:00:00.000Z");
  assert.equal("subscriber_filter" in e, false); // no filter means everyone, in Kit
  assert.ok(e.description.includes(e.content.match(/href="([^"]+)"/)[1]));
});

test("the email says who it's from at the top and, at the bottom, where a forwarded reader can sign up", () => {
  const e = emailFor({ title: "T", link: "https://chitrakgangrade.com/blog/t/", description: "d", day: "2026-12-29", body: `<p>${"word ".repeat(460)}</p>` }, now);
  assert.ok(LOGO.endsWith(".png")); // Gmail won't show an SVG logo
  assert.ok(e.content.indexOf(`src="${LOGO}"`) < e.content.indexOf("<h1>"));
  assert.match(e.content, /Chitrak Gangrade/);
  assert.match(e.content, /29 Dec 2026 · 2 min read/);
  assert.match(e.content, /Read on the site/);
  assert.match(e.content, /Did someone forward this to you\?/);
  assert.ok(e.content.lastIndexOf(`href="${SIGNUP_URL}"`) > e.content.indexOf("word"));
  assert.equal(niceDay("2027-01-05"), "5 Jan 2027");
  assert.equal(readMinutes("<p>short</p>"), 1);
});

test("the workflow runs only after a deploy of main succeeds, keeps the key in a secret, and can do a test run", () => {
  const w = readFileSync(".github/workflows/email-new-posts.yml", "utf8");
  assert.match(w, /workflows: \["Deploy to GitHub Pages"\]/);
  assert.match(w, /conclusion == 'success'/);
  assert.match(w, /KIT_API_KEY: \$\{\{ secrets\.KIT_API_KEY \}\}/);
  assert.match(w, /workflow_dispatch/);
  assert.doesNotMatch(w, /pull_request/);
});

test("the email carries the whole post: text, pictures with full addresses, nothing that runs", () => {
  const page = `<html><body><script>x()</script><div class="prose" id="prose"><h2 id="a">Part one</h2><p>${"Words and more words. ".repeat(20)}</p>`
    + `<p><img width="1080" height="950" loading="lazy" decoding="async" src="/blog-art/x/one.webp" alt="A drawing"></p><p><a href="/stats/">stats</a> <button onclick="go()">Press</button></p>`
    + `</div><section class="engage" id="engage"><form></form></section></body></html>`;
  const b = postBody(page);
  assert.match(b, /^<h2>Part one<\/h2>/);
  assert.match(b, /src="https:\/\/chitrakgangrade\.com\/blog-art\/x\/one\.webp"/);
  assert.match(b, /href="https:\/\/chitrakgangrade\.com\/stats\/"/);
  assert.match(b, /style="display:block;width:100%;max-width:600px;height:auto;border-radius:12px"/);
  assert.doesNotMatch(b, /<script|<button|onclick|<form|loading=|width="1080"|id="/);
  const e = emailFor({ title: "T", link: "https://chitrakgangrade.com/blog/t/", description: "d", body: b }, now);
  assert.ok(e.content.includes("Words and more words."));
});

test("a page without the post text, or with hardly any, gives nothing, so no half email goes out", () => {
  assert.equal(postBody("<html><body>No post here</body></html>"), null);
  assert.equal(postBody('<div class="prose" id="prose"><p>Short.</p></div><section class="engage"></section>'), null);
});

test("a real built post comes through whole", { skip: !existsSync("dist/blog/i-went-to-buy-a-laptop/index.html") && "run npm run build first" }, () => {
  const b = postBody(readFileSync("dist/blog/i-went-to-buy-a-laptop/index.html", "utf8"));
  assert.ok(b && b.includes("On Sunday morning my laptop was slow."));
  assert.ok(b.includes("I checked."));
  assert.equal((b.match(/<img/g) ?? []).length, 6);
  assert.doesNotMatch(b, /src="\//);
});
