// One quiet minute, an easter egg on every page. Type "om", or press "Take a minute" in the footer.
// The page goes still, one dot breathes for sixty seconds, then a few words about why. Nothing starts by itself, nothing is fetched.
// Empty fields in QUIET are skipped on purpose: "helps" and "thoughts" show only once they are written.
const QUIET = {
  label: "One quiet minute",
  mark: "Take a minute",
  seconds: 60,
  stop: "Press anywhere, or Escape, to come back.",
  more: "Read more",
  close: "Back to the page",
  end: "That was the minute. It was in the diary, naturally.",
  why: "Why is this on a site about work, walking and books? Because it is a real part of my days, and a site that left it out would be a poor likeness.",
  // The journey, in order. Only things already said in public.
  steps: [
    ["Now", "I do Transcendental Meditation, and I do quite a bit of it."],
    ["2025", "I finished a meditation course during my break."],
    ["2025", "After the Khopra trek in Nepal I stayed in a South Korean monastery in Lumbini. “Truly incredible. I would recommend it highly, but also not for everyone.”"],
  ],
  helps: "",
  thoughts: "",
  books: [["Why Buddhism Is True", "Robert Wright", "I’d put this in life changing categories for me. It’s not really about Buddhism."]],
};
(() => {
  if (typeof document === "undefined" || window.__quiet) return;
  window.__quiet = true;
  const css = `
.q-link { display: inline; margin: 0; padding: 0; border: 0; background: none; color: inherit; font: inherit; white-space: nowrap; cursor: pointer; text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: .2em; text-decoration-color: color-mix(in srgb, currentColor 45%, transparent); }
.q-link:hover, .q-link:focus-visible { text-decoration-color: currentColor; }
.q-cover { position: fixed; inset: 0; z-index: 2147483000; display: flex; overflow-y: auto; padding: 24px; box-sizing: border-box; text-align: center; cursor: pointer; opacity: 0; transition: opacity 900ms; font-family: inherit; font-size: 18px; line-height: 1.5; }
.q-cover.on { opacity: 1; }
.q-cover:focus { outline: none; }
.q-in { margin: auto; display: grid; justify-items: center; gap: 32px; width: 100%; max-width: 34em; }
.q-dot { width: min(46vmin, 320px); aspect-ratio: 1; border-radius: 50%; background: currentColor; transform: scale(.3); }
.q-cover.on .q-dot { animation: q-breathe 10s ease-in-out infinite; }
.q-say { margin: 0; min-height: 3.2em; font-size: clamp(20px, 16px + .8vw, 26px); line-height: 1.3; letter-spacing: -.02em; font-weight: 560; text-wrap: balance; }
.q-say small { display: block; margin-top: 6px; font-size: 16px; font-weight: 450; }
/* After the minute: one left-aligned column, small dot, even spacing. */
.q-cover.done { text-align: left; cursor: default; }
.q-cover.done .q-in { justify-items: start; margin: max(6vh, 16px) auto auto; gap: 20px; }
.q-cover.done .q-dot { width: 14px; animation: none; transform: none; }
.q-cover.done .q-say { min-height: 0; }
.q-note { display: grid; gap: 16px; font-size: 18px; line-height: 1.5; text-wrap: pretty; }
.q-note p, .q-note ol { margin: 0; }
.q-note ol { padding: 0; list-style: none; display: grid; gap: 12px; }
.q-note b { font-weight: 620; }
.q-note .q-when { display: block; font-size: 14px; letter-spacing: .04em; text-transform: uppercase; opacity: .75; }
.q-back { font-size: 16px; }
/* A quiet peek under the count: two lines that fade out, and a link. A fixed height, so nothing jumps. */
.q-peek { display: block; margin: 0; padding: 0; border: 0; background: none; color: inherit; font: inherit; font-size: 16px; line-height: 1.45; text-align: inherit; cursor: pointer; width: 100%; max-width: 26em; }
.q-peek-text { display: block; height: 2.9em; overflow: hidden; opacity: .8; -webkit-mask-image: linear-gradient(#000 35%, transparent); mask-image: linear-gradient(#000 35%, transparent); }
.q-peek-more { display: inline-block; margin-top: 2px; text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: .2em; }
.q-peek:focus-visible { outline: 1px solid currentColor; outline-offset: 6px; }
@keyframes q-breathe { 0%, 100% { transform: scale(.3); } 50% { transform: scale(1); } }
@media (prefers-reduced-motion: reduce) { .q-cover { transition: none; } .q-dot, .q-cover.on .q-dot { transform: scale(.65); animation: none; } .q-cover.done .q-dot { transform: none; } }`;
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const notes = () => `<p><b>${esc(QUIET.why)}</b></p>` +
    (QUIET.steps.length ? `<ol>${QUIET.steps.map(([when, t]) => `<li><span class="q-when">${esc(when)}</span>${esc(t)}</li>`).join("")}</ol>` : "") +
    [QUIET.helps, QUIET.thoughts].filter(Boolean).map((t) => `<p>${esc(t)}</p>`).join("") +
    (QUIET.books.length ? `<p>${QUIET.books.map(([t, by, why]) => `<b>${esc(t)}</b>, by ${esc(by)}. ${esc(why)}`).join("</p><p>")}</p>` : "");

  const styled = () => { if (document.getElementById("q-css")) return; const s = document.createElement("style"); s.id = "q-css"; s.textContent = css; document.head.append(s); };
  let cover = null, timer = 0, left = 0, from = null;
  const solid = (c) => (c && c !== "transparent" && !/rgba\(.*,\s*0\)$/.test(c) ? c : "");
  const colours = () => {
    const b = getComputedStyle(document.body), h = getComputedStyle(document.documentElement);
    return [solid(b.backgroundColor) || solid(h.backgroundColor) || "#fff", b.color];
  };
  const stop = () => { clearInterval(timer); timer = 0; };
  const close = () => {
    if (!cover) return;
    stop();
    const gone = cover; cover = null; gone.classList.remove("on");
    setTimeout(() => gone.remove(), 950);
    (from?.isConnected ? from : null)?.focus({ preventScroll: true });
  };
  // Ends the count and shows the words. They stay until the visitor closes them.
  const finish = () => {
    if (!cover || cover.classList.contains("done")) return;
    stop();
    cover.classList.add("done");
    cover.querySelector(".q-say").textContent = QUIET.end;
    cover.querySelector(".q-peek")?.remove();
    cover.querySelector(".q-in").insertAdjacentHTML("beforeend", `<div class="q-note">${notes()}</div><button type="button" class="q-link q-back">${QUIET.close}</button>`);
    cover.querySelector(".q-back").addEventListener("click", close);
    cover.querySelector(".q-live").textContent = QUIET.end;
  };
  const tick = () => {
    cover.querySelector(".q-say").innerHTML = `${left} <small>${QUIET.stop}</small>`;
    if (!left--) finish();
  };
  const open = (origin) => {
    if (cover) return;
    styled();
    from = origin || document.activeElement;
    const [bg, ink] = colours();
    cover = document.createElement("div");
    cover.className = "q-cover"; cover.tabIndex = -1; cover.setAttribute("role", "dialog"); cover.setAttribute("aria-modal", "true"); cover.setAttribute("aria-label", QUIET.label);
    cover.style.background = bg; cover.style.color = ink;
    // The count is for the eyes only. A screen reader hears the start and the end, not sixty numbers.
    cover.innerHTML = `<div class="q-in"><div class="q-dot" aria-hidden="true"></div><p class="q-say" aria-hidden="true"></p><button type="button" class="q-peek"><span class="q-peek-text">${esc(QUIET.why)}</span><span class="q-peek-more">${QUIET.more}</span></button><p class="q-live" role="status" style="position:absolute;left:-9999px">${QUIET.label}. ${QUIET.stop}</p></div>`;
    // A press leaves during the count. Once the words show, only the button or Escape closes, so a stray tap doesn't lose them.
    cover.addEventListener("click", () => { if (!cover.classList.contains("done")) close(); });
    cover.querySelector(".q-peek").addEventListener("click", (e) => { e.stopPropagation(); finish(); });
    document.body.append(cover);
    cover.offsetWidth; // so the fade has a start
    cover.classList.add("on"); cover.focus({ preventScroll: true });
    left = QUIET.seconds; tick(); timer = setInterval(tick, 1000);
  };

  // Find: a labelled link-style mark in every footer (under the text on the 404 page), plus typing the word "om".
  // The typed word only counts when it stands alone: any other key, a pause, or a longer word (from, some) resets it.
  let typed = "", at = 0, wait = 0;
  addEventListener("keydown", (e) => {
    if (e.key === "Escape") return close();
    if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
    const t = e.target;
    if (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    const now = Date.now();
    const k = e.key.toLowerCase();
    typed = /[a-z]/.test(k) ? (now - at < 1500 ? typed : "") + k : "";
    at = now;
    clearTimeout(wait);
    // Wait a beat, so "omg" or "omen" does not open it: only "om" and then a pause does.
    if (typed === "om") wait = setTimeout(() => { if (typed === "om") { typed = ""; open(); } }, 600);
  });
  addEventListener("hashchange", close);
  const mark = () => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "q-link"; b.textContent = QUIET.mark; b.title = QUIET.label;
    b.addEventListener("click", () => open(b));
    return b;
  };
  styled();
  const feet = document.querySelectorAll("footer");
  if (feet.length) feet.forEach((f) => {
    // It sits with the footer links, as one of them. The front page fills its links in later, so put it back if they are rewritten.
    const nav = f.querySelector("nav") || f;
    const b = mark();
    nav.append(b);
    if (typeof MutationObserver !== "undefined" && nav !== f) new MutationObserver(() => { if (b.parentNode !== nav) nav.append(b); }).observe(nav, { childList: true });
  });
  else {
    const p = document.createElement("p");
    p.append(mark());
    (document.querySelector("main") || document.body).append(p);
  }
})();
