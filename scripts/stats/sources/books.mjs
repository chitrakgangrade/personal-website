// Books finished and rated this year, from the Books list in Notion. Uses the same reader and column names as the reading lists.
import { fetchAll } from "../../sync-books.mjs";
import { readRow } from "../../books-lists.mjs";
import { MONTHS } from "../util.mjs";
import { need, columnIds } from "../notion.mjs";

const COLUMNS = ["Title", "Author", "Rating", "Status", "Date Read"];

export default {
  name: "books",
  async read({ year, env, fetchFn, yearBlock }) {
    const [token, db] = need(env, "NOTION_TOKEN", "BOOKS_DATABASE_ID");
    const propertyIds = await columnIds(token, db, COLUMNS, fetchFn);
    return fromPages(await fetchAll(token, db, fetchFn, { propertyIds }), year, yearBlock);
  },
};

export function fromPages(pages, year, yearBlock) {
  const books = pages.map(readRow)
    .filter((b) => b.title && b.status === "Read" && b.rating && b.dateRead.startsWith(`${year}-`))
    .sort((a, b) => a.dateRead.localeCompare(b.dateRead));
  // A series tag such as "(Lonesome Dove, #1)" is left off. A book already on the page keeps its title and author as I wrote them.
  const kept = yearBlock?.books ?? [];
  const clean = (t) => t.replace(/\s*\([^)]*#\s*\d+(\.\d+)?\)\s*$/, "").trim();
  const same = (a, b) => a.toLowerCase().replace(/[^a-z0-9]/g, "") === b.toLowerCase().replace(/[^a-z0-9]/g, "");
  return { asOf: null, values: { books: books.map((b) => {
    const title = clean(b.title), mine = kept.find((k) => same(k[0], title));
    return [mine ? mine[0] : title, mine ? mine[1] : b.author, b.rating, MONTHS[+b.dateRead.slice(5, 7) - 1]];
  }) } };
}
