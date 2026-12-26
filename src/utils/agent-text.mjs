// Plain-text and Markdown versions of the whole site, for AI assistants and for the "Copy for Claude" button.
// Built from the same files the tabs draw from (public/site/me.js and reading.js), so the text can't drift from the page.
// Only what those files and the published posts already say. Drafts never get here: the caller passes published posts only.
import { readFileSync } from "node:fs";
import vm from "node:vm";

/** The pieces of the page's own data files that the text uses. */
export function loadSiteData(root = new URL("../../", import.meta.url)) {
  const read = (f) => readFileSync(new URL(`public/site/${f}`, root), "utf8");
  const pick = "\n;({ ME, PHASES, WORKS, STATES, THINGS, HILLS, DIVE, BEFORE, AFTER, ATLAS, MEMORY, VISIT, BOOKS })";
  const data = vm.runInNewContext(read("me.js") + pick, {});
  const lists = vm.runInNewContext(read("reading.js") + "\n;({ TABLE, LAST })", {});
  return { ...data, ...lists };
}

export const TABS = [
  { key: "work", file: "working.md" },
  { key: "make", file: "tinkering.md" },
  { key: "walk", file: "travel.md" },
  { key: "read", file: "reading.md" },
];

const stars = (n) => `${n}/5`;
const clock = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const noComments = (s) => s.replace(/<!--[\s\S]*?-->/g, "").trim();

function header(me, extra = "") {
  return [`# ${me.name}`, "", `_${me.say}._`, "", ...me.about, "", me.position, extra].filter((x) => x !== undefined).join("\n");
}

function working(d) {
  const table = ([caption, heads, rows]) => ["", `${caption}: ${rows.map(([what, ...cells]) => `${what} ${cells.map((c, i) => `${c} in ${heads[i + 1]}`).join(", ")}`).join(". ")}.`];
  const asked = ([q, a, note]) => ["", [q, a].map(([head, rows]) => `${head}: ${rows.map(([k, v]) => `${k.toLowerCase()} ${v}`).join(", ")}.`).join(" ") + ` ${note}`];
  const groups = Object.entries(d.PHASES).flatMap(([state, [head, note]]) => ["", `## ${head}`, "", note, ...d.WORKS.filter((w) => w.state === state).flatMap((w) => ["", `### ${w.name} (${w.place}, ${w.since})`, "", w.line, ...w.what.flatMap((p) => ["", p]), ...(w.table ? table(w.table) : []), ...(w.ask ? asked(w.ask) : []), ...(w.after ? ["", w.after] : []), "", `My part: ${w.mine}`, ...(w.hard ? ["", `The hard part: ${w.hard}`] : []), "", `https://chitrakgangrade.github.io/personal-website/working/${w.slug}/`, ...(w.go ? [`${w.go[0]}: ${w.go[1]}`] : [])])]);
  return [header(d.ME.work), ...groups, ""].join("\n");
}

function tinkering(d) {
  const groups = Object.entries(d.STATES).flatMap(([state, [head, note]]) => ["", `## ${head}`, "", note, ...d.THINGS.filter((t) => t.state === state).flatMap((t) => ["", `### ${t.name} (${t.since})`, "", `${t.line} ${t.what}`, "", `Why: ${t.why}`, "", `What is wrong with it: ${t.wrong}`, "", `https://chitrakgangrade.github.io/personal-website/tinkering/${t.slug}/`])]);
  return [header(d.ME.make), ...groups, ""].join("\n");
}

function travel(d) {
  const me = d.ME.walk;
  const home = d.ATLAS.filter((a) => a[1] === "Home" || a[2] === 0).map((a) => a[0]);
  const rows = d.ATLAS.map((a) => {
    const [country, region, trips, first, last, cities, note, dived, climbed] = a;
    const when = first == null ? "years not noted" : first === last ? `${first}` : `${first}-${last}`;
    const count = trips ? `${trips} trip${trips === 1 ? "" : "s"}` : "home";
    const bits = [`${country} (${region}): ${count}, ${when}`, cities.length ? `places: ${cities.join(", ")}` : "", note && note !== "about" ? note : "", dived ? `dives: ${dived}` : "", climbed ? `climbs: ${climbed}` : ""];
    const mem = d.MEMORY[country];
    return `- ${bits.filter(Boolean).join(". ")}.${mem ? ` ${mem}` : ""}`;
  });
  const hills = d.HILLS.map((h) => `- ${h.name} (${h.where}): ${h.line}`);
  const dives = d.DIVE.map(([, place, where, line]) => `- ${place} (${where}): ${line}`);
  const [vh, vline, stops] = d.VISIT;
  const visit = stops.map(([when, name, line]) => `- ${when}: ${name}. ${line}`);
  return [
    header(me), "", `Home is ${home.join(" and ")}. Years only, past trips only.`, "",
    "## Countries", "", ...rows, "", "## Climbing, from sea level up", "", ...hills, "",
    `## ${d.BEFORE[0]}`, "", d.BEFORE[1], ...d.BEFORE[2], "", ...dives, "",
    `## ${vh}`, "", vline, "", ...visit, "",
  ].join("\n");
}

const bookLine = (b) => `${b[0]} by ${b[1]}, ${stars(b[9])}${b[5] ? `, read ${b[5]}` : ""}`;

/** Reading tab: the 5/5 books with why, and the full list in a second file. */
function reading(d, base) {
  const me = d.ME.read;
  const top = d.BOOKS.filter((b) => b[9] === 5);
  const now = d.TABLE[2].map(([t, by]) => `- ${t} by ${by}`);
  const last = d.LAST[1].map(([t, by, score]) => `- ${t} by ${by}, ${stars(score)}`);
  const picks = top.map((b) => `- **${bookLine(b)}.** ${b[7]} ${b[8]}`);
  const text = [
    header(me), "", `## ${d.TABLE[0]}`, "", d.TABLE[1], "", ...now, "", `## ${d.LAST[0]}`, "", ...last, "",
    `## Selection: the ${top.length} books I scored 5 out of 5`, "", ...picks, "",
    `All ${d.BOOKS.length} books I scored three or more, with the score of each, are in the full list: ${base}reading-all.md`, "",
  ].join("\n");
  return text;
}

/** Every scored book, one line each, best first. */
export function readingAll(d) {
  const sorted = [...d.BOOKS].sort((a, b) => b[9] - a[9]);
  return [`# Reading: every book I scored three or more (${d.BOOKS.length})`, "", ...sorted.map((b) => `- ${bookLine(b)}`), ""].join("\n");
}

const postFile = (p) => `posts/${p.id}.md`;

function postText(p, url) {
  const body = noComments(p.body ?? "");
  return [`# ${p.title}`, "", `${p.date}. ${p.description}`, "", `Online: ${url}`, "", body, ""].join("\n");
}

/**
 * Everything, as { file: text }. `base` is the absolute address of the text folder, ending in "/".
 * `posts` is published posts only: { id, title, date (text), description, body }.
 */
export function buildTexts(d, posts, { base, siteUrl, links }) {
  /** @type {Record<string, string>} */
  const files = {
    "working.md": working(d), "tinkering.md": tinkering(d), "travel.md": travel(d), "reading.md": reading(d, base),
    "reading-all.md": readingAll(d),
  };
  for (const p of posts) files[postFile(p)] = postText(p, `${siteUrl}blog/${p.id}/`);

  const writing = posts.map((p) => `- ${p.title} (${p.date}): ${p.description} ${base}${postFile(p)}`);
  const linkLines = links.map((l) => `- ${l.label}: ${l.url}`);
  const intro = [
    "# Chitrak Gangrade",
    "",
    "A product manager in Amsterdam. I work in tax, automate small jobs at home, travel for mountains and give every book a score.",
    "",
    `The website is ${siteUrl}. This is its text version: one file per tab, one per post.`,
    "",
    "## Files",
    "",
    `- Working: ${base}working.md`,
    `- Tinkering: ${base}tinkering.md`,
    `- Travel: ${base}travel.md`,
    `- Reading, my favourites: ${base}reading.md`,
    `- Reading, the full list: ${base}reading-all.md`,
    "",
    "## Writing",
    "",
    `Every post is listed on ${siteUrl}blog/`,
    "",
    ...writing,
    "",
    "## Elsewhere",
    "",
    ...linkLines,
    "",
  ].join("\n");
  files["index.txt"] = intro;

  // What "Copy for Claude" copies: the index and every tab, and the posts in full.
  const tabs = TABS.map((t) => files[t.file]);
  const all = [intro, ...tabs, ...posts.map((p) => files[postFile(p)])].join("\n---\n\n");
  files["all.txt"] = all;
  return files;
}

export const wordCount = (s) => s.split(/\s+/).filter(Boolean).length;
