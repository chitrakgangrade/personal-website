// Merged changes for the year, from GitHub. Each becomes [merged date, project key, 1 if it changed code else 0, lines of code added plus removed].
// A change counts as code when it touches any file outside docs/ and any file that isn't Markdown.
import { SourceError, dayOf } from "../util.mjs";
import { need } from "../notion.mjs";

const isNote = (f) => /^docs\//.test(f) || /\.mdx?$/i.test(f);

async function get(url, token, fetchFn) {
  const res = await fetchFn(url, { headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" } });
  if (!res.ok) throw new SourceError(`GitHub answered ${res.status}. Check STATS_GITHUB_TOKEN and that it can read the repos in scripts/stats-config.json.`);
  return res.json();
}

async function pages(url, token, fetchFn, stop = () => false) {
  const all = [];
  for (let page = 1; page < 100; page++) {
    const part = await get(`${url}${url.includes("?") ? "&" : "?"}per_page=100&page=${page}`, token, fetchFn);
    all.push(...part);
    if (part.length < 100 || stop(part)) break;
  }
  return all;
}

export default {
  name: "github",
  async read({ year, env, fetchFn, config }) {
    const [token] = need(env, "STATS_GITHUB_TOKEN");
    const rows = [];
    for (const [repo, key] of Object.entries(config.github.repos)) {
      const closed = await pages(`https://api.github.com/repos/${repo}/pulls?state=closed&sort=updated&direction=desc`, token, fetchFn, (part) => part.every((p) => p.updated_at < `${year}-01-01`));
      for (const pr of closed.filter((p) => p.merged_at && dayOf(p.merged_at).startsWith(`${year}-`))) {
        const files = await pages(`https://api.github.com/repos/${repo}/pulls/${pr.number}/files`, token, fetchFn);
        rows.push(row(dayOf(pr.merged_at), key, files, `${repo}#${pr.number}`));
      }
    }
    return fromRows(rows);
  },
};

export function row(date, key, files, id) {
  const code = files.filter((f) => !isNote(f.filename));
  return { id, row: [date, key, code.length ? 1 : 0, code.reduce((s, f) => s + (f.additions ?? 0) + (f.deletions ?? 0), 0)] };
}

// The same order every night, so a night with nothing new writes an identical file.
export function fromRows(rows) {
  const sorted = [...rows].sort((a, b) => a.row[0].localeCompare(b.row[0]) || a.id.localeCompare(b.id, "en", { numeric: true }));
  return { asOf: null, values: { prs: sorted.map((r) => r.row) } };
}
