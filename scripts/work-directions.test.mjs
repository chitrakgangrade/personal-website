// Checks the three-preview page: noindex, no outside fetches, only allowed links, only allowed numbers, and the shapes the previews rely on.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const html = readFileSync(new URL("../public/work-directions/index.html", import.meta.url), "utf8");
const text = html.replace(/<style[\s\S]*?<\/style>/g, "").replace(/<script[\s\S]*?<\/script>/g, "");

test("page is noindex and not linked from the site", () => {
  assert.match(html, /<meta name="robots" content="noindex">/);
  for (const f of readdirSync(new URL("../public/site/", import.meta.url)).filter((n) => /\.(html|js)$/.test(n))) {
    assert.ok(!readFileSync(new URL("../public/site/" + f, import.meta.url), "utf8").includes("work-directions"), f);
  }
});

test("only the allowed links, all opening in a new tab", () => {
  const hrefs = [...html.matchAll(/<a href="([^"]+)"([^>]*)>/g)];
  const allowed = new Set([
    "https://docs.stripe.com/tax/custom",
    "https://docs.stripe.com/tax/use-stripe-to-register",
    "https://web.dev/case-studies/flipkart",
    "https://linkedin.com/in/chitrak-gangrade",
  ]);
  assert.ok(hrefs.length >= 8);
  for (const [, href, rest] of hrefs) {
    assert.ok(allowed.has(href), href);
    assert.match(rest, /target="_blank" rel="noopener"/);
  }
});

test("Flipkart's link is labelled as the product's case study", () => {
  assert.match(html, /Google's case study of the product<\/a>/);
  assert.ok(!/tripled|70%/.test(html));
});

test("no outside fetches and no dependencies", () => {
  assert.ok(!/fetch\(|XMLHttpRequest|<script src|https?:\/\/[^"' ]*\.(js|css)/.test(html));
});

test("every number in the words is on the allowed list", () => {
  const nums = new Set(["0", "1", "2", "3", "4", "5", "6", "7", "9", "10", "11", "12", "13", "14", "15", "16", "18", "20", "45", "50", "189", "500", "2016", "2017", "2018", "2022", "2025", "2026"]);
  const body = text.slice(text.indexOf("<body")).replace(/<[^>]+>/g, " ");
  for (const n of body.match(/\d+/g)) assert.ok(nums.has(n), "unexpected number " + n);
});

test("nothing from the keep-out list", () => {
  for (const w of [/recruiter/i, /employer/i, /revenue/i, /salary/i, /\bpay\b/i, /first (commercial )?PWA/i, /EssentiallySports/i, /looking for/i, /left\b/i]) {
    assert.ok(!w.test(text), String(w));
  }
});

test("each preview ends with the same plain list", () => {
  assert.equal((html.match(/class="plain-slot"/g) || []).length, 3);
  assert.match(html, /<template id="plain">[\s\S]*Flipkart Lite[\s\S]*LinkedIn/);
});

test("preview 3 has five stops, no month-level dates", () => {
  const line = html.match(/<ol class="line"[\s\S]*?<\/ol>/)[0];
  assert.equal((line.match(/<li class="stop"/g) || []).length, 5);
  assert.ok(!/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/.test(line));
  const order = ["IIT Madras", "Flipkart", "Booking.com<", "Stripe", "Booking.com, tax"].map((s) => line.indexOf(s));
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
});

test("preview 2 has ten large dots with one dark", () => {
  assert.match(html, /for \(let i = 0; i < 10; i\+\+\)/);
  assert.match(html, /DARK = 6/);
  assert.match(html, /"<i><\/i>"\.repeat\(500\)/);
});

test("tap targets are at least 44px", () => {
  assert.match(html, /\.sw button \{ flex:1; min-height:44px/);
  assert.match(html, /\.steps button \{ min-height:44px/);
  assert.match(html, /\.btn \{ min-height:44px/);
  assert.match(html, /input\[type=range\] \{ width:100%; height:44px/);
});

test("motion is switched off for reduced-motion users", () => {
  assert.match(html, /prefers-reduced-motion:reduce/);
});
