// Pictures in posts: every one exists, is small enough to load on a phone, and says what it shows.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";

test("every picture in a post exists, is light and is described", () => {
  let n = 0;
  for (const f of readdirSync("src/content/blog").filter((x) => x.endsWith(".md"))) for (const [, alt, src] of readFileSync(`src/content/blog/${f}`, "utf8").matchAll(/!\[([^\]]*)\]\(([^)]*)\)/g)) {
    n++; assert.ok(alt.length > 20, `${f}: say what is in ${src}`); assert.match(src, /^\/blog-art\/[a-z0-9-]+\/[a-z0-9-]+\.webp$/, f);
    assert.ok(existsSync(`public${src}`), src); assert.ok(statSync(`public${src}`).size < 120_000, `${src} is too heavy`);
  }
  assert.ok(n >= 7);
});
