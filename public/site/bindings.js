// What the books on the Reading shelf look like: the cloth, the binding and the room for its stamp.
// Every book has two colours, the cloth and one ink for everything printed on it. Needs BOOKS from me.js and MARKS from stamps.js.
// The binding follows the kind of book. Its stamp is in stamps.js. A book without one simply has a plain foot.
const CLOTH = {
  ochre: ["#d9982b", "#2c1a02"], rust: ["#a94a20", "#fbe6c4"], rose: ["#eda0b6", "#5c0f2a"], wine: ["#74192c", "#f3c3c8"],
  bottle: ["#1a5f43", "#f4dfae"], sage: ["#9cc5a4", "#0d3324"], cream: ["#f1e8d3", "#1a2a5e"], coal: ["#2b2a33", "#eadcbd"],
};
// The colour a book has in BOOKS, and the two cloths it can become.
const DYES = { yellow: ["ochre", "rust"], pink: ["rose", "wine"], green: ["bottle", "sage"], paper: ["cream", "coal"] };
// Quiet ones are "line", about a third of the shelf, so the others stand out.
const BINDINGS = { novel: ["scales", "waves", "diamonds", "dots"], fantasy: ["ribs"], crime: ["rules"], life: ["frame"], history: ["frame"], childhood: ["dots"], comic: ["waves", "dots"], business: ["line"], ideas: ["line"] };
// These were chosen by hand: [cloth, binding].
const BOUND = {
  "A Wild Sheep Chase": ["ochre", "rules"], "Kafka on the Shore": ["bottle", "scales"], "Siddhartha": ["rose", "waves"],
  "The Way of Kings": ["cream", "ribs"], "Days at the Morisaki Bookshop": ["wine", "diamonds"], "Lonesome Dove": ["rust", "frame"],
  // Long titles on short books, so they get the bindings that leave the most room.
  "Genghis Khan and the Making of the Modern World": ["ochre", "frame"], "The Illicit Happiness of Other People": ["coal", "diamonds"],
};
const markOf = (title) => { const m = MARKS[title]; return m ? `<svg class="mark" viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${m}</svg>` : ""; };

// Two books next to each other never get the same cloth, and a pattern doesn't come back right away.
const SPINES = (() => {
  const turn = {}; let before = "";
  return BOOKS.map(([title, , pages, colour, , , , , , , kind]) => {
    const [a, b] = DYES[colour], pick = BINDINGS[kind], n = (turn[kind] = (turn[kind] ?? -1) + 1), own = BOUND[title];
    const cloth = own?.[0] ?? ((turn[colour] = (turn[colour] ?? -1) + 1) % 2 ? b : a), binding = own?.[1] ?? pick[n % pick.length];
    before = own || cloth !== before ? cloth : cloth === a ? b : a;
    return { cloth: before, binding, mark: title in MARKS, fat: pages > 900 };
  });
})();
// How much of a spine is not for the title: [above, below, below when there is a stamp], in pixels.
const ROOM = { scales: [34, 32, 80], waves: [34, 32, 80], diamonds: [34, 32, 56], dots: [34, 32, 80], rules: [24, 24, 66], ribs: [26, 24, 84], frame: [20, 14, 70], line: [22, 14, 60] };
// The inside of one spine. The title gets as large as there is room for, and takes two lines when it would get too small.
const spineOf = (i) => {
  const { cloth, binding, mark, fat } = SPINES[i], [title] = BOOKS[i], [above, below, stamped] = ROOM[binding], [bg, ink] = CLOTH[cloth], words = title.split(" ");
  // The most even way to break a title over n lines.
  const split = (ws, n) => n < 2 ? [ws.join(" ")] : ws.slice(n - 1).map((_, k) => [ws.slice(0, k + 1).join(" "), ...split(ws.slice(k + 1), n - 1)]).reduce((a, b) => (longest(b) < longest(a) ? b : a));
  const longest = (ls) => Math.max(...ls.map((l) => l.length));
  let lines = title.length > 20 && words.length > 2 ? split(words, 2) : [title];
  if (longest(lines) > 24) lines = split(words, 3);
  const long = longest(lines);
  return {
    cls: `${binding}${mark ? " stamped" : ""}${lines.length > 1 ? " two" : ""}`,
    style: `--c:${bg};--bi:${ink};--above:${above}px;--room:${above + (mark ? stamped : below)}px;--long:${(long * .56).toFixed(2)}`,
    html: `<i class="head"></i><i class="foot"></i>${binding === "ribs" ? `<i class="rib"></i>` : ""}<span>${fat ? title : lines.join("<br>")}</span>${markOf(title)}`,
  };
};
