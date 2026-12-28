// Prints the Amsterdam places as a list to tick: love it, been, or never been.
// Run: node scripts/ams-ticklist.mjs   Places not ticked stay as they are on the page.
import { PLACES, AREAS, KINDS } from "../src/data/amsterdam.mjs";

export function tickList() {
  const lines = ["# Amsterdam places: tick one for each", "", "L = been and love it, B = been, N = never been", ""];
  for (const a of AREAS) {
    lines.push(`## ${a.name}`, "");
    for (const p of PLACES.filter((q) => q.area === a.id)) lines.push(`- [ ] ${p.name} (${KINDS[p.kind]}) L / B / N`);
    lines.push("");
  }
  return lines.join("\n");
}

if (import.meta.url === `file://${process.argv[1]}`) console.log(tickList());
