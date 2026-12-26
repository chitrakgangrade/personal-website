// What the books on the Reading shelf look like: the cloth, the binding and, for some, a small stamp at the foot of the spine.
// Every book has two colours, the cloth and one ink for everything printed on it. Needs BOOKS from me.js.
// The binding follows the kind of book. To give a book a stamp: add a drawing to MARKS and its title to BOUND.
const CLOTH = {
  ochre: ["#d9982b", "#2c1a02"], rust: ["#a94a20", "#fbe6c4"], rose: ["#eda0b6", "#5c0f2a"], wine: ["#74192c", "#f3c3c8"],
  bottle: ["#1a5f43", "#f4dfae"], sage: ["#9cc5a4", "#0d3324"], cream: ["#f1e8d3", "#1a2a5e"], coal: ["#2b2a33", "#eadcbd"],
};
// The colour a book has in BOOKS, and the two cloths it can become.
const DYES = { yellow: ["ochre", "rust"], pink: ["rose", "wine"], green: ["bottle", "sage"], paper: ["cream", "coal"] };
// Quiet ones are "line", about a third of the shelf, so the others stand out.
const BINDINGS = { novel: ["scales", "waves", "diamonds", "dots"], fantasy: ["ribs"], crime: ["rules"], life: ["frame"], history: ["frame"], childhood: ["dots"], comic: ["waves", "dots"], business: ["line"], ideas: ["line"] };
// These were chosen by hand: [cloth, binding, stamp].
const BOUND = {
  "A Wild Sheep Chase": ["ochre", "rules", "sheep"], "Kafka on the Shore": ["bottle", "scales", "fish"], "Siddhartha": ["rose", "waves", "river"],
  "The Way of Kings": ["cream", "ribs", "storm"], "Days at the Morisaki Bookshop": ["wine", "diamonds", "books"], "Lonesome Dove": ["rust", "frame", "hills"],
};
// One thing from each book, on 48 by 48, in one colour. All drawn for this shelf.
const MARKS = {
  sheep: `<path d="M12 26a6 6 0 0 1 0-11 7 7 0 0 1 12-5 7 7 0 0 1 12 4 6 6 0 0 1 1 12 6 6 0 0 1-9 3 7 7 0 0 1-9 0 6 6 0 0 1-7-3z"/><path d="M18 31v8M31 31v8"/><path d="M36 15c4-3 9 0 8 5s-6 6-8 2" fill="currentColor"/>`,
  fish: `<path d="M24 44c-9-8-10-18 0-27 10 9 9 19 0 27z"/><path d="M24 17l-7-8c4-1 6 0 7 3 1-3 3-4 7-3z" fill="currentColor"/><path d="M20 28c3 2 5 2 8 0M24 37v.1"/><path d="M8 8v7M40 8v7M6 26v6M42 26v6"/>`,
  river: `<circle cx="24" cy="12" r="6"/><path d="M6 25c6-5 12 5 18 0s12 5 18 0M6 33c6-5 12 5 18 0s12 5 18 0M6 41c6-5 12 5 18 0s12 5 18 0"/>`,
  storm: `<path d="M12 24a7 7 0 0 1 1-14 10 10 0 0 1 19-1 8 8 0 0 1 4 15"/><path d="M26 18l-7 11h9l-6 12"/><path d="M12 31l-3 6M37 31l-3 6"/>`,
  books: `<path d="M8 34h32v7H8zM11 26h27v8H11zM8 18h29v8H8z"/><path d="M15 18v8M33 26v8M14 34v7M22 12l5-6 3 8"/>`,
  hills: `<path d="M4 38c8-14 15-14 22-4 5-7 11-8 18 4z"/><circle cx="32" cy="14" r="6"/><path d="M10 20c2-3 4-3 6 0 2-3 4-3 6 0"/>`,
};
const markOf = (title) => { const m = MARKS[BOUND[title]?.[2]]; return m ? `<svg class="mark" viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${m}</svg>` : ""; };

// Two books next to each other never get the same cloth, and a pattern doesn't come back right away.
const SPINES = (() => {
  const turn = {}; let before = "";
  return BOOKS.map(([title, , pages, colour, , , , , , , kind]) => {
    const [a, b] = DYES[colour], pick = BINDINGS[kind], n = (turn[kind] = (turn[kind] ?? -1) + 1), own = BOUND[title];
    const cloth = own?.[0] ?? ((turn[colour] = (turn[colour] ?? -1) + 1) % 2 ? b : a), binding = own?.[1] ?? pick[n % pick.length];
    before = own || cloth !== before ? cloth : cloth === a ? b : a;
    return { cloth: before, binding, mark: own?.[2], fat: pages > 900 };
  });
})();
// How much of a spine is not for the title: [above, below, below when there is a stamp], in pixels.
const ROOM = { scales: [34, 32, 80], waves: [34, 32, 80], diamonds: [34, 32, 56], dots: [34, 32, 80], rules: [24, 24, 66], ribs: [26, 24, 84], frame: [20, 14, 70], line: [22, 14, 60] };
// The inside of one spine. The title gets as large as there is room for, and takes two lines when it would get too small.
const spineOf = (i) => {
  const { cloth, binding, mark, fat } = SPINES[i], [title] = BOOKS[i], [above, below, stamped] = ROOM[binding], [bg, ink] = CLOTH[cloth], words = title.split(" ");
  let two = title.length > 22 && words.length > 2, long = title.length;
  if (two) long = Math.min(...words.slice(1).map((_, n) => Math.max(words.slice(0, n + 1).join(" ").length, words.slice(n + 1).join(" ").length)));
  const at = two ? words.findIndex((_, n) => n && Math.max(words.slice(0, n).join(" ").length, words.slice(n).join(" ").length) === long) : 0;
  return {
    cls: `${binding}${mark ? " stamped" : ""}${two ? " two" : ""}`,
    style: `--c:${bg};--bi:${ink};--above:${above}px;--room:${above + (mark ? stamped : below)}px;--long:${(long * .56).toFixed(2)}`,
    html: `<i class="head"></i><i class="foot"></i>${binding === "ribs" ? `<i class="rib"></i>` : ""}<span>${two && !fat ? `${words.slice(0, at).join(" ")}<br>${words.slice(at).join(" ")}` : title}</span>${markOf(title)}`,
  };
};
