// Counts of merged changes per project for the Tinkering previews, read from the rows in shipped.json.
// Keys are mapped to the page's own labels, so names in the data file never reach the page.
// Projects with no key of their own get null, which the page words as "no changes counted under its own name yet".

export const PROJECT_KEYS = [
  ["site", "This site"],
  ["autopilot", "Autopilot"],
  ["bot", "A news bot on WhatsApp"],
  ["fitness", "Fitness dashboard"],
];
export const UNCOUNTED = ["Triangle keychain", "Colouring book", "The chore tracker"];

// rows: [date, key, 1 if code, lines]. Returns the year's total, the counted projects and the goal.
export function tinkeringCounts(years, year) {
  const rows = years[year]?.prs ?? [];
  const goalYear = Object.keys(years).filter((y) => years[y].goal).sort().pop();
  const bars = PROJECT_KEYS.map(([key, label]) => {
    const mine = rows.filter((r) => r[1] === key);
    const dates = mine.map((r) => r[0]).sort();
    return { label, count: mine.length, first: dates[0] ?? null, last: dates[dates.length - 1] ?? null };
  });
  // Rows under other keys are shown as one line, so the bars always add up to the total.
  const rest = rows.length - bars.reduce((n, b) => n + b.count, 0);
  if (rest > 0) bars.push({ label: "Everything else", count: rest, first: null, last: null });
  return { total: rows.length, bars, goal: goalYear ? years[goalYear].goal : null, goalYear: goalYear ?? null };
}
