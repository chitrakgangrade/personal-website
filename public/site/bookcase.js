// The bookcase on the Reading page: every book on the shelf at once, over the whole screen, sorted by kind.
// Press a book and it comes off the shelf and turns to show its cover, with my notes next to it.
// The covers are made from the same cloth, binding and stamp as the spines, never from the real cover.
// Needs BOOKS and KINDS from me.js, and SPINES, spineOf and markOf from bindings.js. The look of a spine (.book) is in hours.html.
const CASE = {
  open: (n) => `See all ${n} in the bookcase`,
  title: "The bookcase",
  hint: (n) => `${n} books. Take one out to read about it.`,
  close: "Close",
  back: "Put it back",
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
const caseWidth = (i) => Math.round(SPINES[i].fat ? BOOKS[i][2] * .1 : Math.max(29, 18 + BOOKS[i][2] * .07));
// Fills the boards from left to right. A kind that would start in the last bit of a board starts on the next one, so its name fits.
const caseRows = (room, gap = 3) => {
  const rows = [[]]; let used = 0;
  for (const b of caseOrder()) {
    const w = caseWidth(b.i);
    if (used && (used + w > room || (b.name && used + 150 > room))) { rows.push([]); used = 0; }
    rows.at(-1).push({ ...b, w }); used += w + gap;
  }
  return rows.map((books) => ({ books, left: room - books.reduce((s, b) => s + b.w + gap, 0) }));
};
if (typeof document !== "undefined") window.bookcase = (() => {
  const css = `
.tocase { display: block; margin: 16px 0 0 auto; border: 1.5px solid var(--ink); border-radius: 99px; padding: 8px 18px; min-height: 44px; transition: background 260ms, color 260ms; }
.tocase:hover { background: var(--ink); color: var(--bg); }
.case { --wall: color-mix(in srgb, var(--bg), #000 34%); position: fixed; inset: 0; width: 100%; height: 100%; max-width: none; max-height: none; margin: 0; padding: 0; border: 0; background: var(--bg); color: var(--ink); overflow: clip; }
.case::backdrop { background: var(--bg); }
.case button { cursor: pointer; }
.case-room { position: absolute; inset: 0; overflow-y: auto; overscroll-behavior: contain; }
.case-top { position: sticky; top: 0; z-index: 2; background: var(--bg); padding-top: env(safe-area-inset-top); }
.case-top > div { max-width: 1180px; margin: auto; padding: 14px 20px; display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.case-top h2 { margin: 0; font-size: clamp(22px, 18px + 1vw, 30px); line-height: 1.15; letter-spacing: -.025em; font-weight: 620; }
.case-top p { margin: 2px 0 0; font-size: 15px; line-height: 1.35; }
.case-btn { flex: none; border: 1.5px solid currentColor; border-radius: 99px; padding: 8px 18px; min-height: 44px; }
.case-btn:hover { background: var(--ink); color: var(--bg); }
.case :focus-visible { outline: 2.5px solid var(--ink); outline-offset: 3px; }
.case-wood { box-sizing: border-box; max-width: 1180px; margin: 0 auto; background: var(--wall); border: solid var(--ink); border-width: 10px 0 0; }
.case-row { --H: 252px; display: flex; align-items: flex-end; gap: 3px; box-sizing: content-box; height: 262px; padding: 0 10px; border-bottom: 24px solid var(--ink); }
.case .book { flex: 0 0 auto; width: var(--in); min-width: 0; transition-delay: 0ms; }
.case .book.leans { transform-origin: 0 100%; margin-left: 27px; transform: rotate(-6deg); }
.case .book.gone { visibility: hidden; }
.case-slot { position: relative; display: flex; align-items: flex-end; }
.case-slot > b { position: absolute; left: 2px; bottom: -22px; font-size: 13px; line-height: 20px; font-weight: 620; white-space: nowrap; color: var(--bg); }
@media (hover: hover) { .case .book:hover { transform: translateY(-8px); } .case .book.leans:hover { transform: rotate(-6deg) translateY(-8px); } }
@media (min-width: 860px) { .case-wood { border-width: 14px 14px 0; margin-bottom: 48px; } .case-row { padding: 0 14px; --H: 262px; height: 274px; } }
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
.case-front::before { content: ""; position: absolute; inset: 0 auto 0 0; width: 9px; background: linear-gradient(90deg, transparent, rgb(0 0 0 / .16) 70%, transparent); }
.case-told { width: 100%; max-width: 34em; }
.case-told > div > b { display: block; font-size: clamp(24px, 18px + 1.1vw, 32px); line-height: 1.15; letter-spacing: -.025em; font-weight: 620; }
.case-told .soft { display: block; margin-top: 4px; }
.case-told .mark { display: none; }
.case-told .about { margin-top: .8em; font-size: 17px; line-height: 1.45; text-wrap: pretty; } .case-told .about b { font-weight: 620; }
.case-told .lamps { margin-top: 14px; }
.case-told .case-btn { margin-top: 22px; }
@media (min-width: 760px) { .case-page { grid-template-columns: auto minmax(0, 1fr); align-content: center; align-items: center; gap: 40px 64px; --CH: min(66svh, 460px); } }`;
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), CLS = (i) => `book ${SPINES[i].fat ? "fat " : ""}${spineOf(i).cls}`;
  const tall = (i) => [.84, .94, .97, .8, 1, .98, .9, .8, .97, .88, .84, .9, .95, .86, 1, .91][i % 16];
  let box = null, tell = null, from = null, out = null, wide = 0;
  const $$ = (s) => box.querySelector(s);
  const spine = ({ i, w }, more = "") => `<button type="button" class="${CLS(i)}${more}" data-take="${i}" style="--in:${w}px;--t:${tall(i)};${spineOf(i).style}" aria-label="${BOOKS[i][0]}, by ${BOOKS[i][1]}">${spineOf(i).html}</button>`;
  const fill = () => {
    const row = $$(".case-wood"); wide = innerWidth;
    const room = row.clientWidth - (innerWidth >= 860 ? 28 : 20);
    row.innerHTML = caseRows(room).map(({ books, left }) => `<div class="case-row">${books.map((b, n) => {
      const s = spine(b, n && n === books.length - 1 && left > 34 && !SPINES[b.i].fat && !b.name ? " leans" : "");
      return b.name ? `<div class="case-slot">${s}<b>${b.name}</b></div>` : s;
    }).join("")}</div>`).join("");
  };
  const shut = () => { if (!box) return; const b = box; box = out = null; document.documentElement.style.overflow = ""; b.close(); b.remove(); (from?.isConnected ? from : null)?.focus({ preventScroll: true }); };
  // Off the shelf: the spine moves to the middle and turns, and the cover comes round.
  const take = (i) => {
    if (out) return;
    const b = $$(`[data-take="${i}"]`), r = b.getBoundingClientRect(), w = b.offsetWidth, h = b.offsetHeight, { head, body } = tell(i), [title, by] = BOOKS[i], s = spineOf(i);
    const el = document.createElement("div"); el.className = "case-out";
    el.innerHTML = `<div class="case-dim"></div><div class="case-page"><div class="case-stage" aria-hidden="true"><div class="case-vol"><div class="${CLS(i).replace("stamped", "").replace("fat ", "").replace(/ two$/, "")} case-front${title.length > 24 ? " wordy" : ""}" style="${s.style}"><i class="head"></i><i class="foot"></i><em>${title}</em>${markOf(title)}<small>${by}</small></div><div class="case-side"><div class="${CLS(i)}" style="--H:${getComputedStyle(b).getPropertyValue("--H")};--t:${tall(i)};--in:${w}px;${s.style}">${s.html}</div></div></div></div><div class="case-told seen" role="region" aria-label="${title}">${head}${body}<button type="button" class="case-btn" data-back>${CASE.back}</button></div></div>`;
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
    box.innerHTML = `<div class="case-room"><div class="case-top"><div><div><h2>${CASE.title}</h2><p>${CASE.hint(BOOKS.length)}</p></div><button type="button" class="case-btn" data-shut>${CASE.close}</button></div></div><div class="case-wood"></div></div>`;
    document.body.append(box); box.showModal(); document.documentElement.style.overflow = "hidden"; fill();
    history.pushState({ bookcase: 1 }, ""); // so the back button of a phone closes the case and not the page
    box.addEventListener("cancel", (e) => { e.preventDefault(); out ? putBack() : history.back(); });
    box.addEventListener("click", (e) => {
      const t = e.target; if (t.closest("[data-shut]")) history.back(); else if (t.closest("[data-back]") || t.closest(".case-dim")) putBack(); else { const b = t.closest("[data-take]"); if (b) take(+b.dataset.take); }
    });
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
