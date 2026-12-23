// Play mode on the Travel page: my travels, year by year and country by country, on a map made of dots.
// It loads only when somebody presses play.

// [year, country as in ATLAS, title, line, points as [longitude, latitude]]. The order inside a year is roughly right.
// Only years I am sure of, and only things I have said myself. No months. A line may be empty: then the place speaks for itself.
const STOPS = [
  [2013, "United States", "New York", "The first one on record. It was for a conference, so technically work.", [[-74, 40.7]]],
  [2014, "Taiwan", "Taipei", "", [[121.5, 25]]],
  [2015, null, "Nothing", "Nothing on record. I assume I was somewhere.", []],
  [2016, "India", "Har Ki Dun", "The first of the big hikes. About 3,566 metres.", [[78.4, 31.1]]],
  [2016, "Sri Lanka", "Sri Lanka", "Kandy, Mirissa, Galle and Badulla.", [[80.6, 7.3], [80.5, 5.95], [80.2, 6.05], [81.05, 7]]],
  [2017, null, "The first sabbatical", "The year I learned to dive, walked to Everest Base Camp and took a very long train.", []],
  [2017, "India", "Neil Island", "Where I learned to dive.", [[93.05, 11.83]]],
  [2017, "Nepal", "Everest Base Camp", "5,364 metres. As high as I have been.", [[86.85, 28]]],
  [2017, "Russia", "Lake Baikal", "The Trans-Siberian, as far as the water.", [[104.9, 51.8]]],
  [2017, "Thailand", "Koh Tao and Koh Lipe", "The advanced course on one island, and straight on to the next.", [[99.84, 10.1], [99.3, 6.49]]],
  [2017, "Indonesia", "Nusa Penida and Komodo", "A drift dive, with sharks.", [[115.55, -8.73], [119.5, -8.55]]],
  [2018, "India", "The Andamans", "Back to dive again.", [[92.75, 11.65]]],
  [2018, "Czech Republic", "Prague and Brno", "", [[14.4, 50.1], [16.6, 49.2]]],
  [2018, "Japan", "Okinawa", "Diving straight in from the shore.", [[127.7, 26.3]]],
  [2018, "United States", "New York", "Again. Without the conference.", [[-74, 40.7]]],
  [2018, "Faroe Islands", "The Faroe Islands", "", [[-6.8, 62]]],
  [2018, "Belgium", "Brussels and Antwerp", "", [[4.35, 50.85], [4.4, 51.2]]],
  [2018, "Denmark", "Copenhagen", "", [[12.57, 55.7]]],
  [2019, "Norway", "Bergen", "", [[5.3, 60.4]]],
  [2019, "Greece", "Athens", "", [[23.7, 38]]],
  [2019, "United Kingdom", "Manchester", "The first of nine trips to the UK.", [[-2.24, 53.5]]],
  [2019, "Hungary", "Budapest", "", [[19, 47.5]]],
  [2019, "China", "China", "", [[105, 35]]],
  [2019, "United Arab Emirates", "Dubai and Abu Dhabi", "", [[55.3, 25.2], [54.4, 24.45]]],
  [2020, "Czech Republic", "Czechia, for New Year", "After that everybody stayed at home for a while.", [[14.4, 50.1]]],
  [2021, "Italy", "Rome", "The first time. This will come up again.", [[12.5, 41.9]]],
  [2021, "France", "Paris", "", [[2.35, 48.85]]],
  [2021, "Finland", "Lapland", "The northern lights turned up.", [[25.7, 66.5]]],
  [2021, "India", "Dayara Bugyal", "A meadow, at about 3,639 metres.", [[78.55, 30.85]]],
  [2021, "Maldives", "Fulidhoo", "Fifteen to twenty nurse sharks.", [[73.4, 3.68]]],
  [2022, "Germany", "Germany", "", [[11.6, 48.1]]],
  [2022, "Spain", "Spain", "The first of eight. I had found a pattern.", [[2.17, 41.4]]],
  [2022, "Portugal", "Portugal", "", [[-9.1, 38.7]]],
  [2023, "Ireland", "Dublin", "", [[-6.26, 53.35]]],
  [2023, "United Kingdom", "The UK, again", "", [[-0.1, 51.5]]],
  [2023, "Germany", "Germany, again", "", [[13.4, 52.5]]],
  [2023, "India", "Dharamshala", "", [[76.3, 32.2]]],
  [2024, "France", "France, again", "The fifth time. Nobody told me I was a regular.", [[2.35, 48.85]]],
  [2024, "India", "Guwahati and Mangaluru", "", [[91.7, 26.15], [74.85, 12.9]]],
  [2025, null, "The second sabbatical", "Eight years after the first. The list had grown.", []],
  [2025, "Sri Lanka", "Sri Lanka, again", "", [[80.6, 7.3]]],
  [2025, "Thailand", "Chiang Mai, Bangkok, Khao Lak", "And the Similan Islands, for the diving.", [[98.98, 18.8], [100.5, 13.75], [97.65, 8.65]]],
  [2025, "Singapore", "Singapore", "", [[103.8, 1.35]]],
  [2025, "Japan", "Osaka, Kyoto and Tokyo", "I collect goshuin, the stamps from shrines and temples.", [[135.5, 34.7], [139.7, 35.7]]],
  [2025, "Nepal", "Khopra Ridge and Lumbini", "A lake at 4,660 metres. Then a South Korean monastery, to sit down.", [[83.7, 28.5], [83.28, 27.48]]],
  [2025, "Switzerland", "Geneva", "", [[6.15, 46.2]]],
  [2025, "Slovenia", "Bovec", "The bike shop chose the route. It made the trip.", [[13.55, 46.34]]],
  [2025, "Croatia", "Zadar", "", [[15.23, 44.12]]],
  [2025, "Italy", "Amalfi and Naples", "I did say it would come up again.", [[14.25, 40.85], [14.6, 40.63]]],
  [2025, "United Kingdom", "The UK, for the cricket", "Test matches. They take five days and stop for tea.", [[-0.17, 51.53]]],
  [2025, "Ireland", "Dublin and Cork", "", [[-6.26, 53.35], [-8.47, 51.9]]],
  [2025, "Portugal", "The Algarve", "", [[-7.93, 37.02], [-8.25, 37.09]]],
  [2025, "Iceland", "Iceland", "", [[-21.9, 64.15]]],
  [2025, "United States", "The United States", "", [[-87.6, 41.9]]],
  [2025, "Malaysia", "Langkawi and Kuala Lumpur", "", [[99.8, 6.35], [101.7, 3.14]]],
  [2026, "Italy", "Italy, again", "Nine times now.", [[12.5, 41.9]]],
  [2026, "Austria", "Salzburg and Mühlbach", "Dramatic mountains and almost nobody there.", [[13.05, 47.8], [13.13, 47.38]]],
  [2026, "Spain", "Alicante and Altea", "", [[-0.48, 38.35], [-0.05, 38.6]]],
];
const YEARS_OFF = [2017, 2025];
const HOMES = [["India", [78.5, 22]], ["Netherlands", [4.9, 52.37]]];
const LAST_LINE = ["That is all of it, so far", "35 countries. Two of them are home."];
// The railway, up to the lake.
const RAILWAY = [[60.6, 56.85], [65.5, 57.15], [73.4, 55], [82.9, 55], [92.9, 56], [98, 55.9], [101.6, 56.1], [104.3, 52.3], [104.9, 51.8]];

if (typeof window !== "undefined") window.playTravels = ({ glyph, lit, calm, from }) => {
  const el = document.createElement("dialog"); el.className = "play"; el.setAttribute("aria-label", "My travels, year by year");
  const years = [...new Set(STOPS.map((s) => s[0]))], scenes = [...STOPS, [null, null, ...LAST_LINE, []]], N = scenes.length;
  el.innerHTML = `<div class="play-top"><div id="play-year"></div><p id="play-count"></p><button type="button" data-play="close" aria-label="Close">✕</button></div>
    <canvas aria-hidden="true"></canvas>
    <div class="play-say" role="status"><span class="play-seal"></span><div><b></b><p></p></div></div>
    <div class="play-bar"><div class="play-years">${years.map((y) => `<button type="button" data-year="${y}" class="${YEARS_OFF.includes(y) ? "off" : ""}" aria-label="Go to ${y}"><i></i><span>’${String(y).slice(2)}</span></button>`).join("")}</div>
    <div class="play-keys"><button type="button" data-play="back" aria-label="Previous stop">←</button><button type="button" data-play="go" class="main"></button><button type="button" data-play="on" aria-label="Next stop">→</button></div></div>`;
  document.body.append(el);
  const q = (s) => el.querySelector(s), cv = q("canvas"), x = cv.getContext("2d");
  const land = Uint8Array.from(atob(WORLD.bits), (c) => c.charCodeAt(0)), isLand = (c, r) => { if (c < 0 || r < 0 || c >= WORLD.cols || r >= WORLD.rows) return false; const n = r * WORLD.cols + c; return land[n >> 3] >> (n & 7) & 1; };
  const merc = ([lon, lat]) => [lon, 180 / Math.PI * Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360))];
  const P = scenes.map((s) => s[4].map(merc)), rail = RAILWAY.map(merc), homes = HOMES.map((h) => merc(h[1]));
  let W = 0, H = 0, R = 1, at = 0, playing = false, held = 0, last = 0, cam = null, trip = null, born = 0, frame = 0;

  // Where the camera wants to be for a scene: close enough to know where you are, far enough to see the neighbours.
  const whole = () => (W > 700 ? { x: 14, y: 34, z: Math.min(W / 285, H / 122) } : { x: 24, y: 30, z: W / 236 });
  const aim = (i) => {
    if (!P[i].length) return whole();
    const xs = P[i].map((p) => p[0]), ys = P[i].map((p) => p[1]), rails = scenes[i][1] === "Russia"; if (rails) { xs.push(66); ys.push(rail[0][1]); }
    const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
    return { x: (Math.max(...xs) + Math.min(...xs)) / 2, y: (Math.max(...ys) + Math.min(...ys)) / 2, z: Math.min(Math.min(W, H * 1.3) / Math.max(34, w * 1.6), H / Math.max(22, h * 1.8)) };
  };
  const ease = (t) => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
  const fly = (to) => {
    if (calm.matches || !cam) { cam = to; trip = null; return; }
    const far = Math.hypot(to.x - cam.x, to.y - cam.y), mid = Math.min(cam.z, to.z, .75 * W / Math.max(1, far));
    trip = { a: { ...cam }, b: to, mid: Math.log(mid), t: 0, long: Math.min(1500, 650 + far * 9) };
  };
  const move = (dt) => {
    if (!trip) return; trip.t = Math.min(1, trip.t + dt / trip.long); const t = ease(trip.t), a = Math.log(trip.a.z), b = Math.log(trip.b.z), line = a + (b - a) * t, dip = Math.max(0, (a + b) / 2 - trip.mid);
    cam = { x: trip.a.x + (trip.b.x - trip.a.x) * t, y: trip.a.y + (trip.b.y - trip.a.y) * t, z: Math.exp(line - dip * 4 * t * (1 - t)) }; if (trip.t === 1) trip = null;
  };
  const px = (p) => [(p[0] - cam.x) * cam.z + W / 2, (cam.y - p[1]) * cam.z + H / 2];

  const draw = (now) => {
    const css = getComputedStyle(el), ink = css.color, red = css.getPropertyValue("--red").trim(); x.setTransform(R, 0, 0, R, 0, 0); x.clearRect(0, 0, W, H);
    // The dots belong to the map, not to the screen. Zooming in lets the ones in between grow.
    const min = W > 700 ? 4.4 : 3; let step = 1; while (step * WORLD.step * cam.z < min) step *= 2;
    const gap = step * WORLD.step * cam.z, grow = Math.min(1, (gap - min) / min), big = Math.min(gap * .34, 4.4);
    const c0 = Math.floor((cam.x - W / 2 / cam.z - WORLD.x) / WORLD.step / step) * step, c1 = (cam.x + W / 2 / cam.z - WORLD.x) / WORLD.step, r0 = Math.floor((WORLD.y - cam.y - H / 2 / cam.z) / WORLD.step / step) * step, r1 = (WORLD.y - cam.y + H / 2 / cam.z) / WORLD.step;
    x.fillStyle = ink; x.globalAlpha = .5;
    for (const fine of [false, true]) { const s = fine ? big * grow : big; if (s < .3) continue; x.beginPath(); for (let r = r0; r <= r1; r += step) for (let c = c0; c <= c1; c += step) { if (((c / step & 1) || (r / step & 1) ? true : false) !== fine || !isLand(c, r)) continue; const X = (WORLD.x + c * WORLD.step - cam.x) * cam.z + W / 2, Y = (cam.y - WORLD.y + r * WORLD.step) * cam.z + H / 2; x.moveTo(X + s, Y); x.arc(X, Y, s, 0, 7); } x.fill(); }
    x.globalAlpha = 1;
    const y = scenes[at][0], off = YEARS_OFF.includes(y), age = calm.matches ? 1e4 : now - born;
    // In a year off the stops hang together, so they get a trail.
    const trail = (pts, part) => { const seg = []; let sum = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); sum += d; } let left = sum * part, carry = 0; x.beginPath(); for (let i = 0; i < seg.length && left > 0; i++) { const d = Math.min(seg[i], left); for (let k = carry; k < d; k += 7) { const f = k / seg[i], X = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, Y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f; if (X > -9 && Y > -9 && X < W + 9 && Y < H + 9) { x.moveTo(X + 1.7, Y); x.arc(X, Y, 1.7, 0, 7); } carry = k + 7 - seg[i]; } carry = Math.max(0, carry); left -= seg[i]; } x.fill(); };
    x.fillStyle = red;
    if (off) { const done = []; let now1 = null; for (let i = 0; i <= at; i++) if (scenes[i][0] === y && P[i].length) { if (i === at) now1 = [done.at(-1), ...P[i]].filter(Boolean); else done.push(...P[i]); } x.globalAlpha = .75; if (done.length > 1) trail(done.map(px), 1); if (now1?.length > 1) trail(now1.map(px), Math.min(1, age / 1300)); x.globalAlpha = 1; }
    if (scenes[at][1] === "Russia") { x.fillStyle = ink; trail(rail.map(px), Math.min(1, age / 2600)); x.fillStyle = red; }
    const spot = (p, s) => { const [X, Y] = px(p); if (X < -20 || Y < -20 || X > W + 20 || Y > H + 20) return; x.beginPath(); x.arc(X, Y, s, 0, 7); x.fill(); };
    const small = Math.max(2.4, Math.min(5, cam.z * .8)); for (let i = 0; i < at; i++) for (const p of P[i]) spot(p, small); if (at === N - 1) for (const p of homes) spot(p, small * 1.7);
    const pop = Math.max(0, Math.min(1, (age - 260) / 420)), big1 = 8 * (1 + Math.sin(pop * Math.PI) * .7) * pop; for (const p of P[at]) { spot(p, big1); const ring = (age - 500) % 1700 / 1700; if (age > 500 && !calm.matches) { const [X, Y] = px(p); x.strokeStyle = red; x.lineWidth = 2; x.globalAlpha = 1 - ring; x.beginPath(); x.arc(X, Y, 8 + ring * 26, 0, 7); x.stroke(); x.globalAlpha = 1; } }
  };

  const time = (i) => { const n = scenes[i][3].length; return !scenes[i][1] && scenes[i][0] !== 2015 ? 4000 : n ? Math.max(2100, 950 + n * 37) : 1300; };
  const show = (i) => {
    at = Math.max(0, Math.min(N - 1, i)); held = 0; born = performance.now(); const [y, country, title, line] = scenes[at], a = ATLAS.find((c) => c[0] === country), off = YEARS_OFF.includes(y), end = at === N - 1;
    el.classList.toggle("off", off); el.classList.toggle("chapter", !country);
    if (q("#play-year").dataset.y !== String(y)) { q("#play-year").dataset.y = y; q("#play-year").innerHTML = lit(end ? "HOME" : String(y)); }
    const seen = new Set(STOPS.slice(0, at + 1).map((s) => s[1]).filter(Boolean)); if (end) for (const h of HOMES) seen.add(h[0]); q("#play-count").textContent = `${seen.size} ${seen.size === 1 ? "country" : "countries"}`;
    const say = q(".play-say"); say.querySelector("b").textContent = title; say.querySelector("p").textContent = line;
    const k = ATLAS.indexOf(a), seal = q(".play-seal"); seal.className = `play-seal seal sh${(k * 7 + 3) % 5}`; seal.hidden = !a; seal.innerHTML = a ? glyph(a) : "";
    if (!calm.matches) { say.lastElementChild.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 360, easing: "ease-out" }); if (a) seal.animate([{ opacity: 0, transform: "scale(2.1) rotate(9deg)" }, { opacity: 1, transform: "scale(.93) rotate(-4deg)", offset: .7 }, { opacity: 1, transform: "rotate(-3deg)" }], { duration: 480, delay: 260, fill: "backwards", easing: "cubic-bezier(.5, 0, .3, 1)" }); }
    for (const b of el.querySelectorAll("[data-year]")) { const by = +b.dataset.year, mine = STOPS.filter((s) => s[0] === by), from1 = STOPS.indexOf(mine[0]); b.style.setProperty("--p", Math.max(0, Math.min(1, (at - from1 + 1) / mine.length))); if (by === y) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); }
    q('[data-play="back"]').disabled = !at; q('[data-play="on"]').disabled = end; fly(aim(at)); keys();
  };
  const keys = () => { const b = q('[data-play="go"]'), end = at === N - 1; b.textContent = end ? "Again" : playing ? "Pause" : "Play"; };
  const go = (on) => { playing = on; keys(); };
  const step = (n) => { go(false); show(at + n); };
  const size = () => { const b = cv.getBoundingClientRect(); W = b.width; H = b.height; R = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(W * R); cv.height = Math.round(H * R); if (cam) { trip = null; cam = aim(at); } };
  const run = (now) => { const dt = Math.min(60, now - last); last = now; move(dt); if (playing) { held += dt; if (held > time(at)) { if (at < N - 1) show(at + 1); else go(false); } } if (W) draw(now); frame = requestAnimationFrame(run); };
  const close = () => { cancelAnimationFrame(frame); removeEventListener("resize", size); document.documentElement.classList.remove("playing"); el.remove(); from?.focus({ preventScroll: true }); };
  const main = () => { if (at === N - 1) { show(0); go(!calm.matches); } else go(!playing); };
  el.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) { if (e.target === cv) main(); return; } if (b.dataset.year) { show(STOPS.findIndex((s) => s[0] === +b.dataset.year)); return; } ({ close: () => el.close(), back: () => step(-1), on: () => step(1), go: main })[b.dataset.play](); });
  el.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") step(1); else if (e.key === "ArrowLeft") step(-1); else if (e.key === " " && e.target.tagName !== "BUTTON") main(); else return; e.preventDefault(); e.stopPropagation(); });
  el.addEventListener("close", close); addEventListener("resize", size);
  document.documentElement.classList.add("playing"); el.showModal(); size(); cam = whole(); show(0); go(!calm.matches); q('[data-play="go"]').focus({ preventScroll: true }); last = performance.now(); frame = requestAnimationFrame(run);
};
