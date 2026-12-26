// The bookcase on the Reading page: every book on the shelf at once, over the whole screen, sorted by kind.
// Press a book and it comes off the shelf and turns to show its cover, with my notes next to it.
// The covers are made from the same cloth, binding and stamp as the spines, never from the real cover.
// The wood is two small drawn tiles, wood-board.webp and wood-back.webp. The ornaments are drawn below.
// Needs BOOKS and KINDS from me.js, and SPINES, spineOf and markOf from bindings.js. The look of a spine (.book) is in hours.html.
const CASE = {
  open: (n) => `See all ${n} in the bookcase`,
  title: "The bookcase",
  hint: "A ribbon means I love it.",
  loved: "The ones I love",
  all: "Jump to a kind of book",
  close: "Close",
  back: "Put it back",
  anywhere: "or tap anywhere",
};
// The order in the case: by kind, the best ones of each kind first, and never two of the same cloth side by side if there is a choice.
const caseOrder = () => {
  let before = "";
  return KINDS.flatMap(([k, name]) => {
    const left = BOOKS.map((b, i) => i).filter((i) => BOOKS[i][10] === k).sort((a, b) => BOOKS[b][9] - BOOKS[a][9] || a - b), row = [];
    while (left.length) { const at = Math.max(0, left.findIndex((i) => SPINES[i].cloth !== before)), [i] = left.splice(at, 1); before = SPINES[i].cloth; row.push({ i, name: row.length ? "" : name }); }
    return row;
  });
};
const caseWidth = (i, small) => Math.round(SPINES[i].fat ? BOOKS[i][2] * (small ? .092 : .1) : Math.max(29, (small ? 17 : 18) + BOOKS[i][2] * (small ? .062 : .07)));
// The ones I gave five out of five wear a ribbon, so a visitor knows where to start.
const caseLoved = (i) => BOOKS[i][9] === 5;
// Things that stand where a board has room left: [width, height, drawing]. The numbers in the drawings are pixels.
const ORNAMENTS = [
  [74, 150, `<path d="M37 98C33 70 20 48 6 40c2 22 12 42 30 58" fill="#2c7a57"/><path d="M37 98C36 60 40 26 52 6c10 26 6 62-14 92" fill="#1a5f43"/><path d="M37 98c6-24 18-40 34-44-2 20-14 36-33 45" fill="#3f9468"/><path d="M37 98C30 76 26 48 30 20" fill="none" stroke="#1a5f43" stroke-width="3"/><path d="M12 96h50l-6 50q-1 4-5 4H23q-4 0-5-4z" fill="#c4572a"/><path d="M8 92h58v13H8z" fill="#d96a38"/><path d="M46 105h16l-5 41q-1 4-5 4h-9z" fill="#000" opacity=".14"/>`],
  [104, 138, `<circle cx="50" cy="56" r="42" fill="#4f8fae"/><path d="M22 34c10-14 26-14 32-8 2 8-8 8-10 16-2 6-12 4-14 12-8-2-12-12-8-20zM56 50c12-6 26 0 28 8-2 16-14 26-22 26-4-8-10-10-10-18 0-6 0-12 4-16z" fill="#d9b768"/><path d="M50 14a42 42 0 0 1 0 84c22-14 26-62 0-84z" fill="#000" opacity=".16"/><path d="M68 4c36 20 36 84-6 100" fill="none" stroke="#e0b252" stroke-width="5" stroke-linecap="round"/><path d="M52 104h8v18h-8z" fill="#c7953a"/><path d="M28 122h56q6 0 6 8v8H22v-8q0-8 6-8z" fill="#e0b252"/><path d="M22 132h68v6H22z" fill="#a87726"/>`],
  [118, 86, `<path d="M92 34c24-6 28 30-4 34" fill="none" stroke="#e9dcc0" stroke-width="7"/><path d="M26 44C14 42 12 28 2 24l8-6c12 4 14 14 22 16z" fill="#e9dcc0"/><path d="M24 36h70c6 24-4 46-14 50H38C28 82 18 60 24 36z" fill="#f4ead2"/><path d="M30 36c4-14 54-14 58 0z" fill="#e9dcc0"/><circle cx="59" cy="21" r="6" fill="#1a2a5e"/><path d="M24 50h72M23 58h73" stroke="#1a2a5e" stroke-width="2.500"/><path d="M78 36h16c6 24-4 46-14 50H66c12-10 16-30 12-50z" fill="#000" opacity=".1"/>`],
  [122, 98, `<path d="M8 76h108v22H8z" fill="#1a5f43"/><path d="M8 82h108M8 92h108" stroke="#f4dfae" stroke-width="1.500"/><path d="M16 56h94v20H16z" fill="#f1e8d3"/><path d="M26 56v20M100 56v20" stroke="#1a2a5e" stroke-width="2"/><path d="M4 38h102v18H4z" fill="#74192c"/><path d="M14 38v18M96 38v18" stroke="#f3c3c8" stroke-width="2"/><path d="M56 4l20 34H36z" fill="#e0b252"/><path d="M56 4l20 34H60z" fill="#a87726"/>`],
  [80, 168, `<path d="M40 92C38 62 26 44 14 30M39 74c8-18 20-26 24-44M31 54C34 36 34 22 30 8" fill="none" stroke="#5b3a22" stroke-width="3" stroke-linecap="round"/><g fill="#eda0b6"><circle cx="14" cy="28" r="7"/><circle cx="24" cy="40" r="5"/><circle cx="30" cy="9" r="7"/><circle cx="35" cy="27" r="5"/><circle cx="63" cy="28" r="8"/><circle cx="54" cy="46" r="5"/><circle cx="46" cy="60" r="5"/></g><g fill="#74192c"><circle cx="14" cy="28" r="2"/><circle cx="30" cy="9" r="2"/><circle cx="63" cy="28" r="2.500"/></g><path d="M32 88h16v12c18 10 24 24 20 42-3 16-8 24-14 26H26c-6-2-11-10-14-26-4-18 2-32 20-42z" fill="#2b4fa8"/><path d="M12 134c10-6 18 6 28 0s18 6 28 0" fill="none" stroke="#dfe6fb" stroke-width="3"/><path d="M46 88h2v12c18 10 24 24 20 42-3 16-8 24-14 26H42c16-20 16-52 4-68z" fill="#000" opacity=".16"/>`],
  [128, 104, `<path d="M4 4h120v100H4z" fill="#e0b252"/><path d="M12 12h104v84H12z" fill="#f4ead2"/><path d="M20 20h88v68H20z" fill="#9cc0d8"/><circle cx="86" cy="38" r="9" fill="#f7d36a"/><path d="M20 78l26-42 18 26 12-14 32 40H20z" fill="#3c5f86"/><path d="M46 36l9 13-7-2-5 5-4-3z" fill="#fff"/><path d="M20 88V76c20-8 44 6 88-2v14z" fill="#1a5f43"/><path d="M4 4h120v100l-8-8V12H12z" fill="#000" opacity=".12"/>`],
  [86, 156, `<path d="M20 4h46l18 58H2z" fill="#f7dd9a"/><path d="M52 4h14l18 58H58z" fill="#e3b95c"/><path d="M40 62h6v78h-6z" fill="#c7953a"/><path d="M18 140h50q6 0 6 8v8H12v-8q0-8 6-8z" fill="#e0b252"/><path d="M12 150h62v6H12z" fill="#a87726"/>`, "lit"],
  [96, 82, `<path d="M24 56h8v26h-8zM38 60h8v22h-8zM60 58h8v24h-8zM72 56h7v26h-7z" fill="#3a2517"/><path d="M12 42a14 14 0 0 1 8-22 16 16 0 0 1 26-10 16 16 0 0 1 26 8 13 13 0 0 1 8 24 14 14 0 0 1-18 18 18 18 0 0 1-26 2 16 16 0 0 1-24-20z" fill="#f4ead2"/><path d="M72 22c10-8 22-2 21 9S80 46 73 40s-7-14-1-18z" fill="#3a2517"/><circle cx="85" cy="28" r="1.800" fill="#fff"/><path d="M14 52c10 10 24 4 30 4s24 4 34-8a14 14 0 0 1-16 12 18 18 0 0 1-26 2 16 16 0 0 1-22-10z" fill="#000" opacity=".1"/>`],
];
// Fills the boards from left to right. On a phone every kind starts on a board of its own, unless all of it fits on the one before.
// On a wide screen the kinds follow each other with an ornament in between, and what is left at the end of a board gets one too.
const caseRows = (room, gap = 3) => {
  const small = room < 600, rows = [], kinds = []; let row = null, used = 0, next = 0;
  const board = () => { rows.push((row = { things: [] })); used = 0; };
  const put = (t) => { row.things.push(t); used += t.w + gap; };
  const ornament = (most) => { for (let n = 0; n < ORNAMENTS.length; n++) { const at = (next + n) % ORNAMENTS.length, [w] = ORNAMENTS[at]; if (w + 28 <= most) { next = at + 1; put({ ornament: at, w: w + 28 }); return true; } } return false; };
  for (const b of caseOrder()) { if (b.name) kinds.push([]); kinds.at(-1).push({ ...b, w: caseWidth(b.i, small) }); }
  const full = () => { while (ornament(room - used) && room - used > 150); };
  board();
  for (const kind of kinds) {
    const all = kind.reduce((s, b) => s + b.w + gap, 0);
    if (used) { if (room - used < (small ? all + 24 : 330)) { full(); board(); } else if (!ornament(room - used - (small ? all : 200))) used += 24, kind[0].apart = true; }
    for (const b of kind) { if (used + b.w > room) { full(); board(); } put(b); }
  }
  full();
  return rows.map(({ things }) => ({ things, left: room - things.reduce((s, b) => s + b.w + gap + (b.apart ? 24 : 0), 0) }));
};
if (typeof document !== "undefined") window.bookcase = (() => {
  const BASE = document.currentScript.src.replace(/[^/]*$/, "");
  const css = `
.tocase { display: block; margin: 16px 0 0 auto; border: 1.5px solid var(--ink); border-radius: 99px; padding: 8px 18px; min-height: 44px; transition: background 260ms, color 260ms; }
.tocase:hover { background: var(--ink); color: var(--bg); }
.case { position: fixed; inset: 0; width: 100%; height: 100%; max-width: none; max-height: none; margin: 0; padding: 0; border: 0; background: var(--bg); color: var(--ink); overflow: clip; }
.case::backdrop { background: var(--bg); }
.case button { cursor: pointer; }
.case-room { isolation: isolate; position: absolute; inset: 0; overflow: hidden auto; overscroll-behavior: contain; scroll-snap-type: y proximity; scroll-padding-top: var(--top, 120px); scrollbar-width: none; }
.case-room::-webkit-scrollbar, .case-kinds::-webkit-scrollbar { display: none; }
.case-top { position: sticky; top: 0; z-index: 4; background: var(--bg); padding-top: env(safe-area-inset-top); box-shadow: 0 6px 16px rgb(0 0 0 / .28); }
.case-top > div { max-width: 1180px; margin: auto; padding: 12px 20px 8px; display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.case-top h2 { margin: 0; font-size: clamp(22px, 18px + 1vw, 30px); line-height: 1.15; letter-spacing: -.025em; font-weight: 620; }
.case-top p { margin: 2px 0 0; font-size: 15px; line-height: 1.35; }
.case-top .case-kinds { padding-block: 2px 12px; justify-content: start; gap: 6px; overflow-x: auto; scrollbar-width: none; overscroll-behavior-x: contain; }
.case-kinds button { flex: none; min-height: 38px; padding: 5px 13px; border: 1.5px solid transparent; border-radius: 99px; font-size: 15px; white-space: nowrap; transition: background 200ms, color 200ms; }
@media (hover: hover) { .case-kinds button:hover { border-color: var(--ink); } } .case-kinds [aria-current="true"] { background: var(--ink); color: var(--bg); }
.case-btn { flex: none; border: 1.5px solid currentColor; border-radius: 99px; padding: 8px 18px; min-height: 44px; }
.case-btn:hover { background: var(--ink); color: var(--bg); }
.case :focus-visible { outline: 2.5px solid var(--ink); outline-offset: 3px; }
/* The case. --wood lies along the boards, --back stands behind the books. */
.case-wood { --wood: url("${BASE}wood-board.webp"); --back: url("${BASE}wood-back.webp"); position: relative; box-sizing: border-box; max-width: 1180px; margin: 0 auto; padding: 0 9px; background: linear-gradient(90deg, rgb(255 220 170 / .25), transparent 3px 6px, rgb(0 0 0 / .45) 9px, transparent 9px calc(100% - 9px), rgb(0 0 0 / .45) calc(100% - 9px), transparent calc(100% - 6px) calc(100% - 3px), rgb(0 0 0 / .3)), var(--back) 0 0 / 300px 900px, #6d4227; }
.case-crown, .case-foot { position: relative; margin: 0 -9px; background: linear-gradient(rgb(255 226 180 / .5), transparent 2px 38%, rgb(0 0 0 / .4) 42%, rgb(255 226 180 / .28) 46%, transparent 52% 80%, rgb(0 0 0 / .5)), var(--wood) 0 40px / 900px 220px; }
.case-crown { scroll-snap-align: start; scroll-margin-top: 30px; height: 34px; z-index: 1; box-shadow: 0 8px 14px rgb(0 0 0 / .5); } .case-foot { height: 46px; margin-top: -6px; }
.case-row { --H: 252px; position: relative; display: flex; align-items: flex-end; gap: 3px; box-sizing: content-box; height: 274px; padding: 0 9px 26px; scroll-snap-align: start; overflow-x: clip; background: linear-gradient(rgb(0 0 0 / .55), rgb(0 0 0 / .12) 60px, transparent 120px 62%, rgb(0 0 0 / .3)) 0 0 / 100% calc(100% - 26px) no-repeat, linear-gradient(90deg, rgb(0 0 0 / .45), transparent 26px calc(100% - 26px), rgb(0 0 0 / .45)), var(--back) var(--grain) 0 / 300px 900px; }
/* The front of a board: light on its upper edge, a shadow under it. */
.case-crown + .case-row { scroll-snap-align: none; }
.case-row::after { content: ""; position: absolute; inset: auto 0 0; height: 26px; background: linear-gradient(rgb(255 230 190 / .65), rgb(255 230 190 / .1) 2px, transparent 5px 19px, rgb(0 0 0 / .42)), var(--wood) var(--grain) var(--grain) / 900px 220px; }
.case .book { flex: 0 0 auto; width: var(--in); min-width: 0; transition-delay: 0ms; }
.case-row .book { box-shadow: 2px 0 5px rgb(0 0 0 / .45), 0 1px 2px rgb(0 0 0 / .6); } .case .apart { margin-left: 24px; }
/* The ribbon lives inside the book and only its tip shows. It slips out for a moment when its shelf comes into view, and goes back in. */
.case .book.loved { overflow: visible; } .case .loved .head { border-radius: 3px 3px 0 0; }
.ribbon { position: absolute; right: 20%; bottom: 100%; width: 6px; height: 15px; overflow: hidden; pointer-events: none; }
.ribbon::before { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, #ecc766 60%, #c99f3c); clip-path: polygon(0 16%, 100% 0, 100% 100%, 0 100%); transform: translateY(11px); }
.case .wave .ribbon::before, .case .peek .ribbon::before { animation: ribbon 1700ms cubic-bezier(.4, 0, .2, 1); } .case .wave .ribbon::before { animation-delay: calc(300ms + var(--nth) * 70ms); }
@keyframes ribbon { 28%, 62% { transform: none; } }
.case.only .book:not(.loved, .case-front)::before { background: rgb(18 9 4 / .74); } .case.only .case-row .book.loved:not(.leans) { transform: translateY(-5px); }
.case-kinds [data-loved] { display: inline-flex; align-items: center; gap: 8px; border-color: var(--ink); } .case-kinds [data-loved]::before { content: ""; width: 9px; height: 15px; background: #ecc766; clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 72%, 0 100%); }
.case-kinds [data-loved][aria-pressed="true"] { background: #ecc766; border-color: #ecc766; color: #14245e; } .case-kinds [data-loved][aria-pressed="true"]::before { background: #14245e; }
.case-thing { flex: none; position: relative; width: calc(var(--in) - 28px); margin: 0 14px; pointer-events: none; filter: drop-shadow(3px 1px 3px rgb(0 0 0 / .45)); } .case-thing svg { display: block; width: 100%; height: auto; }
.case-thing.lit::before { content: ""; position: absolute; left: 50%; top: 24%; width: 300px; height: 300px; translate: -50% -50%; background: radial-gradient(closest-side, rgb(255 214 130 / .55), transparent); }
.case .book.leans { transform-origin: 0 100%; margin-left: 27px; transform: rotate(-6deg); }
.case .book.gone { visibility: hidden; }
.case-slot { position: relative; display: flex; align-items: flex-end; }
.case-slot > b { position: absolute; z-index: 1; left: 0; bottom: -23px; padding: 0 9px; border-radius: 2px; font-size: 13px; line-height: 19px; font-weight: 640; white-space: nowrap; color: #3a2207; background: linear-gradient(#fbe7a8, #dcae4c 55%, #b98628); box-shadow: 0 1px 2px rgb(0 0 0 / .6), inset 0 0 0 1px rgb(90 55 10 / .35); text-shadow: 0 1px 0 rgb(255 245 210 / .6); }
@media (hover: hover) { .case .book:hover { transform: translateY(-8px); } .case .book.leans:hover { transform: rotate(-6deg) translateY(-8px); } }
@media (min-width: 860px) { .case-top .case-kinds { gap: 2px; justify-content: space-between; } .case-kinds button { padding-inline: 9px; font-size: 14px; } .case-wood { margin-block: 30px 48px; padding: 0 20px; box-shadow: 0 24px 60px rgb(0 0 0 / .45); background: linear-gradient(90deg, rgb(255 220 170 / .4), transparent 3px 15px, rgb(0 0 0 / .5) 20px, transparent 20px calc(100% - 20px), rgb(0 0 0 / .5) calc(100% - 20px), transparent calc(100% - 15px) calc(100% - 3px), rgb(0 0 0 / .35)), var(--back) 0 0 / 300px 900px, #6d4227; } .case-crown, .case-foot { margin-inline: -32px; } .case-crown { height: 44px; } .case-row { padding: 0 14px 26px; --H: 262px; height: 288px; } }
.case-out { position: absolute; inset: 0; z-index: 3; overflow: hidden auto; overscroll-behavior: contain; }
.case-dim { position: fixed; inset: 0; background: color-mix(in srgb, var(--bg), transparent 4%); }
.case-page { position: relative; box-sizing: border-box; min-height: 100%; max-width: 980px; margin: auto; padding: calc(24px + env(safe-area-inset-top)) 24px 32px; display: grid; justify-items: center; align-content: start; gap: 22px; --CH: min(36svh, 320px); }
.case-stage { width: calc(var(--CH) * .68 + 24px); height: var(--CH); perspective: 1500px; }
.case-vol { position: relative; margin-left: 24px; width: calc(var(--CH) * .68); height: var(--CH); transform-style: preserve-3d; transform-origin: 0 0; transform: rotateY(24deg); }
.case-vol > * { position: absolute; top: 0; backface-visibility: hidden; }
.case-side { transform-origin: 100% 0; right: 100%; transform: rotateY(-90deg); height: 100%; }
.case-side .book { position: absolute; left: 0; top: 0; transform-origin: 0 0; border-radius: 0; }
.case .book.case-front { left: 0; width: 100%; height: 100%; display: grid; grid-template-rows: auto 1fr auto; padding: 44px 22px 40px; box-sizing: border-box; border-radius: 0 4px 4px 0; text-align: center; justify-items: center; align-items: center; transition: none; transform: none; }
.case .book.case-front > em, .case .book.case-front > small { font-style: normal; text-wrap: balance; letter-spacing: -.02em; line-height: 1.1; }
.case .book.case-front > em { font-size: clamp(17px, 11cqw, 32px); font-weight: 640; } .case .book.case-front.wordy > em { font-size: clamp(15px, 8.4cqw, 24px); }
.case .book.case-front > small { font-size: clamp(12px, 5.6cqw, 16px); }
.case .book.case-front .mark { position: static; translate: none; width: min(96px, 40cqw); height: auto; }
.case .case-front::before { content: ""; position: absolute; inset: 0 auto 0 0; width: 9px; background: linear-gradient(90deg, transparent, rgb(0 0 0 / .16) 70%, transparent); z-index: 0; }
.case-told { width: 100%; max-width: 34em; }
.case-told > div > b { display: block; font-size: clamp(24px, 18px + 1.1vw, 32px); line-height: 1.15; letter-spacing: -.025em; font-weight: 620; }
.case-told .soft { display: block; margin-top: 4px; }
.case-told .mark { display: none; }
.case-told .about { margin-top: .8em; font-size: 17px; line-height: 1.45; text-wrap: pretty; } .case-told .about b { font-weight: 620; }
.case-told .lamps { margin-top: 14px; }
.case-told .case-btn { margin-top: 22px; } .case-told .case-any { margin-left: 12px; font-size: 15px; color: var(--soft); } .case-out { cursor: pointer; }
@media (min-width: 760px) { .case-page { grid-template-columns: auto minmax(0, 1fr); align-content: center; align-items: center; gap: 40px 64px; --CH: min(66svh, 460px); } }`;
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), CLS = (i) => `book ${caseLoved(i) ? "loved " : ""}${SPINES[i].fat ? "fat " : ""}${spineOf(i).cls}`;
  const tall = (i) => [.84, .94, .97, .8, 1, .98, .9, .8, .97, .88, .84, .9, .95, .86, 1, .91][i % 16];
  let box = null, tell = null, from = null, out = null, wide = 0;
  const $$ = (s) => box.querySelector(s);
  const ribbon = (i) => (caseLoved(i) ? `<u class="ribbon"></u>` : "");
  const spine = ({ i, w, apart }, more = "", nth = 0) => `<button type="button" class="${CLS(i)}${more}${apart ? " apart" : ""}" data-take="${i}" style="--in:${w}px;--t:${tall(i)};--nth:${nth % 12};${spineOf(i).style}" aria-label="${BOOKS[i][0]}, by ${BOOKS[i][1]}${caseLoved(i) ? ", one I love" : ""}">${spineOf(i).html}${ribbon(i)}</button>`;
  const fill = () => {
    const wood = $$(".case-wood"); wide = innerWidth;
    const room = wood.clientWidth - (innerWidth >= 860 ? 68 : 36);
    wood.innerHTML = `<div class="case-crown"></div>${caseRows(room).map(({ things, left }, r) => `<div class="case-row" style="--grain:${-(r * 137) % 900}px">${things.map((b, n) => {
      if (b.ornament != null) { const [w, h, d, lit] = ORNAMENTS[b.ornament]; return `<div class="case-thing${lit ? " lit" : ""}" style="--in:${b.w}px" aria-hidden="true"><svg viewBox="0 0 ${w} ${h}">${d}</svg></div>`; }
      const s = spine(b, n && n === things.length - 1 && left > 34 && !SPINES[b.i].fat && !b.name ? " leans" : "", n);
      return b.name ? `<div class="case-slot" data-kind="${KINDS.find((k) => k[1] === b.name)[0]}">${s}<b>${b.name}</b></div>` : s;
    }).join("")}</div>`).join("")}<div class="case-foot"></div>`;
    box.style.setProperty("--top", `${$$(".case-top").offsetHeight}px`); marked = ""; mark(); watch();
  };
  // Each shelf shows its ribbons once, when it comes into view. After that one ribbon peeks out every few seconds.
  let eye = null, tick = 0;
  const watch = () => {
    eye?.disconnect(); if (calm.matches) return;
    eye = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { e.target.classList.add("wave"); eye.unobserve(e.target); } }, { root: $$(".case-room"), threshold: .6 });
    for (const row of box.querySelectorAll(".case-row")) eye.observe(row);
  };
  const peek = () => {
    if (!box || out || document.hidden || calm.matches) return;
    const seen = [...box.querySelectorAll(".case-row .loved:not(.peek)")].filter((b) => { const r = b.getBoundingClientRect(); return r.top > $$(".case-top").offsetHeight && r.bottom < innerHeight; }), b = seen[Math.floor(Math.random() * seen.length)];
    if (!b) return; b.closest(".case-row").classList.remove("wave"); b.classList.add("peek"); setTimeout(() => b.classList.remove("peek"), 1800);
  };
  // The kind you are looking at is the last one whose name has passed the upper third of the screen.
  let marked = "", chosen = null;
  const mark = () => {
    if (!box) return;
    const line = innerHeight * .45, slots = [...box.querySelectorAll("[data-kind]")], now = chosen ?? (slots.filter((s) => s.closest(".case-row").getBoundingClientRect().top < line).at(-1) ?? slots[0]).dataset.kind;
    if (now === marked) return; marked = now;
    const bar = $$(".case-kinds"); let b;
    for (const k of bar.querySelectorAll("[data-jump]")) { const on = k.dataset.jump === now; k.setAttribute("aria-current", String(on)); if (on) b = k; }
    bar.scrollTo({ left: b === bar.children[1] ? 0 : b.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2, behavior: calm.matches ? "instant" : "smooth" });
  };
  const jump = (k) => {
    const room = $$(".case-room"), row = $$(`[data-kind="${k}"]`).closest(".case-row"), first = row === $$(".case-row");
    chosen = k; mark(); room.scrollTo({ top: first ? 0 : row.getBoundingClientRect().top + room.scrollTop - $$(".case-top").offsetHeight, behavior: calm.matches ? "instant" : "smooth" });
  };
  const shut = () => { if (!box) return; clearInterval(tick); eye?.disconnect(); const b = box; box = out = null; document.documentElement.style.overflow = ""; b.close(); b.remove(); (from?.isConnected ? from : null)?.focus({ preventScroll: true }); };
  // Off the shelf: the spine moves to the middle and turns, and the cover comes round.
  const take = (i) => {
    if (out) return;
    const b = $$(`[data-take="${i}"]`), r = b.getBoundingClientRect(), w = b.offsetWidth, h = b.offsetHeight, { head, body } = tell(i), [title, by] = BOOKS[i], s = spineOf(i);
    const el = document.createElement("div"); el.className = "case-out";
    el.innerHTML = `<div class="case-dim"></div><div class="case-page"><div class="case-stage" aria-hidden="true"><div class="case-vol"><div class="${CLS(i).replace("stamped", "").replace("fat ", "").replace("loved ", "").replace(/ two$/, "")} case-front${title.length > 24 ? " wordy" : ""}" style="${s.style}"><i class="head"></i><i class="foot"></i><em>${title}</em>${markOf(title)}<small>${by}</small></div><div class="case-side"><div class="${CLS(i)}" style="--H:${getComputedStyle(b).getPropertyValue("--H")};--t:${tall(i)};--in:${w}px;${s.style}">${s.html}${ribbon(i)}</div></div></div></div><div class="case-told seen" role="region" aria-label="${title}">${head}${body}<button type="button" class="case-btn" data-back>${CASE.back}</button><span class="case-any">${CASE.anywhere}</span></div></div>`;
    box.append(el); $$(".case-room").inert = true;
    const vol = el.querySelector(".case-vol"), side = el.querySelector(".case-side"), H = vol.offsetHeight, k = h / H;
    side.style.width = `${w / k}px`; side.firstChild.style.transform = `scale(${1 / k})`;
    out = { i, el, b, runs: [] }; b.classList.add("gone");
    if (!calm.matches) {
      const stage = el.querySelector(".case-stage").getBoundingClientRect(), x = r.left + (r.width - w) / 2 + w - (stage.left + 24), y = r.bottom - h - stage.top, at = (dy, turn) => `translate(${x}px, ${y + dy}px) scale(${k}) rotateY(${turn}deg)`;
      const run = (n, f, o) => out.runs.push(n.animate(f, { fill: "both", ...o }));
      run(el.querySelector(".case-stage"), [{ perspective: "30000px" }, { perspective: "30000px", offset: .2 }, { perspective: "1500px" }], { duration: 1000 }); // flat at first, so it starts exactly as the spine on the shelf
      run(vol, [{ transform: at(0, 90), easing: "ease-out" }, { transform: at(-22, 90), offset: .2, easing: "cubic-bezier(.5, 0, .15, 1)" }, { transform: "translate(0px, 0px) scale(1) rotateY(24deg)" }], { duration: 1000 });
      run(el.querySelector(".case-dim"), [{ opacity: 0 }, { opacity: 1 }], { duration: 520, delay: 140, easing: "ease-out" });
      run(el.querySelector(".case-told"), [{ opacity: 0 }, { opacity: 1 }], { duration: 380, delay: 620, easing: "ease-out" });
    }
    el.querySelector("[data-back]").focus({ preventScroll: true });
  };
  const putBack = async () => {
    if (!out || out.going) return; const o = out; o.going = true;
    if (o.runs.length && innerWidth === wide) { for (const a of o.runs) { a.updatePlaybackRate(-1.35); a.play(); } await Promise.allSettled(o.runs.map((a) => a.finished)); }
    if (out !== o) return;
    o.el.remove(); out = null; o.b.classList.remove("gone"); $$(".case-room").inert = false; $$(`[data-take="${o.i}"]`)?.focus({ preventScroll: true });
    if (innerWidth !== wide) fill();
  };
  const open = (about) => {
    if (box) return;
    tell = about; from = document.activeElement;
    box = document.createElement("dialog"); box.className = "case"; box.setAttribute("aria-label", CASE.title);
    box.innerHTML = `<div class="case-room"><div class="case-top"><div><div><h2>${CASE.title}</h2><p>${CASE.hint}</p></div><button type="button" class="case-btn" data-shut>${CASE.close}</button></div><div class="case-kinds" role="group" aria-label="${CASE.all}"><button type="button" data-loved aria-pressed="false">${CASE.loved}</button>${KINDS.map(([k, name]) => `<button type="button" data-jump="${k}">${name}</button>`).join("")}</div></div><div class="case-wood"></div></div>`;
    document.body.append(box); box.showModal(); tick = setInterval(peek, 4500); document.documentElement.style.overflow = "hidden"; fill();
    history.pushState({ bookcase: 1 }, ""); // so the back button of a phone closes the case and not the page
    box.addEventListener("cancel", (e) => { e.preventDefault(); out ? putBack() : history.back(); });
    box.addEventListener("click", (e) => {
      const t = e.target; if (t.closest("[data-shut]")) history.back(); else if (t.closest("[data-loved]")) t.closest("[data-loved]").setAttribute("aria-pressed", String(box.classList.toggle("only"))); else if (t.closest("[data-jump]")) jump(t.closest("[data-jump]").dataset.jump); else if (t.closest(".case-out")) { if (!t.closest("a") && !String(getSelection())) putBack(); } else { const b = t.closest("[data-take]"); if (b) take(+b.dataset.take); }
    });
    const free = () => { chosen = null; }; for (const e of ["wheel", "touchmove", "keydown"]) box.addEventListener(e, free, { passive: true }); // a jump keeps its kind marked until you scroll yourself
    $$(".case-room").addEventListener("scroll", mark, { passive: true });
    if (!calm.matches) box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: "ease-out" });
  };
  addEventListener("resize", () => { if (box && !out && innerWidth !== wide) fill(); });
  // This file is loaded before the page's own router, so these come first.
  addEventListener("popstate", (e) => { if (!box) return; e.stopImmediatePropagation(); if (out) { history.pushState({ bookcase: 1 }, ""); putBack(); } else shut(); });
  addEventListener("click", (e) => { const a = box && e.target.closest?.("a[href]"); if (a && box.contains(a) && !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button)) setTimeout(shut); }, true);
  // The button on the page is styled here too, so this goes in right away.
  const s = document.createElement("style"); s.id = "case-css"; s.textContent = css; document.head.append(s);
  return { open };
})();
