// Prints the Amsterdam places as a list to tick on a phone: love it, been, or never been.
// Run: node scripts/ams-ticklist.mjs   Paste the output into a Notion page; each choice becomes a tappable checkbox.
// Places not ticked stay as they are on the page.
import { PLACES, AREAS, KINDS } from "../src/data/amsterdam.mjs";

export const CHOICES = ["Been, and love it", "Been", "Never been"];

export function tickList() {
  const lines = ["# Amsterdam places", "", "Tap one box under each place.", ""];
  for (const a of AREAS) {
    lines.push(`## ${a.name}`, "");
    for (const p of PLACES.filter((q) => q.area === a.id)) {
      lines.push(`- ${p.name} (${KINDS[p.kind]})`);
      for (const c of CHOICES) lines.push(`    - [ ] ${c}`);
    }
    lines.push("");
  }
  return lines.join("\n");
}

if (import.meta.url === `file://${process.argv[1]}`) console.log(tickList());
