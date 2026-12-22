// Tests for the reading lists: what counts as reading now, what counts as last read, and that nothing fails quietly.
import test from "node:test";
import assert from "node:assert/strict";
import { buildLists, renderFile, readRow, privateFindings } from "./books-lists.mjs";
import { fetchAll } from "./sync-books.mjs";

const t = (s) => [{ plain_text: s }];
const page = (title, { author = "A. Writer", rating, status, date, review, detailed } = {}) => ({
  properties: {
    Title: { type: "title", title: t(title) },
    Author: { type: "rich_text", rich_text: t(author) },
    Rating: rating == null ? { type: "number", number: null } : typeof rating === "number" ? { type: "number", number: rating } : { type: "select", select: { name: rating } },
    Status: { type: "select", select: status ? { name: status } : null },
    "Date Read": { type: "date", date: date ? { start: date } : null },
    "My review": { type: "rich_text", rich_text: review ? t(review) : [] },
    "Detailed review": { type: "select", select: detailed ? { name: detailed } : null },
  },
});

test("reading now follows Status, and moves when Status changes", () => {
  const a = buildLists([page("One", { status: "Currently Reading" }), page("Two", { status: "To-Read" })]);
  assert.deepEqual(a.table.map((r) => r[0]), ["One"]);
  const b = buildLists([page("One", { status: "Read", date: "2026-12-01" }), page("Two", { status: "Currently Reading" })]);
  assert.deepEqual(b.table.map((r) => r[0]), ["Two"]);
});

test("every book being read has a Goodreads link, mapped or a search", () => {
  const { table } = buildLists(
    [page("Mapped", { status: "Currently Reading" }), page("New One", { author: "Some Body", status: "Currently Reading" })],
    { goodreads: { Mapped: "https://www.goodreads.com/book/show/1" } },
  );
  assert.equal(table[0][2], "https://www.goodreads.com/book/show/1");
  assert.equal(table[1][2], "https://www.goodreads.com/search?q=New%20One%20Some%20Body");
});

test("last read is the two newest finished books, with ratings and no placeholder", () => {
  const { last } = buildLists([
    page("Old", { status: "Read", date: "2026-01-01", rating: 3 }),
    page("Newest", { status: "Read", date: "2026-12-05", rating: "⭐⭐⭐⭐" }),
    page("Middle", { status: "Read", date: "2026-11-20" }),
    page("Not finished", { status: "Currently Reading", date: "2026-12-20" }),
  ]);
  assert.deepEqual(last, [["Newest", "A. Writer", 4], ["Middle", "A. Writer", null]]);
});

test("a published review links through the map; one without an entry is reported", () => {
  const rows = [
    page("Linked", { status: "Read", date: "2026-12-05", rating: 5, detailed: "Published" }),
    page("Unmapped", { status: "Read", date: "2026-11-05", rating: 5, detailed: "Published" }),
    page("Draft", { status: "Read", date: "2026-10-05", rating: 5, detailed: "Draft ready for Chitrak" }),
  ];
  const { last, unlinked } = buildLists(rows.slice(0, 2), { reviews: { Linked: "linked-review" } });
  assert.equal(last[0][3], "linked-review");
  assert.equal(last[1].length, 3);
  assert.deepEqual(unlinked, ["Unmapped"]);
  assert.equal(buildLists([rows[2]], { reviews: { Draft: "x" } }).last[0].length, 3);
});

test("the review text and notes never reach the output", () => {
  const rows = [page("Book", { status: "Currently Reading", review: "SECRET-WORDS" })];
  assert.equal(readRow(rows[0]).review, "SECRET-WORDS");
  assert.ok(!renderFile(buildLists(rows)).includes("SECRET-WORDS"));
});

test("the file defines TABLE and LAST", () => {
  const code = renderFile(buildLists([page("Book", { status: "Currently Reading" })]));
  const { TABLE, LAST } = new Function(`${code}; return { TABLE, LAST };`)();
  assert.equal(TABLE[0], "On the table now");
  assert.equal(LAST[0], "Last read");
  assert.equal(TABLE[1], "");
});

test("the private check catches an email, a phone number or a stray link, and passes normal lists", () => {
  const ok = renderFile(buildLists([page("Book", { status: "Currently Reading" })]));
  assert.deepEqual(privateFindings(ok), []);
  assert.equal(privateFindings(ok.replace("Book", "me@example.com")).length, 1);
  assert.equal(privateFindings(ok.replace("Book", "+31 6 1234 5678")).length, 1);
  assert.equal(privateFindings(ok.replace("Book", "https://example.org/x")).length, 1);
});

test("a last-read book with no rating shows no score on the page", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../src/hours/hours.html", import.meta.url), "utf8");
  assert.ok(html.includes("${score ? `, ${score} out of 5` : \"\"}"));
});

test("fetchAll follows pagination past 100 rows", async () => {
  const calls = [];
  const fake = async (url, opts) => {
    const body = JSON.parse(opts.body);
    calls.push(body);
    const start = body.start_cursor ? Number(body.start_cursor) : 0;
    const results = Array.from({ length: Math.min(100, 250 - start) }, (_, i) => ({ id: start + i }));
    const next = start + results.length;
    return { ok: true, json: async () => ({ results, has_more: next < 250, next_cursor: String(next) }) };
  };
  const pages = await fetchAll("token", "db", fake);
  assert.equal(pages.length, 250);
  assert.equal(calls.length, 3);
  assert.ok(calls.every((c) => !("block_id" in c)));
});

test("a Notion error stops the run instead of returning nothing", async () => {
  await assert.rejects(fetchAll("bad", "db", async () => ({ ok: false, status: 401 })), /401/);
});
