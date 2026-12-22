// Turns rows from the Books database into the two reading lists on the site ("On the table now" and "Last read").
// Pure functions only, so they can be tested without Notion. Only these properties are ever read, never page bodies.

export const FIELDS = ["Title", "Author", "Rating", "Status", "Date Read", "My review", "Detailed review"];

const plain = (parts) => (parts || []).map((p) => p.plain_text).join("");

// Reads one property whatever its Notion type, and returns plain text (or "" when empty).
function text(prop) {
  if (!prop) return "";
  switch (prop.type) {
    case "title": return plain(prop.title);
    case "rich_text": return plain(prop.rich_text);
    case "select": return prop.select?.name ?? "";
    case "status": return prop.status?.name ?? "";
    case "number": return prop.number == null ? "" : String(prop.number);
    case "date": return prop.date?.start ?? "";
    default: return "";
  }
}

// Rating can be a number (4) or stars in a select ("⭐⭐⭐⭐"). Returns 1 to 5, or null when there is none.
function rating(prop) {
  const raw = text(prop);
  if (!raw) return null;
  const stars = [...raw].filter((c) => c === "⭐" || c === "★").length;
  const n = stars || Number(raw);
  return Number.isFinite(n) && n >= 1 && n <= 5 ? n : null;
}

export function readRow(page) {
  const p = page.properties || {};
  return {
    title: text(p["Title"]),
    author: text(p["Author"]),
    rating: rating(p["Rating"]),
    status: text(p["Status"]),
    dateRead: text(p["Date Read"]),
    review: text(p["My review"]),
    detailed: text(p["Detailed review"]),
  };
}

// Every book I'm reading now links somewhere: my Goodreads address if the map has one, otherwise a Goodreads search.
export function goodreadsUrl(book, links) {
  return links[book.title] || `https://www.goodreads.com/search?q=${encodeURIComponent(`${book.title} ${book.author}`.trim())}`;
}

export function buildLists(pages, { goodreads = {}, reviews = {} } = {}) {
  const books = pages.map(readRow).filter((b) => b.title);
  const table = books
    .filter((b) => b.status === "Currently Reading")
    .map((b) => [b.title, b.author, goodreadsUrl(b, goodreads)]);
  const read = books
    .filter((b) => b.status === "Read" && b.dateRead)
    .sort((a, b) => b.dateRead.localeCompare(a.dateRead))
    .slice(0, 2);
  const unlinked = [];
  const last = read.map((b) => {
    const link = b.detailed === "Published" ? reviews[b.title] : undefined;
    if (b.detailed === "Published" && !link) unlinked.push(b.title);
    const row = [b.title, b.author, b.rating];
    if (link) row.push(link);
    return row;
  });
  return { table, last, unlinked };
}

// Last look before writing: returns what looks private in the file (email addresses, phone-like numbers, web addresses
// other than Goodreads). The sync stops and writes nothing if this finds anything. This repo has no separate check to lean on.
export function privateFindings(code) {
  const found = [];
  if (/[\w.+-]+@[\w-]+\.[\w.-]+/.test(code)) found.push("an email address");
  if (/\+?\d[\d\s().-]{8,}\d/.test(code)) found.push("a phone-like number");
  for (const [url] of code.matchAll(/https?:\/\/[^"\s\\]+/g)) {
    if (!/^https:\/\/www\.goodreads\.com\//.test(url)) found.push(`a web address (${url})`);
  }
  return found;
}

// The file the page loads. The two headings are fixed here, the books come from the database.
export function renderFile({ table, last }) {
  return `// Written by scripts/sync-books.mjs from the Books list in Notion. Don't edit by hand: the next run overwrites it.
// What I'm reading now (title, author, Goodreads address), and the last books I finished (title, author, score out of five, address of my review if there is one).
const TABLE = ${JSON.stringify(["On the table now", table.length === 2 ? "I’m reading two books at once, which is one way to avoid finishing either." : "", table])};
const LAST = ${JSON.stringify(["Last read", last])};
`;
}
