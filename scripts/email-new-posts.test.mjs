// The new-post email: old posts are never sent, a post is sent once, and the email is the post's own words.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readFeed, postsToSend, emailFor, FIRST_DAY, EVERYONE } from "./email-new-posts.mjs";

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

test("the workflow runs only after a deploy of main succeeds, keeps the key in a secret, and can do a test run", () => {
  const w = readFileSync(".github/workflows/email-new-posts.yml", "utf8");
  assert.match(w, /workflows: \["Deploy to GitHub Pages"\]/);
  assert.match(w, /conclusion == 'success'/);
  assert.match(w, /KIT_API_KEY: \$\{\{ secrets\.KIT_API_KEY \}\}/);
  assert.match(w, /workflow_dispatch/);
  assert.doesNotMatch(w, /pull_request/);
});
