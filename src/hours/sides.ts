// The four sides of the site, read from public/site/me.js so the words live in one place.
import { readFileSync } from "node:fs";
import { join } from "node:path";

export interface Side { face: string; slug: string; name: string; say: string; about: string[] }

/** One thing I have made. "where" is the heading and note of the group it is in. */
export interface Thing { slug: string; name: string; state: string; since: string; line: string; what: string; why: string; wrong: string; show: string; card?: [string, string]; go?: [string, string]; post?: [string, string]; where: [string, string, string] }

/** One product I have worked on. "where" is the heading and note of the group it is in. "to" means the row goes somewhere else and has no page. */
export interface Work { slug: string; name: string; state: string; place: string; since: string; line: string; what: string[]; show?: string; after?: string; mine: string; hard?: string; stake?: string; go?: [string, string]; to?: string; where: [string, string] }

const read = (what: string) => new Function(`${readFileSync(join(process.cwd(), "public/site/me.js"), "utf8")}\nreturn ${what};`)();

export function things(): Thing[] {
  const { THINGS, STATES } = read("{ THINGS, STATES }") as { THINGS: Omit<Thing, "where">[]; STATES: Record<string, [string, string, string]> };
  return THINGS.map((t) => ({ ...t, where: STATES[t.state] }));
}

export function works(): Work[] {
  const { WORKS, PHASES } = read("{ WORKS, PHASES }") as { WORKS: Omit<Work, "where">[]; PHASES: Record<string, [string, string]> };
  return WORKS.filter((w) => !w.to).map((w) => ({ ...w, where: PHASES[w.state] }));
}

export function sides(): Side[] {
  const all = read("ME") as Record<string, Omit<Side, "face">>;
  return Object.entries(all).map(([face, s]) => ({ ...s, face }));
}
