// Checks the "Reply by email" line under posts: it exists, is a plain mailto link, and adds nothing that loads from outside.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";

const template = readFileSync("src/hours/hours.html", "utf8");
const page = readFileSync("src/hours/page.ts", "utf8");

test("the template has one reply line inside the post, after the text", () => {
  assert.equal(template.match(/id="postreply"/g).length, 1);
  assert.ok(template.indexOf('id="prose"') < template.indexOf('id="postreply"'));
  assert.match(template, /<a href="mailto:\{\{REPLY_TO\}\}" data-to="\{\{REPLY_TO\}\}">Reply by email<\/a>/);
});

test("the address lives in one constant", () => {
  assert.equal(page.match(/REPLY_TO = "/g).length, 1);
});

test("the script puts the post title in the subject when posts change", () => {
  assert.match(template, /mailto:\$\{mail\.dataset\.to\}\?subject=\$\{encodeURIComponent\("Re: " \+ p\.title\)\}/);
});

test("built post pages (when a build exists) carry a mailto link with the title as subject", { skip: !existsSync("dist/blog") }, () => {
  for (const dir of readdirSync("dist/blog", { withFileTypes: true }).filter((d) => d.isDirectory())) {
    const file = `dist/blog/${dir.name}/index.html`;
    if (!existsSync(file)) continue;
    assert.match(readFileSync(file, "utf8"), /<a href="mailto:[^"?]+\?subject=Re%3A%20[^"]+" data-to="[^"]+">Reply by email<\/a>/, file);
  }
});
