// The email sign-up on every page: one shared form, sent in the background, never asking twice. Sign-ups are the site's main measure.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { signupHtml, subscribeLink, PLACES, KIT_FORM_ID, NOTE } from "../src/utils/signup.mjs";

const script = readFileSync("public/site/signup.js", "utf8");
const LAYOUTS = ["src/hours/hours.html", "src/pages/blog/index.astro", "src/pages/stats.astro", "src/hours/ThingPage.astro", "src/pages/changes.astro", "src/pages/amsterdam.astro"];

test("every place posts to the one Kit form, with an email field, the note and a unique id", () => {
  for (const place of Object.keys(PLACES)) {
    const h = signupHtml(place);
    assert.match(h, new RegExp(`action="https://app\\.kit\\.com/forms/${KIT_FORM_ID}/subscriptions" method="post"`), place);
    assert.match(h, /type="email" name="email_address"[^>]*required/, place);
    assert.ok(h.includes(NOTE), place);
    assert.match(h, new RegExp(`id="signup-${place}"`), place);
  }
  assert.match(signupHtml("footer", { id: "subscribe", foot: true }), /class="signup foot" id="subscribe"/);
  assert.equal(signupHtml("footer", { kit: "" }), "");
  assert.equal(signupHtml("nowhere"), "");
});

test("every layout loads the sign-up styles and script, has the header link and a footer sign-up", () => {
  for (const f of LAYOUTS) {
    const t = readFileSync(f, "utf8");
    assert.match(t, /site\/signup\.css/, f);
    assert.match(t, /site\/signup\.js/, f);
    assert.match(t, /SUBLINK|subscribeLink\(\)/, f);
    assert.match(t, /SIGNUP_FOOT|signupHtml\("footer"/, f);
  }
  assert.match(subscribeLink(), /href="#subscribe"[^>]*data-sub-link/);
});

test("the blog list asks right under its headline, the front page under the posts", () => {
  const blog = readFileSync("src/pages/blog/index.astro", "utf8");
  assert.ok(blog.indexOf("</h1>") < blog.indexOf('signupHtml("blog"'));
  assert.match(readFileSync("src/hours/hours.html", "utf8"), /<ul class="posts" id="posts"><\/ul>\{\{SIGNUP_HOME\}\}/);
});

test("the form goes in the background, falls back to a plain post, and shows Kit's answer only as text", () => {
  assert.match(script, /Accept: "application\/json"/);
  assert.match(script, /AbortSignal\.timeout\(WAIT\)/);
  assert.match(script, /f\.submit\(\)/);
  assert.match(script, /open the email from me and tap the link/);
  assert.match(script, /status\.textContent = out\.errors/);
  assert.doesNotMatch(script, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(/);
});

test("after a sign-up the browser remembers it: forms say thank you and the header link hides", () => {
  assert.match(script, /localStorage\.setItem\(KEY, "1"\)/);
  assert.match(script, /if \(signedUp\(\)\) \{ thank\(box/);
  assert.match(script, /if \(signedUp\(\)\) \{ a\.hidden = true/);
  assert.match(script, /referrer/);
});
