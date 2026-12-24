// One quiet minute, an easter egg on every page. Type "om", or press the small dot in the footer.
// The page goes still, one dot breathes for sixty seconds, then a few words about why. Nothing starts by itself, nothing is fetched.
// Empty fields in WORDS are skipped on purpose: they are filled in only when Chitrak has written them.
const QUIET = {
  label: "One quiet minute",
  mark: "Take a minute",
  seconds: 60,
  stop: "Press anywhere, or Escape, to come back.",
  end: "That was the minute. It was in the diary, naturally.",
  intro: "I do Transcendental Meditation, and I do quite a lot of it. I finished a meditation course during my 2025 break.",
  helps: "",
  thoughts: "",
  books: [["Why Buddhism Is True", "Robert Wright", "I’d put this in life changing categories for me. It’s not really about Buddhism."]],
};
(() => {
  if (typeof document === "undefined" || window.__quiet) return;
  window.__quiet = true;
  const css = `
.q-dot-btn { display: inline-flex; align-items: center; gap: 7px; margin: 0 0 0 18px; padding: 8px 0; border: 0; background: none; color: inherit; font: inherit; opacity: .7; cursor: pointer; transition: opacity 200ms; }
.q-dot-btn::before { content: ""; width: 8px; height: 8px; border-radius: 50%; background: currentColor; flex: none; }
.q-dot-btn:hover, .q-dot-btn:focus-visible { opacity: 1; text-decoration: underline; text-underline-offset: .2em; text-decoration-thickness: 1px; }
.q-cover { position: fixed; inset: 0; z-index: 2147483000; display: flex; overflow-y: auto; padding: 24px; box-sizing: border-box; text-align: center; cursor: pointer; opacity: 0; transition: opacity 900ms; font-family: inherit; font-size: 18px; line-height: 1.5; }
.q-cover.on { opacity: 1; }
.q-cover:focus { outline: none; }
.q-in { margin: auto; display: grid; justify-items: center; gap: 32px; max-width: 34em; }
.q-dot { width: min(46vmin, 320px); aspect-ratio: 1; border-radius: 50%; background: currentColor; transform: scale(.3); }
.q-cover.on .q-dot { animation: q-breathe 10s ease-in-out infinite; }
.q-cover.done .q-dot { animation: none; transform: scale(.3); transition: transform 1200ms; }
@keyframes q-breathe { 0%, 100% { transform: scale(.3); } 50% { transform: scale(1); } }
.q-say { margin: 0; min-height: 3.2em; font-size: clamp(20px, 16px + .8vw, 26px); line-height: 1.3; letter-spacing: -.02em; font-weight: 560; text-wrap: balance; }
.q-say small { display: block; margin-top: 6px; font-size: 16px; font-weight: 450; }
.q-note { display: grid; gap: 12px; font-size: 18px; line-height: 1.5; text-align: left; text-wrap: pretty; }
.q-note p { margin: 0; }
.q-note b { font-weight: 620; }
@media (prefers-reduced-motion: reduce) { .q-cover { transition: none; } .q-dot, .q-cover.on .q-dot { transform: scale(.65); animation: none; } }`;
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const notes = () => [QUIET.intro, QUIET.helps, QUIET.thoughts].filter(Boolean).map((t) => `<p>${esc(t)}</p>`).join("") +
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
  const finish = () => {
    stop();
    cover.classList.add("done");
    cover.querySelector(".q-say").textContent = QUIET.end;
    cover.querySelector(".q-in").insertAdjacentHTML("beforeend", `<div class="q-note">${notes()}</div>`);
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
    cover.innerHTML = `<div class="q-in"><div class="q-dot" aria-hidden="true"></div><p class="q-say" aria-hidden="true"></p><p class="q-live" role="status" style="position:absolute;left:-9999px">${QUIET.label}. ${QUIET.stop}</p></div>`;
    cover.addEventListener("click", close);
    document.body.append(cover);
    cover.offsetWidth; // so the fade has a start
    cover.classList.add("on"); cover.focus({ preventScroll: true });
    left = QUIET.seconds; tick(); timer = setInterval(tick, 1000);
  };

  // Find: a small labelled mark at the end of every footer (and under the text on the 404 page), plus typing the word "om".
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
    b.type = "button"; b.className = "q-dot-btn"; b.textContent = QUIET.mark; b.title = QUIET.label;
    b.addEventListener("click", () => open(b));
    return b;
  };
  styled();
  const feet = document.querySelectorAll("footer");
  if (feet.length) feet.forEach((f) => (f.querySelector("span") || f).append(mark()));
  else (document.querySelector("main") || document.body).append(mark());
})();
