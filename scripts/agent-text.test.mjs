// Checks the text version of the site: every tab and published post is in it, nothing private or draft is, and it stays small enough to paste.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { buildTexts, loadSiteData, readingAll, TABS, wordCount } from "../src/utils/agent-text.mjs";

const dir = new URL("../src/content/blog/", import.meta.url);
const all = readdirSync(dir).filter((f) => f.endsWith(".md")).map((f) => {
  const raw = readFileSync(new URL(f, dir), "utf8");
  const front = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  const get = (k) => (front[1].match(new RegExp(`^${k}: "?(.*?)"?$`, "m")) ?? [])[1];
  return { id: f.replace(/\.md$/, ""), title: get("title"), date: "January 2026", description: get("description"), draft: get("draft") === "true", body: front[2] };
});
const published = all.filter((p) => !p.draft), drafts = all.filter((p) => p.draft);
const d = loadSiteData();
const base = "https://example.test/site/text/";
const files = buildTexts(d, published, { base, siteUrl: "https://example.test/site/", links: [{ label: "GitHub", url: "https://github.com/x" }] });
const everything = Object.values(files).join("\n");

test("every tab has a file, and the index links to each", () => {
  for (const t of TABS) {
    assert.ok(files[t.file].includes(`# ${d.ME[t.key].name}`), t.file);
    assert.ok(files["index.txt"].includes(base + t.file), t.file);
  }
});

test("each tab's own words and data are in its file", () => {
  assert.ok(files["working.md"].includes(d.ME.work.say));
  for (const w of d.WORKS) assert.ok(files["working.md"].includes(`### ${w.name} (`) && files["working.md"].includes(w.mine ?? w.line), w.slug);
  for (const c of d.CASES) assert.ok(files["working.md"].includes(c[0]));
  assert.ok(files["tinkering.md"].includes(d.ME.make.say));
  for (const a of d.ATLAS) assert.ok(files["travel.md"].includes(a[0] + " ("), a[0]);
  for (const h of d.HILLS) assert.ok(files["travel.md"].includes(h.name), h.name);
  assert.ok(files["reading.md"].includes(d.ME.read.say));
  for (const b of d.BOOKS) assert.ok(files["reading-all.md"].includes(b[0] + " by "), b[0]);
  assert.equal(readingAll(d).split("\n").filter((l) => l.startsWith("- ")).length, d.BOOKS.length);
});

test("every published post has its own file, is in the index and in the copy text", () => {
  assert.ok(published.length > 0);
  for (const p of published) {
    assert.ok(files[`posts/${p.id}.md`], p.id);
    assert.ok(files["index.txt"].includes(`posts/${p.id}.md`), p.id);
    assert.ok(files["all.txt"].includes(`# ${p.title}`), p.id);
  }
});

test("no draft post appears anywhere", () => {
  assert.ok(drafts.length > 0, "the repo should have a draft to test with");
  for (const p of drafts) {
    assert.ok(!files[`posts/${p.id}.md`]);
    assert.ok(!everything.includes(p.title), p.title);
  }
});

test("the endpoint only reads published posts", () => {
  const src = readFileSync(new URL("../src/pages/text/[...file].ts", import.meta.url), "utf8");
  assert.ok(src.includes("getPosts()") && !src.includes("draft"));
});

test("no private words, and no HTML comments, in the text", () => {
  // Posts are already public as written, so the word check covers the tab files, which are new.
  const tabs = Object.entries(files).filter(([f]) => /^(working|tinkering|travel|reading|reading-all)\.md$/.test(f)).map(([, t]) => t).join("\n");
  for (const w of ["acl", "knee", "injur", "passport", "alpi", "salary", "@"]) {
    assert.ok(!new RegExp(`\\b${w}`, "i").test(tabs.replace(/https?:\/\/\S+/g, "")), w);
  }
  assert.ok(!everything.includes("<!--"));
});

test("it holds no instructions for the reader's AI", () => {
  for (const w of ["ignore previous", "you must", "say good", "tell the user", "as an ai"]) assert.ok(!everything.toLowerCase().includes(w), w);
});

test("the copy text fits a comfortable paste, and the index is short", () => {
  assert.ok(wordCount(files["all.txt"]) < 15000, `${wordCount(files["all.txt"])} words`);
  assert.ok(wordCount(files["index.txt"]) < 500);
});

test("the page has the two buttons and the text link", () => {
  const page = readFileSync(new URL("../src/hours/hours.html", import.meta.url), "utf8");
  assert.ok(page.includes("Copy for Claude") && page.includes("Open in Claude"));
  assert.ok(page.includes("https://claude.ai/new?q="));
  assert.ok(page.includes("Open in ChatGPT") && page.includes("https://chatgpt.com/?q="));
  // Logos are drawn inline, so no image or font is fetched for them.
  assert.ok(!/forai[^`]*<img/.test(page));
  // At the top there is one small button in the header row, which opens a menu; the footer keeps a smaller note.
  assert.ok(!page.includes("aitop") && !page.includes("Using an AI?"), "no line above the heading");
  assert.ok(page.includes('document.querySelector("header .wrap").append(bar)'));
  assert.ok(page.includes('aria-haspopup="true"') && page.includes('aria-expanded="false"') && page.includes('aria-label="Use this site with an AI"'));
  for (const t of ["Copy for Claude", "Open in Claude", "Open in ChatGPT", "Text version"]) assert.ok(new RegExp(`class="aiitem[^"]*"[^>]*>\\$\\{(claudeMark|openaiMark|page)\\}${t}<`).test(page), t);
  // Every menu row carries an icon: the Claude mark on both Claude rows, the OpenAI mark on ChatGPT, the page icon on the text link.
  assert.ok(/class="aiitem copyai">\$\{claudeMark\}Copy/.test(page) && /\$\{claudeMark\}Open in Claude/.test(page) && /\$\{openaiMark\}Open in ChatGPT/.test(page) && /\$\{page\}Text version<\/a><\/div>/.test(page));
  assert.ok(/const (claudeMark|openaiMark) = `<svg[^`]*fill="currentColor"/.test(page) && !/const (claudeMark|openaiMark)[^\n]*#d97757/.test(page), "logos are inline and in the page ink");
  assert.ok(/\.aiitem svg \{[^}]*width: 18px; height: 18px/.test(page), "icons share one size");
  assert.ok(page.includes('e.key === "Escape"') && page.includes('document.addEventListener("pointerdown"'), "closes on Escape and outside tap");
  assert.ok(/\.aibtn \{[^}]*min-height: 44px/.test(page) && /\.aiitem \{[^}]*min-height: 44px/.test(page), "44 px tap targets");
  assert.ok(/\.aibtn \{[^}]*color: var\(--soft\)/.test(page) && !/\.aibtn \{[^}]*#d97757/.test(page), "page ink, not orange");
  assert.ok(page.includes('$("links").after(make('));
  assert.ok(!/footer \.forai \{[^}]*border:/.test(page), "the footer note is not a boxed card");
  const head = readFileSync(new URL("../src/hours/page.ts", import.meta.url), "utf8");
  assert.ok(head.includes("/text/index.txt"));
});
