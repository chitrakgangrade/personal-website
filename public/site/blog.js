// The top of the Blog page: the clock in Amsterdam and the line about what I am probably doing. The same board as the front page (src/hours/hours.html).
// Needs content.js (daysLate) and moments.js (the lines) to be loaded first.
{
  const $ = (id) => document.getElementById(id), calm = matchMedia("(prefers-reduced-motion: reduce)"), n = daysLate();
  const BOARD = ["THERE IS NO NEWSLETTER. YOU ARE WELCOME.", "SOMEBODY READ ONE TO THE END. INVESTIGATING."];
  const amsterdam = (o) => new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Amsterdam", ...o }).format(new Date());
  // The wall clock in Amsterdam. "?clock=2026-12-25T04:25" shows the page as it would look then; it only changes the words and the colour.
  const wallNow = () => {
    const set = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)$/.exec(new URLSearchParams(location.search).get("clock") ?? "");
    const p = set ? { y: +set[1], mo: +set[2], d: +set[3], h: +set[4] % 24, m: +set[5] % 60 } : Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Amsterdam", year: "numeric", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).map((x) => [x.type, +x.value]));
    const q = set ? p : { y: p.year, mo: p.month, d: p.day, h: p.hour % 24, m: p.minute };
    q.dow = new Date(Date.UTC(q.y, q.mo - 1, q.d)).getUTCDay(); // 0 is Sunday
    return q;
  };
  const F = { " ": "0000000000", ".": "0060600000", ",": "0050300000", ":": "0036360000", "'": "0005030000", 0: "3E5149453E", 1: "00427F4000", 2: "4261514946", 3: "2141454B31", 4: "1814127F10", 5: "2745454539", 6: "3C4A494930", 7: "0171090503", 8: "3649494936", 9: "064949291E", A: "7E1111117E", B: "7F49494936", C: "3E41414122", D: "7F4141221C", E: "7F49494941", F: "7F09090101", G: "3E41415132", H: "7F0808087F", I: "00417F4100", J: "2040413F01", K: "7F08142241", L: "7F40404040", M: "7F0204027F", N: "7F0408107F", O: "3E4141413E", P: "7F09090906", Q: "3E4151215E", R: "7F09192946", S: "4649494931", T: "01017F0101", U: "3F4040403F", V: "1F2040201F", W: "7F2018207F", X: "6314081463", Y: "0304780403", Z: "6151494543" };
  const strip = (s) => { const out = []; for (const c of s) { let g = (F[c] ?? F[" "]).match(/../g).map((h) => parseInt(h, 16)); if (c === " ") g = [0, 0, 0]; else { while (g.length > 1 && !g[0]) g = g.slice(1); while (g.length > 1 && !g.at(-1)) g = g.slice(0, -1); } out.push(...g, 0); } out.pop(); return out; };

  const led = $("led"), dots = $("dots"), dx = dots.getContext("2d"), COLS = 56, ROWS = 7;
  const want = new Uint8Array(COLS * ROWS), have = new Float32Array(COLS * ROWS);
  let inkNow = "#000", cell = 7, spin = 0, running = null, said = 0;
  const ledInk = () => { inkNow = getComputedStyle(document.documentElement).getPropertyValue("--ink").trim(); ledDraw(); };
  const put = (cols, at = 0) => { for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) want[y * COLS + x] = (cols[x + at] ?? 0) >> y & 1; };
  const ledDraw = () => {
    let busy = false; dx.clearRect(0, 0, dots.width, dots.height); dx.fillStyle = inkNow;
    for (let i = 0; i < want.length; i++) {
      if (have[i] !== want[i]) { const d = want[i] - have[i], v = running || calm.matches ? 1 : .09; have[i] = Math.abs(d) <= v ? want[i] : have[i] + Math.sign(d) * v; busy ||= have[i] !== want[i]; }
      const p = have[i], r = cell * .41; dx.globalAlpha = p > .5 ? 1 : .15; dx.beginPath(); dx.ellipse((i % COLS + .5) * cell, (Math.floor(i / COLS) + .5) * cell, r * Math.max(.12, Math.abs(2 * p - 1)), r, 0, 0, 7); dx.fill();
    }
    cancelAnimationFrame(spin); if (busy) spin = requestAnimationFrame(ledDraw);
  };
  const clock = () => { const t = `${amsterdam({ weekday: "short" }).toUpperCase()} ${amsterdam({ hour: "2-digit", minute: "2-digit" })}`; led.setAttribute("aria-label", `${t} in Amsterdam. Press for news.`); if (!running) { put(strip(t)); ledDraw(); } };
  const news = () => [...BOARD, n ? `THE NEXT POST IS ${n} DAYS LATE. NO PENALTY HAS BEEN ISSUED.` : "THE NEXT POST IS ON TIME. NOBODY IS MORE SURPRISED.", "THAT IS EVERYTHING THIS BOARD KNOWS."];
  const tell = (text) => {
    led.setAttribute("aria-label", text);
    if (calm.matches) { $("note").textContent = text[0] + text.slice(1).toLowerCase(); return; }
    cancelAnimationFrame(running?.id); const cols = [...Array(COLS).fill(0), ...strip(text)], t0 = performance.now(); running = { id: 0 };
    const step = (t) => { const at = Math.floor((t - t0) / 21); if (at > cols.length) { running = null; clock(); return; } put(cols, at); ledDraw(); running.id = requestAnimationFrame(step); };
    running.id = requestAnimationFrame(step);
  };
  led.addEventListener("click", () => { const list = news(); tell(list[said++ % list.length]); });
  const ledSize = () => { const w = led.clientWidth, r = Math.min(3, devicePixelRatio || 1); if (!w) return; cell = w * r / COLS; dots.width = Math.round(w * r); dots.height = Math.round(cell * ROWS); dots.style.aspectRatio = `${COLS} / ${ROWS}`; ledDraw(); };
  new ResizeObserver(ledSize).observe(led);
  const now = wallNow(), lines = MOMENTS[momentOf(now)].lines;
  $("note").textContent = `Violet, like the ink of an old rubber stamp. ${momentLine(now, Math.floor(Math.random() * lines.length))} Have a look around.`;
  ledInk(); ledSize(); clock(); setInterval(clock, 5000);
}
