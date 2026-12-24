// Books finished and rated this year, from the Books list in Notion. Uses the same reader and column names as the reading lists.
import { fetchAll } from "../../sync-books.mjs";
import { readRow } from "../../books-lists.mjs";
import { MONTHS } from "../util.mjs";
import { need, columnIds } from "../notion.mjs";

const COLUMNS = ["Title", "Author", "Rating", "Status", "Date Read"];

export default {
  name: "books",
  async read({ year, env, fetchFn }) {
    const [token, db] = need(env, "NOTION_TOKEN", "BOOKS_DATABASE_ID");
    const propertyIds = await columnIds(token, db, COLUMNS, fetchFn);
    return fromPages(await fetchAll(token, db, fetchFn, { propertyIds }), year);
  },
};

export function fromPages(pages, year) {
  const books = pages.map(readRow)
    .filter((b) => b.title && b.status === "Read" && b.rating && b.dateRead.startsWith(`${year}-`))
    .sort((a, b) => a.dateRead.localeCompare(b.dateRead));
  return { asOf: null, values: { books: books.map((b) => [b.title, b.author, b.rating, MONTHS[+b.dateRead.slice(5, 7) - 1]]) } };
}
