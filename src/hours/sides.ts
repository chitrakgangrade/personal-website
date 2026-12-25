// The four sides of the site, read from public/site/me.js so the words live in one place.
import { readFileSync } from "node:fs";
import { join } from "node:path";

export interface Side { face: string; slug: string; name: string; say: string; about: string[] }

export function sides(): Side[] {
  const me = readFileSync(join(process.cwd(), "public/site/me.js"), "utf8");
  const all = new Function(`${me}\nreturn ME;`)() as Record<string, Omit<Side, "face">>;
  return Object.entries(all).map(([face, s]) => ({ ...s, face }));
}
