// Checks the sign-up and comment block under posts: each half appears only when set up, and nothing loads from outside until asked.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { engageHtml, GISCUS, KIT_FORM_ID } from "../src/hours/engage.js";

const template = readFileSync("src/hours/hours.html", "utf8");
const ready = { repo: "a/b", repoId: "R_1", category: "Comments", categoryId: "DIC_1" };

test("with nothing set up, the block is empty instead of a broken form", () => {
  assert.equal(engageHtml("", { ...GISCUS, repoId: "", categoryId: "" }), "");
});

test("Kit sign-up is a plain form post with an email field, no script", () => {
  const h = engageHtml("12345", { ...ready, repoId: "" });
  assert.match(h, /<form action="https:\/\/app\.kit\.com\/forms\/12345\/subscriptions" method="post">/);
  assert.match(h, /type="email" name="email_address"[^>]*required/);
  assert.doesNotMatch(h, /<script|giscus|id="more"/);
});

test("comments are a button, and the giscus script is not in the page", () => {
  const h = engageHtml("", ready);
  assert.match(h, /id="more"[^>]*>Leave a comment</);
  assert.match(h, /data-repo-id="R_1"/);
  assert.doesNotMatch(h, /<script|<form/);
});

test("the template places the block after the post text and has no mailto line", () => {
  assert.ok(template.indexOf('id="prose"') < template.indexOf("{{ENGAGE}}"));
  assert.doesNotMatch(template, /mailto|Reply by email|REPLY_TO/);
});

test("the script loads giscus only on click, and each post gets its own thread", () => {
  assert.match(template, /\$\("more"\)\?\.addEventListener\("click"/);
  assert.match(template, /mapping: "specific"/);
  assert.match(template, /eng\.dataset\.term = slug\(p\)/);
});

test("settings are one place; shipped values are strings", () => {
  assert.equal(typeof KIT_FORM_ID, "string");
});
