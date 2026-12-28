// Checks the sign-up and comment block under posts: each half appears only when set up, and the page script is safe.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { engageHtml, COMMENTS_API, KIT_FORM_ID } from "../src/hours/engage.js";

const template = readFileSync("src/hours/hours.html", "utf8");
const script = readFileSync("public/site/engage.js", "utf8");

test("with nothing set up, the block is empty instead of a broken form", () => {
  assert.equal(engageHtml("", ""), "");
});

test("Kit sign-up is a plain form post with an email field, no script", () => {
  const h = engageHtml("12345", "");
  assert.match(h, /<form action="https:\/\/app\.kit\.com\/forms\/12345\/subscriptions" method="post">/);
  assert.match(h, /type="email" name="email_address"[^>]*required/);
  assert.doesNotMatch(h, /<script|data-api/);
});

test("with the comments address set, the block carries it and the sign-up stays hidden if Kit is empty", () => {
  const h = engageHtml("", "https://comments.example.app");
  assert.match(h, /id="engage" data-api="https:\/\/comments\.example\.app"/);
  assert.doesNotMatch(h, /<form|<script/);
});

test("a hostile Kit number or address can't break out of its attribute", () => {
  const h = engageHtml('1"><script>x</script>', 'https://a"><script>');
  assert.doesNotMatch(h, /<script/);
});

test("shipped settings are strings, in one place", () => {
  assert.equal(typeof KIT_FORM_ID, "string");
  assert.equal(typeof COMMENTS_API, "string");
});

test("the template places the block after the post text, loads the script, and has no giscus or mailto", () => {
  assert.ok(template.indexOf('id="prose"') < template.indexOf("{{ENGAGE}}"));
  assert.match(template, /<script src="\{\{BASE\}\}site\/engage\.js"><\/script>/);
  assert.match(template, /window\.engage\?\.show\(slug\(p\)\)/);
  assert.doesNotMatch(template + script, /giscus|mailto|Reply by email/);
});

test("the script shows what readers type only as text, never as HTML", () => {
  assert.doesNotMatch(script, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(/);
  assert.match(script, /textContent: c\.name/);
  assert.match(script, /textContent: c\.text/);
});

test("the form has the trap field, the length limits, the public line, and no email field", () => {
  assert.match(script, /name: "website"/);
  assert.match(script, /MAX_NAME = 40/);
  assert.match(script, /MAX_TEXT = 1000/);
  assert.match(script, /Your name and comment will be public\./);
  const commentForm = script.slice(script.indexOf("function form("), script.indexOf("function demoSignup"));
  assert.ok(commentForm.length > 200);
  assert.doesNotMatch(commentForm, /email/i);
});

test("when the service is down the post carries on: a timeout and a quiet notice", () => {
  assert.match(script, /AbortSignal\.timeout\(WAIT\)/);
  assert.match(script, /WAIT = 5000/);
  assert.match(script, /Comments are not available right now\./);
});

test("demo mode is browser-only: it answers before any fetch is made", () => {
  const demoAt = script.indexOf("if (demo) {"), fetchAt = script.indexOf("await fetch(");
  assert.ok(demoAt > 0 && demoAt < fetchAt);
  assert.match(script, /new URLSearchParams\(location\.search\)\.has\("demo"\)/);
});

test("form controls are at least 44 px tall, and the hidden trap is off screen", () => {
  assert.match(template, /\.engage form button \{ min-height: 44px/);
  assert.match(template, /\.engage \.talk input\[name="name"\] \{ min-height: 44px/);
  assert.match(template, /\.engage \.trap \{ position: absolute; left: -9999px/);
});

test("the live sign-up uses the real Kit form and says the emails come through Kit", () => {
  const h = engageHtml(KIT_FORM_ID, "");
  assert.match(KIT_FORM_ID, /^\d+$/);
  assert.match(h, new RegExp(`app\\.kit\\.com/forms/${KIT_FORM_ID}/subscriptions`));
  assert.match(h, /Emails come through Kit\./);
});

test("the Kit form is sent in the background, falls back to a plain post, and shows Kit's answer only as text", () => {
  const k = script.slice(script.indexOf("function kit("), script.indexOf("async function show("));
  assert.ok(k.length > 200);
  assert.match(k, /Accept: "application\/json"/);
  assert.match(k, /AbortSignal\.timeout\(WAIT\)/);
  assert.match(k, /f\.submit\(\)/);
  assert.match(k, /check your inbox/);
  assert.match(k, /status\.textContent = out\.errors/);
  assert.doesNotMatch(k, /innerHTML/);
});
