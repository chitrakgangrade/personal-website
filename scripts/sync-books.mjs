// Reads the Books database in Notion and rewrites public/site/reading.js (the "On the table now" and "Last read" lists).
// Run: NOTION_TOKEN=... BOOKS_DATABASE_ID=... node scripts/sync-books.mjs
// On any failure it exits non-zero and writes nothing, so the site keeps the last good lists.
import { readFile, writeFile } from "node:fs/promises";
import { buildLists, renderFile, privateFindings } from "./books-lists.mjs";

const OUT = new URL("../public/site/reading.js", import.meta.url);
const json = async (name) => JSON.parse(await readFile(new URL(name, import.meta.url), "utf8"));

// Follows pagination until Notion says there are no more rows. Only database rows are requested, never page content.
// The stats job passes `filter` and `propertyIds`, so Notion only sends the columns it needs.
export async function fetchAll(token, databaseId, fetchFn = fetch, { filter, propertyIds = [] } = {}) {
  const pages = [];
  let cursor;
  const query = propertyIds.map((id) => `filter_properties=${encodeURIComponent(id)}`).join("&");
  do {
    const res = await fetchFn(`https://api.notion.com/v1/databases/${databaseId}/query${query ? `?${query}` : ""}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Notion-Version": "2022-06-28", "Content-Type": "application/json" },
      body: JSON.stringify({ page_size: 100, ...(filter ? { filter } : {}), ...(cursor ? { start_cursor: cursor } : {}) }),
    });
    if (!res.ok) throw new Error(`Notion answered ${res.status}. Check the token and that the Books list is shared with it.`);
    const body = await res.json();
    pages.push(...body.results);
    cursor = body.has_more ? body.next_cursor : undefined;
  } while (cursor);
  return pages;
}

async function main() {
  const token = process.env.NOTION_TOKEN;
  const db = process.env.BOOKS_DATABASE_ID;
  if (!token || !db) throw new Error("Set NOTION_TOKEN and BOOKS_DATABASE_ID. See the README.");
  const pages = await fetchAll(token, db);
  if (!pages.length) throw new Error("The Books list came back empty. Writing nothing.");
  const lists = buildLists(pages, { goodreads: await json("goodreads-links.json"), reviews: await json("review-links.json") });
  if (!lists.table.length && !lists.last.length) throw new Error("No books are reading or read. Writing nothing.");
  const code = renderFile(lists);
  const findings = privateFindings(code);
  if (findings.length) throw new Error(`The lists contain ${findings.join(", ")}. Writing nothing.`);
  await writeFile(OUT, code);
  for (const t of lists.unlinked) console.log(`Published review with no entry in scripts/review-links.json: ${t}`);
  console.log(`Reading now: ${lists.table.length}. Last read: ${lists.last.length}.`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}
