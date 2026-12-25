// Tests the comments service with an in-memory store and a fake mailer: no network, no real keys.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { createService, deleteToken, visitorKey } from "../comments-api/lib/handlers.js";
import { checkComment, hasLink } from "../comments-api/lib/rules.js";

const ORIGIN = "https://chitrakgangrade.github.io";
const posts = JSON.parse(readFileSync("comments-api/posts.json", "utf8"));
const words = JSON.parse(readFileSync("comments-api/blocked-words.json", "utf8"));
const SLUG = Object.keys(posts)[0];

function fakeStore() {
  const lists = new Map(), counts = new Map(), claims = new Set();
  return {
    lists, counts, claims,
    async list(s) { return [...(lists.get(s) || [])]; },
    async add(s, c) { lists.set(s, [...(lists.get(s) || []), c]); },
    async remove(s, id) { const a = lists.get(s) || []; const b = a.filter((c) => c.id !== id); lists.set(s, b); return a.length !== b.length; },
    async count(k) { counts.set(k, (counts.get(k) || 0) + 1); return counts.get(k); },
    async claim(k) { if (claims.has(k)) return false; claims.add(k); return true; },
  };
}

function setup(over = {}) {
  const store = fakeStore(), mails = [];
  let n = 0, time = new Date("2026-12-24T10:00:00Z");
  const env = { COMMENTS_ON: "1", DELETE_SECRET: "test-secret-not-real", ...over };
  const handle = createService({ store, sendMail: async (m) => { if (over.mailFails) throw new Error("boom"); mails.push(m); }, env, posts, words, now: () => time, id: () => `id${++n}` });
  const send = (body, ip = "203.0.113.5", headers = {}) => handle("comments", { method: "POST", headers: { origin: ORIGIN, "x-forwarded-for": ip, host: "api.test", ...headers }, query: {}, body });
  const get = (post = SLUG) => handle("comments", { method: "GET", headers: { origin: ORIGIN }, query: { post }, body: undefined });
  return { store, mails, handle, send, get, tick: (s) => { time = new Date(time.getTime() + s * 1000); }, env };
}
const good = { post: SLUG, name: "Asha", text: "Loved this one.", website: "" };
const bodyOf = (r) => JSON.parse(r.body);

test("a comment appears in the list straight away, and the email has name, text, post and a delete link", async () => {
  const t = setup();
  const r = await t.send(good);
  assert.equal(r.status, 200);
  const list = bodyOf(await t.get()).comments;
  assert.deepEqual(list.map((c) => [c.name, c.text]), [["Asha", "Loved this one."]]);
  assert.equal("id" in list[0], false, "ids stay private");
  assert.equal(t.mails.length, 1);
  assert.equal(t.mails[0].subject, `New comment on ${posts[SLUG]}`);
  assert.match(t.mails[0].text, /Asha wrote:[\s\S]*Loved this one\.[\s\S]*Post: https:\/\/chitrakgangrade\.github\.io\/personal-website\/blog\/.+\/[\s\S]*Delete it: https:\/\/api\.test\/api\/delete\?post=/);
});

test("the delete link only shows a button until the button is pressed", async () => {
  const t = setup();
  await t.send(good);
  const url = new URL(t.mails[0].text.match(/Delete it: (\S+)/)[1]);
  const query = Object.fromEntries(url.searchParams);
  const shown = await t.handle("delete", { method: "GET", headers: {}, query, body: undefined });
  assert.match(shown.body, /Delete this comment<\/button>/);
  assert.equal(bodyOf(await t.get()).comments.length, 1, "opening the link deletes nothing");
  const done = await t.handle("delete", { method: "POST", headers: {}, query, body: undefined });
  assert.match(done.body, /Deleted/);
  assert.equal(bodyOf(await t.get()).comments.length, 0);
});

test("a wrong or missing delete token deletes nothing", async () => {
  const t = setup();
  await t.send(good);
  for (const token of ["", "abc", deleteToken("another-secret", SLUG, "id1")]) {
    const r = await t.handle("delete", { method: "POST", headers: {}, query: { post: SLUG, id: "id1", token }, body: undefined });
    assert.equal(r.status, 403);
  }
  assert.equal(bodyOf(await t.get()).comments.length, 1);
});

test("empty, too long, or link-carrying comments are refused and nothing is stored", async () => {
  const t = setup();
  const bad = [
    { ...good, name: "  " }, { ...good, text: "" }, { ...good, name: "x".repeat(41) }, { ...good, text: "y".repeat(1001) },
    { ...good, text: "see https://example.org" }, { ...good, text: "visit www.example" }, { ...good, text: "shop at deals.com today" }, { ...good, name: "bob.io" },
    { ...good, text: "Buy CASINO chips" },
  ];
  for (const b of bad) { const r = await t.send(b, `198.51.100.${Math.random()}`); assert.ok(r.status === 400, JSON.stringify(b).slice(0, 60)); assert.equal(bodyOf(r).ok, false); }
  assert.equal(t.store.lists.size, 0);
  assert.equal(t.mails.length, 0);
  assert.equal(bodyOf(await t.send({ ...good, text: "a".repeat(1000) }, "192.0.2.1")).ok, true, "exactly 1000 is allowed");
});

test("a filled trap field stores nothing and sends nothing, but looks like success", async () => {
  const t = setup();
  const r = await t.send({ ...good, website: "http://spam" });
  assert.equal(r.status, 200);
  assert.equal(bodyOf(r).ok, true);
  assert.equal(t.store.lists.size, 0);
  assert.equal(t.mails.length, 0);
});

test("a 4th comment from one visitor in an hour is refused, and so is one within 20 seconds", async () => {
  const t = setup();
  assert.equal((await t.send(good)).status, 200);
  assert.equal((await t.send(good)).status, 429, "too soon after the first");
  t.store.claims.clear(); // the 20 second window passing
  assert.equal((await t.send(good)).status, 200);
  t.store.claims.clear();
  assert.equal((await t.send(good)).status, 200);
  t.store.claims.clear();
  const fourth = await t.send(good);
  assert.equal(fourth.status, 429);
  assert.equal(bodyOf(await t.get()).comments.length, 3);
  assert.equal((await t.send(good, "203.0.113.99")).status, 200, "another visitor is not affected");
});

test("no raw IP address appears in any stored key or value", async () => {
  const t = setup();
  await t.send(good, "203.0.113.5");
  const all = JSON.stringify([...t.store.counts.keys(), ...t.store.claims, [...t.store.lists.values()]]);
  assert.doesNotMatch(all, /203\.0\.113/);
  assert.notEqual(visitorKey("203.0.113.5", "s", new Date("2026-12-24T01:00:00Z")), visitorKey("203.0.113.5", "s", new Date("2026-12-25T01:00:00Z")), "the key changes daily");
});

test("script and HTML typed in a comment are stored as typed, never changed into markup by the service", async () => {
  const t = setup();
  await t.send({ ...good, name: "<b>x</b>", text: "<script>alert(1)</script>" });
  const c = bodyOf(await t.get()).comments[0];
  assert.equal(c.text, "<script>alert(1)</script>");
  assert.doesNotMatch(t.mails[0].text, /<html|<body/i);
  const page = await t.handle("delete", { method: "GET", headers: {}, query: { post: SLUG, id: "id1", token: deleteToken(t.env.DELETE_SECRET, SLUG, "id1") }, body: undefined });
  assert.doesNotMatch(page.body, /<script>alert/);
});

test("with COMMENTS_ON not 1 the list is empty and off, and posting is refused", async () => {
  for (const v of ["0", undefined, ""]) {
    const t = setup({ COMMENTS_ON: v });
    const g = bodyOf(await t.get());
    assert.deepEqual([g.off, g.comments], [true, []]);
    assert.equal((await t.send(good)).status, 503);
    assert.equal(t.store.lists.size, 0);
  }
});

test("other websites can't post, and only this site gets CORS permission", async () => {
  const t = setup();
  assert.equal((await t.send(good, "203.0.113.5", { origin: "https://evil.example" })).status, 403);
  assert.equal((await t.send(good, "203.0.113.5", { origin: undefined })).status, 403);
  const ok = await t.send(good);
  assert.equal(ok.headers["Access-Control-Allow-Origin"], ORIGIN);
  const other = await t.handle("comments", { method: "GET", headers: { origin: "https://evil.example" }, query: { post: SLUG } });
  assert.equal(other.headers["Access-Control-Allow-Origin"], undefined);
});

test("an unknown post is refused", async () => {
  const t = setup();
  assert.equal((await t.send({ ...good, post: "not-a-post" })).status, 400);
  assert.equal((await t.get("not-a-post")).status, 404);
});

test("if the email fails the comment stays, and the failure message holds no visitor detail", async () => {
  const t = setup({ mailFails: true });
  const logged = [], orig = console.error;
  console.error = (...a) => logged.push(a.join(" "));
  try { assert.equal((await t.send(good)).status, 200); } finally { console.error = orig; }
  assert.equal(bodyOf(await t.get()).comments.length, 1);
  assert.doesNotMatch(logged.join(), /203\.0\.113/);
});

test("if storage is down the answer is a short message, not a crash", async () => {
  const t = setup();
  const broken = createService({ store: { list: async () => { throw new Error("down"); }, claim: async () => { throw new Error("down"); } }, sendMail: async () => {}, env: t.env, posts, words });
  const orig = console.error; console.error = () => {};
  try {
    const r = await broken("comments", { method: "GET", headers: { origin: ORIGIN }, query: { post: SLUG } });
    assert.equal(r.status, 500);
    assert.match(bodyOf(r).error, /not available/);
  } finally { console.error = orig; }
});

test("link detection catches the usual disguises but not normal sentences", () => {
  for (const s of ["http://a", "HTTPS://A", "www.a", "a.com", "x.io/y"]) assert.ok(hasLink(s), s);
  for (const s of ["Nice post. Come again.", "I read it at 3.30 pm", "Fine. In the end it worked."]) assert.equal(hasLink(s), false, s);
  assert.equal(checkComment({ name: "A", text: "fine" }, words).ok, true);
});

test("the known-posts list matches the published posts, so a new post can take comments", () => {
  const published = readdirSync("src/content/blog").filter((f) => f.endsWith(".md")).map((f) => [f.replace(/\.md$/, ""), readFileSync(`src/content/blog/${f}`, "utf8")])
    .filter(([, src]) => /^draft:\s*false/m.test(src)).map(([slug, src]) => [slug, src.match(/^title:\s*"(.*)"\s*$/m)[1]]);
  assert.deepEqual(Object.entries(posts).sort(), published.sort());
});
