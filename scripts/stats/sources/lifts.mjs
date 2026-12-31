// The top weight on each lift, from the notes of each session in the Workout Log in Notion.
// A note line reads "Leg Extension: warm-up 30kg x12; 45kg x12, x12 - up from 42.5kg". Only working sets count: a weight
// with its reps ("45kg x12" or "3x8 @ 100kg"), never a warm-up, never what comes after " - " or inside brackets (those name older bests).
// Only the date and the notes are requested. Only lifts already on the page change, and only their top weight, and only upward:
// the name, the starting weight, the unit and the "when" text stay as I wrote them.
import { SourceError } from "../util.mjs";
import { need, rows, dateOf } from "../notion.mjs";

const norm = (s) => s.toLowerCase().replace(/\([^)]*\)/g, " ").replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim();
// More than this times the weight on the page in one step is a misread, not a lift.
const JUMP = 1.5;

// The heaviest working set on one note line's sets, or 0.
export function topSet(sets) {
  let best = 0;
  // Brackets go first, whole: "(warm-up)" marks its set, anything else in brackets ("below 22.5kg best, Nov 14") is dropped.
  // On a plate-loaded machine the page counts the total: "80kg plates (118kg total)" is 118kg.
  const totals = sets.replace(/\d+(?:[.,]\d+)?\s*kg\s*plates\s*\((\d+(?:[.,]\d+)?)\s*kg\s*total\)/gi, "$1kg");
  const plain = totals.split(" - ")[0].replace(/\([^)]*\)/g, (b) => (/warm/i.test(b) ? " warm-up " : " ")).replace(/\(.*$/, " ");
  for (const part of plain.split(/[;,]/)) {
    if (/warm/i.test(part)) continue;
    // "45kg x12", or sets then weight: "3x8 @ 100kg".
    for (const m of part.matchAll(/(\d+(?:[.,]\d+)?)\s*kg\s*x\s*\d+|\d+\s*x\s*~?\d+\s*@\s*(\d+(?:[.,]\d+)?)\s*kg/gi)) best = Math.max(best, Number((m[1] ?? m[2]).replace(",", ".")));
  }
  return best;
}

// sessions: [[date, notes text]]. Returns the lifts block with top weights raised where a note shows more.
export function fromNotes(sessions, { year, config, yearBlock }) {
  if (!yearBlock?.lifts?.length) return { asOf: null, values: {} };
  const aliases = config.lifts?.aliases ?? {};
  const best = new Map();
  for (const [d, text] of sessions) {
    if (!d.startsWith(`${year}-`)) continue;
    for (const line of String(text).split(/\n|<br\s*\/?>/i)) {
      const at = line.indexOf(":");
      if (at < 1) continue;
      const name = norm(line.slice(0, at)), kg = topSet(line.slice(at + 1));
      if (kg > 0) best.set(name, Math.max(best.get(name) ?? 0, kg));
    }
  }
  const lifts = yearBlock.lifts.map((row) => {
    const names = [row[0], ...(aliases[row[0]] ?? [])].map(norm);
    const kg = Math.max(0, ...names.map((n) => best.get(n) ?? 0));
    if (kg <= row[2] || kg > row[2] * JUMP) return row;
    return [row[0], row[1], kg, ...row.slice(3)];
  });
  return { asOf: null, values: { lifts } };
}

export default {
  name: "lifts",
  async read({ year, env, fetchFn, config, yearBlock }) {
    const [token, db] = need(env, "NOTION_TOKEN", "NOTION_WORKOUT_DATABASE_ID");
    const c = config.lifts;
    if (!c) throw new SourceError("No lifts settings in scripts/stats-config.json.");
    const filter = { and: [{ property: c.dateColumn, date: { on_or_after: `${year}-01-01` } }, { property: c.dateColumn, date: { on_or_before: `${year}-12-31` } }] };
    const notes = (p) => (p.properties?.[c.notesColumn]?.rich_text ?? []).map((x) => x.plain_text).join("");
    const sessions = (await rows(token, db, [c.dateColumn, c.notesColumn], fetchFn, filter)).map((p) => [dateOf(p, c.dateColumn), notes(p)]);
    return fromNotes(sessions, { year, config, yearBlock });
  },
};
