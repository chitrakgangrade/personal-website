// A shared link must say what it is about, so every place on the site needs an address without a "#".
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const hours = readFileSync("src/hours/hours.html", "utf8");
const part = hours.slice(hours.indexOf("  const KEYS ="), hours.indexOf("  const at = "));
const { key, addr } = vm.runInNewContext(`const HOME = "/s/", FACES = ["work", "walk"], ME = { work: { slug: "working" }, walk: { slug: "travel" } }, POSTS = [{ url: "/s/blog/a-post/" }], slug = (p) => p.url.split("/").at(-2), location = { origin: "https://x.y" };\n${part}\n;({ key, addr })`, {});
const to = (path) => key(new URL(path, "https://x.y"));

test("every place has an address and the address leads back to it", () => {
  for (const [k, path] of [["", "/s/"], ["working", "/s/working/"], ["travel", "/s/travel/"], ["a-post", "/s/blog/a-post/"]]) {
    assert.equal(addr(k), path); assert.equal(to(path), k);
  }
});
test("links from before still work", () => {
  assert.equal(to("/s/#a-post"), "a-post"); assert.equal(to("/s/#walking"), "travel"); assert.equal(to("/s/blog/a-post/#working"), "working");
});
test("other pages, other sites and footnotes are left alone", () => {
  for (const p of ["/s/stats/", "/s/stats/#reading", "/s/rss.xml", "/other/", "https://z.y/s/", "/s/blog/a-post/#user-content-fn-1"]) assert.equal(to(p), null, p);
});
test("no page writes a # address for a post or a side", () => {
  assert.doesNotMatch(hours, /href="#\$\{|"#" \+ (ME|slug)|HOME \+ "#" \+/);
});
