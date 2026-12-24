// Reads some columns of a Notion database for the stats job. Only the named columns are requested, so anything else in the row never leaves Notion.
import { fetchAll } from "../sync-books.mjs";
import { SourceError } from "./util.mjs";

export function need(env, ...names) {
  const missing = names.filter((n) => !env[n]);
  if (missing.length) throw new SourceError(`Not set up yet: ${missing.join(", ")}. See the README.`);
  return names.map((n) => env[n]);
}

// Notion wants column ids, not names, for filter_properties. The database's own description holds them and holds no row data.
export async function columnIds(token, databaseId, names, fetchFn) {
  const res = await fetchFn(`https://api.notion.com/v1/databases/${databaseId}`, { headers: { Authorization: `Bearer ${token}`, "Notion-Version": "2022-06-28" } });
  if (!res.ok) throw new SourceError(`Notion answered ${res.status}. Check the token and that the list is shared with it.`);
  const props = (await res.json()).properties ?? {};
  return names.map((n) => {
    if (!props[n]?.id) throw new SourceError(`A Notion list has no column called "${n}". Check scripts/stats-config.json.`);
    return props[n].id;
  });
}

// Rows of one list, with only `columns` filled in. `filter` is a normal Notion filter.
export async function rows(token, databaseId, columns, fetchFn, filter) {
  const propertyIds = await columnIds(token, databaseId, columns, fetchFn);
  return fetchAll(token, databaseId, fetchFn, { filter, propertyIds });
}

export const dateOf = (page, column) => page.properties?.[column]?.date?.start?.slice(0, 10) ?? "";
export const textOf = (page, column) => {
  const p = page.properties?.[column];
  const parts = p?.title ?? p?.rich_text;
  if (parts) return parts.map((x) => x.plain_text).join("");
  return p?.select?.name ?? p?.multi_select?.[0]?.name ?? "";
};
