// Shows the game. The rules are in rules.js, the words in story.js and the drawings in art.js.
{
  const $ = (id) => document.getElementById(id), between = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), any = (l) => l[Math.floor(Math.random() * l.length)];
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches || location.hash === "#quick", esc = (s) => String(s).slice(0, 14).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt()};`);
  const cell = (n) => { const r = Math.floor((n - 1) / 10), c = (n - 1) % 10; return [(r % 2 ? 9 - c : c) * 100 + 50, 1000 - r * 100 - 50]; };
  const store = (key, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(key) ?? "null"); v === null ? localStorage.removeItem(key) : localStorage.setItem(key, JSON.stringify(v)); } catch { return null; } };
  const KEY = "karma-97b", ROOM = "karma-97-room"; let past = { lives: 0, as: "person", best: 0, owed: null, level: 1, seen: [], ends: [], ...store(KEY) };
  // Dilemmas that have since been taken out are forgotten here too.
  const exists = (id) => STORY.some((s) => s.id === id); past.ends = past.ends.filter((x) => exists(x.split(".")[0])); past.seen = past.seen.filter(exists); if (past.owed && !exists(past.owed.id)) past.owed = null;
  const remember = () => store(KEY, past), TOTAL = STORY.length * 2, SHARE = "https://chitrakgangrade.github.io/personal-website/play/97/";

  // ---------- who presses what ----------
  // Everything anybody presses goes in one list. Two phones share the seed and the list, so they show the same game.
  let mode = "solo", level = 1, seen = [], me = 0, seed = 0, names = [], log = [], at97 = 0, waiting = null, link = null;
  const catchingUp = () => at97 < log.length - 1, quick = () => calm || catchingUp(), wait = (ms) => new Promise((r) => setTimeout(r, quick() ? (catchingUp() ? 0 : Math.min(ms, 60)) : ms));
  const mine = (p) => mode !== "link" || !p || p.i === me, share = () => { if (mode === "day") store(DAY, { ...store(DAY), log }); if (mode === "link") { store(ROOM, { ...store(ROOM), seed, names, log, level, seen }); link?.send(); } };
  /** Waits for player p to press something. set(press) shows the buttons, and hands over what was pressed. */
  const take = (p, set) => at97 < log.length ? Promise.resolve(log[at97++]) : new Promise((done) => {
    let open = true; waiting = () => { if (at97 < log.length) { waiting = null; open = false; done(log[at97++]); } };
    set((v) => { if (open && waiting && mine(p) && at97 === log.length) { log.push(v); share(); waiting(); } }, mine(p));
  });
  const button = (p, el, v = "next") => take(p, (press, ok) => { el.disabled = !ok; if (ok) { el.onclick = () => press(v); el.focus({ preventScroll: true }); } else el.textContent = `Waiting for ${p.label}`; });

  // ---------- sound: small, made here, and easy to switch off ----------
  let loud = true, ear = null;
  const tone = (f, d = .1, kind = "triangle", v = .12, to = f, later = 0) => {
    if (!loud || !ear) return; const t = ear.currentTime + later, o = ear.createOscillator(), g = ear.createGain();
    o.type = kind; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ear.destination); o.start(t); o.stop(t + d);
  };
  const SOUND = {
    dice: () => [0, .07, .15, .22].forEach((t) => tone(between(180, 320), .04, "square", .05, 120, t)), hop: (i) => tone(330 + i * 26, .07, "triangle", .1),
    climb: () => [0, 1, 2, 3, 4].forEach((i) => tone([392, 440, 523, 587, 784][i], .16, "triangle", .11, [392, 440, 523, 587, 784][i], i * .09)),
    stamp: () => { tone(110, .16, "sine", .4, 45); tone(900, .03, "square", .04, 200); }, page: () => tone(700, .06, "sine", .05, 1200),
    hiss: () => { for (let i = 0; i < 14; i++) tone(between(2600, 5200), .05, "sawtooth", .012, 3000, i * .045); tone(70, .7, "sawtooth", .07, 48); },
    slide: (d) => tone(880, d, "triangle", .13, 90), bump: () => tone(120, .3, "sine", .4, 40), end: () => [392, 370, 349, 262].forEach((f, i) => tone(f, i === 3 ? .9 : .28, "triangle", .13, f, i * .3)),
  };

  // ---------- the painted cloth ----------
  const CLOTHS = [CLOTH, "#f6cf8f", "#f3b8a6", "#bfdcc3", "#fdeccb", "#b9cfe0"];
  const MOTIF = {
    lotus: times(5, (i) => at(0, 14, 1, -60 + i * 30, path("M0 0C-9 -12 -7 -26 0 -34C7 -26 9 -12 0 0Z", PINK, 2.4))), sun: times(8, (i) => at(0, 0, 1, i * 45, path("M-6 -17L0 -31L6 -17Z", RED, 2))) + circ(0, 0, 15, GOLD, 2.6),
    fish: path("M-26 0C-12 -20 14 -18 22 0C14 18 -12 20 -26 0ZM20 0L36 -13V13Z", "#4d8fb0", 2.6) + circ(-14, -3, 3, INK, 0), tree: line("M0 30V4", 5, BROWN) + circ(0, -8, 20, LEAF, 2.6) + times(4, (i) => circ([-9, 8, 0, -2][i], [-12, -8, -20, 2][i], 3, RED, 0)),
    moon: path("M10 -24A24 24 0 1 0 10 24A19 19 0 1 1 10 -24Z", "#ffe9b0", 2.6), leaf: path("M0 28C-24 6 -18 -20 0 -32C18 -20 24 6 0 28Z", LEAF, 2.6) + line("M0 26V-18", 2.4),
    pot: path("M-12 -26H12L9 -16C30 -8 26 26 0 28C-26 26 -30 -8 -9 -16Z", "#c9702f", 2.6) + line("M-19 4q19 9 38 0", 2.4, GOLD), bird: at(-4, 0, .5, 0, P.pigeon()),
  };
  const MOTIFS = { 4: "tree", 9: "fish", 18: "lotus", 23: "bird", 30: "pot", 35: "sun", 42: "leaf", 47: "fish", 55: "moon", 59: "lotus", 64: "tree", 69: "pot", 76: "bird", 83: "sun", 88: "leaf", 94: "lotus" };
  const ladder = (a, b, i, u = 1) => {
    const [x0, y0] = cell(a), [x1, y1] = cell(b), dx = (x1 - x0) * u, dy = (y1 - y0) * u, d = Math.hypot(dx, dy), c = [BLUE, RED, LEAF, "#6b4a93"][i % 4], n = Math.max(1, Math.round(d / 44));
    return at(x0, y0, 1, Math.atan2(dy, dx) * 180 / Math.PI + 90, times(n, (j) => path(`M-24 ${-(j + .5) * d / n - 6}h48v12h-48Z`, GOLD, 3)) + [-1, 1].map((s) => path(`M${s * 26 - 7} 16V${-d - 16}h14V16Z`, c, 3.4) + circ(s * 26, -d - 20, 9, GOLD, 3)).join(""));
  };
  function cloth() {
    const petal = (x, y, r) => at(x, y, 1, r, path("M-20 0C-20 -20 -7 -27 0 -32C7 -27 20 -20 20 0Z", GOLD, 2.4) + path("M-9 0C-9 -10 -3 -14 0 -17C3 -14 9 -10 9 0Z", RED, 0));
    const edge = times(25, (i) => petal(i * 43.4 - 21, -3, 0) + petal(i * 43.4 - 21, 1003, 180)) + times(24, (i) => petal(-3, i * 43.4 + 1, -90) + petal(1003, i * 43.4 + 1, 90));
    const squares = times(100, (i) => { const n = i + 1, [x, y] = cell(n), f = n === 97 ? "#e2574c" : n === 100 ? GOLD : CLOTHS[(i * 7 + Math.floor(i / 10) * 3) % 6]; return `<g>${box(x - 50, y - 50, 100, 100, f, 0, 3)}${MOTIFS[n] ? `<g opacity=".8">${at(x + 12, y + 12, .84, 0, MOTIF[MOTIFS[n]])}</g>` : ""}${word(n, x - 42, y - 12, 38, n === 97 ? WHITE : "#5d2a1c", "start")}</g>`; });
    const dome = (x, s, c) => at(x, -34, s, 0, box(-40, -52, 80, 56, CLOTH, 0) + path("M-20 4V-22C-20 -42 20 -42 20 -22V4Z", BLUE) + path("M-50 -52C-54 -92 -16 -98 0 -128C16 -98 54 -92 50 -52Z", c) + line("M0 -128V-146", 5) + circ(0, -148, 6, GOLD));
    const top = `${[[80, 0], [250, 14], [760, 10], [930, -4]].map(([x, d]) => path(`M${x - 64} ${-60 + d}c-26 -4 -20 -32 6 -30c4 -26 44 -28 52 -6c22 -10 44 8 34 24c14 10 2 20 -10 18Z`, WHITE, 3)).join("")}${dome(410, .72, PINK)}${dome(610, .72, PINK)}${dome(510, 1, GOLD)}`;
    return `${top}${box(-44, -38, 1088, 1082, RED, 14, 5)}${edge}${squares}${box(0, 0, 1000, 1000, "none", 0, 6)}<g id="ladders"></g><g id="snakes"></g><g id="big"></g><g id="pieces"></g><g id="over"></g>`;
  }


  // ---------- the pieces, the lamp, the scales and the snake at 97 ----------
  let made = [], spot = [], clerkMood = "bored", big = 0, skins = 0;
  const el = (id) => { const g = document.createElementNS("http://www.w3.org/2000/svg", "g"); $(id).append(g); return g; };
  const off = (p) => (p.i - (spot.length - 1) / 2) * 20 + 6;
  const place = (p, x, y, s = 1, r = 0) => spot[p.i].setAttribute("transform", `translate(${x + off(p)} ${y}) rotate(${r}) scale(${s * 1.02})`);
  const dress = (p, mood = "smile") => { spot[p.i].innerHTML = piece(p.kind, p.age, mood); };
  const stand = (p, n = p.at) => { const [x, y] = cell(n); place(p, x, y + 40); };
  const glide = (ms, f) => new Promise((r) => { if (quick()) { f(1); return r(); } const t0 = performance.now(), go = (t) => { const u = Math.max(0, Math.min(1, (t - t0) / ms)); f(u); u < 1 ? requestAnimationFrame(go) : r(); }; requestAnimationFrame(go); });
  const soft = (u) => u * u * (3 - 2 * u);
  function says(text, m = "bored") { $("says").textContent = text; if (m !== clerkMood) { clerkMood = m; $("clerk").innerHTML = clerk(m); } }
  const bigLine = (n) => {
    const [hx, hy] = cell(97), k = Math.ceil(n), sq = (j) => cell(Math.max(1, 97 - 12 * j));
    if (n < .05) return through([[hx + 14, hy - 8], [hx + 38, hy + 14], [hx + 6, hy + 38], [hx - 34, hy + 16], [hx - 18, hy - 26], [hx + 34, hy - 34], [hx + 58, hy + 2]], 12);
    const a = k > 1 ? sq(k - 1) : [hx + 40, hy + 40], b = sq(k), u = n - k + 1, tx = a[0] + (b[0] - a[0]) * u, ty = a[1] + (b[1] - a[1]) * u, d = Math.hypot(hx - tx, hy - ty);
    return winding([hx + 6, hy + 8], [tx + 6, ty + 12], { waves: Math.max(1.6, d / 210), size: Math.min(74, 24 + d / 9), flip: 1 });
  };
  const bigWide = (n) => 32 + Math.min(8, n) * 5.4;
  const bigDraw = (n, o = {}) => { $("big").innerHTML = snake(bigLine(n), { w: bigWide(n), body: RED, spots: GOLD, crown: 1, ...o }) + (n < .05 && !o.open ? at(400, 2, 1, 0, P.sleep()) : ""); };
  /** n points against you make a snake as long as the fall. */
  async function bigTo(n) { n = Math.max(0, n) * RULES.drop / 12; const a = big; big = n; if (a !== n) await glide(900, (u) => bigDraw(a + (n - a) * soft(u))); bigDraw(n); }
  const pips = (n, c) => `<span class="pips">${times(n, () => `<i style="background:${c}"></i>`)}</span>`;
  function desk(p, all) {
    $("lamp").innerHTML = P.lamp({ left: p.left / RULES.rolls }); $("left").innerHTML = `<b>${p.left}</b> ${p.left === 1 ? "roll" : "rolls"} left`; $("lampbox").classList.toggle("low", p.left <= 3);
    $("scales").innerHTML = P.scales({ tilt: weight(p) / 6, l: p.good, r: p.bad }); $("scaletext").innerHTML = `<b style="color:#1f6b42">${p.good}</b> for you<br><b style="color:${RED}">${p.bad}</b> against`;
    $("people").hidden = all.length < 2; $("people").innerHTML = all.length < 2 ? "" : all.map((q) => `<span class="who${q === p ? " on" : ""}${q.left ? "" : " out"}"><svg viewBox="-36 -106 72 112" aria-hidden="true">${piece(q.kind, 30)}</svg><span>${q.label}<small>${q.at}</small></span>${pips(1, LEAF)}<small>${q.good}</small>${pips(1, RED)}<small>${q.bad}</small></span>`).join("");
  }
  async function hop(p, from, to, ms = 190, mood = "smile") {
    const step = to > from ? 1 : -1; if (from === to) return; dress(p, mood);
    for (let n = from, i = 0; n !== to; n += step, i++) { const [x0, y0] = cell(n), [x1, y1] = cell(n + step); SOUND.hop(step > 0 ? i : 12 - i); await glide(ms, (u) => place(p, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + 40 - Math.sin(Math.PI * u) * 46, 1, (n % 2 ? 7 : -7) * Math.sin(Math.PI * u))); }
    dress(p); stand(p, to);
  }

  // ---------- dice ----------
  const DOTS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]] };
  const die = (n, x, r) => at(x, 0, 1, r, path("M-24 -20Q-24 -26 -18 -26H18Q24 -26 24 -20V20Q24 28 18 28H-18Q-24 28 -24 20Z", WHITE, 3.4) + path("M-24 16Q0 24 24 16V20Q24 28 18 28H-18Q-24 28 -24 20Z", DARK, 0) + DOTS[n].map(([a, b]) => circ(a * 12, b * 12, n === 1 ? 7 : 4.8, n === 1 ? RED : INK, 0)).join(""));
  const dice = (a, b, r = 0) => { $("dice").innerHTML = die(a, -32, -8 + r) + die(b, 32, 7 - r); };
  async function roll(a, b) {
    SOUND.dice(); $("roll").disabled = true; for (let i = 0; i < 7 && !quick(); i++) { dice(between(1, 6), between(1, 6), between(-30, 30)); await wait(55); }
    dice(a, b); $("total").textContent = `Rolled ${a + b}`; await wait(320);
  }

  // ---------- the file on the desk ----------
  const file = $("file"), sheet = $("sheet"), find = (q) => sheet.querySelector(q);
  const show = (html, cls = "") => { sheet.className = cls; sheet.innerHTML = html; file.hidden = false; sheet.scrollTop = 0; };
  const shut = async () => { file.classList.add("going"); await wait(170); file.hidden = true; file.classList.remove("going"); };
  const whose = (p) => spot.length > 1 ? `${p.label}, age ${p.age}` : `Age ${p.age}`;
  async function choose({ p, card, cost, about }) {
    const no = card.b.bad, way = (k, n) => { const bad = isBad(card, k); return `<button class="btn way ${bad ? "a" : "b"}" data-k="${k}"><span>${card[k].say}</span><small><b>${bad ? "Ahead" : "Back"} ${n}</b>${pips(heft(card, k), bad ? RED : LEAF)}</small></button>`; }, ask = card.ask.replace("{of}", about ? thing(about).of : "you");
    show(`<div class="art">${picture(card.pic)}</div><div class="words"><p class="tab">${whose(p)}</p><h2>${ask}</h2><div class="two">${way("a", card.a.steps)}${way("b", cost)}</div><p class="hint">${no ? "There's no good answer to this one. Both feed the snake." : p.row ? `Word gets round that you're kind. That's ${extra(p)} squares extra.` : past.lives < 2 && p.picks < 3 ? "Red weighs against you at 97. Green weighs for you, and comes back as a ladder. More dots, more weight." : ""}</p></div>`, "choice"); SOUND.page();
    const k = await take(p, (press, ok) => { sheet.querySelectorAll("[data-k]").forEach((b) => { b.disabled = !ok; b.onclick = () => press(b.dataset.k); }); if (!ok) find(".hint").textContent = `${p.label} is choosing`; });
    return k === "a" ? "a" : "b";
  }
  async function chose({ p, card, k, bad, from, to }) {
    const n = Math.abs(to - from), w = heft(card, k); past.seen = [...past.seen.filter((x) => x !== card.id), card.id]; remember();
    find(".two").outerHTML = `<p class="then">${card[k].then}</p><p class="so ${bad ? "a" : "b"}">${bad ? `Ahead ${n}. The snake ${w > 3 ? "grows a lot" : w > 1 ? "grows" : "grows a little"}.` : `${n ? `Back ${n}.` : "You're already at the bottom."} Somebody will remember this.`}</p><button class="btn on">Carry on</button>`; find(".hint").remove();
    find(".art").insertAdjacentHTML("beforeend", `<b class="noted ${bad ? "a" : "b"}">Noted</b>`); setTimeout(SOUND.stamp, quick() ? 0 : 160); await button(p, find(".on")); await shut();
  }
  /** Three pictures: how something small came back. ends: the last buttons, as [value, words]. */
  async function tale(p, m, ends) {
    const it = STORY.find((s) => s.id === m.id)[m.k], good = !m.bad, key = m.id + "." + m.k, first = !past.ends.includes(key); if (first) { past.ends.push(key); remember(); } for (const x of made) if (x.id === m.id && x.k === m.k) x.told = 1;
    show(`<div class="words head"><p class="tab">${m.old ? "From your last life" : spot.length > 1 ? `${p.label}, at ${m.age}` : `From when you were ${m.age}`}</p><h2>You ${it.did}</h2>${first ? `<p class="new">New ending, ${past.ends.length} of ${TOTAL}</p>` : ""}</div><div class="strip">${it.tale.map(([pic, line], i) => `<figure${i ? " hidden" : ""}><div class="art">${picture(pic)}</div><figcaption>${line}</figcaption></figure>`).join("")}</div><div class="ends"><button class="btn on">And then?</button></div>`, good ? "bill gift" : "bill"); SOUND.page();
    const pics = sheet.querySelectorAll("figure");
    for (let i = 1; i < 3; i++) { await button(p, find(".on")); pics[i - 1].classList.add("old"); pics[i].hidden = false; find(".on").textContent = "And then?"; SOUND.page(); if (i === 2) SOUND.stamp(); }
    const box = find(".ends"); box.innerHTML = ends.map(([, w], i) => `<button class="btn${i ? "" : " on"}">${w}</button>`).join(""); if (ends.length > 1) box.insertAdjacentHTML("afterbegin", `<p class="hint">Blame sticks if the scales are at least as heavy against them. If not, it bounces back and you fall ${RULES.bounce} further.</p>`);
    const v = await take(p, (press, ok) => box.querySelectorAll("button").forEach((b, i) => { b.disabled = !ok; b.onclick = () => press(ends[i][0]); if (!ok && !i) b.textContent = `Waiting for ${p.label}`; })); await shut(); return v;
  }

  // ---------- going up and coming down ----------
  async function climb(p, from, to) {
    const g = el("ladders"), i = $("ladders").childElementCount, [x0, y0] = cell(from), [x1, y1] = cell(to); SOUND.climb(); await glide(600, (u) => { g.innerHTML = ladder(from, to, i, Math.max(.08, soft(u))); });
    dress(p, "happy"); await glide(1000, (u) => { const e = soft(u); place(p, x0 + (x1 - x0) * e, y0 + (y1 - y0) * e + 40 - Math.abs(Math.sin(u * 16)) * 12, 1, Math.sin(u * 16) * 6); }); dress(p); stand(p, to); g.style.opacity = .5;
  }
  /** The swallowing. paint draws the snake; h and e are the squares where it starts and ends. */
  async function swallow(p, h, e, ms, paint) {
    const [hx, hy] = cell(h), [tx, ty] = cell(e); dress(p, "shock"); SOUND.bump(); await glide(260, (u) => { place(p, hx, hy + 40 - 24 * u, 1 - u * .96); paint({ open: 1 - u }); }); spot[p.i].innerHTML = "";
    SOUND.slide(ms / 1000); await glide(ms, (u) => paint({ bulge: u * .97 })); dress(p, "shock"); SOUND.bump(); await glide(320, (u) => place(p, tx, ty + 40 - Math.sin(Math.PI * u) * 40, .3 + .7 * u)); paint({}); await wait(300); dress(p); stand(p, e);
  }
  const SKINS = [[LEAF, GOLD], [BLUE, PINK], ["#6b4a93", GOLD], ["#c9702f", CLOTH]];
  async function bite(p, from, to) {
    if (from === to) return; const [hx, hy] = cell(from), [tx, ty] = cell(to), g = el("snakes"), [body, spots] = SKINS[skins++ % 4], line2 = winding([hx + 6, hy + 8], [tx + 6, ty + 12], { waves: Math.max(2, Math.round(Math.hypot(hx - tx, hy - ty) / 170)), size: 44, flip: skins % 2 ? 1 : -1 }), paint = (o) => { g.innerHTML = snake(line2, { w: 44, body, spots, ...o }); };
    dress(p, "shock"); $("cloth").classList.add("shake"); SOUND.hiss(); await glide(850, (u) => paint({ seen: soft(u), open: u > .8 ? 1 : 0 })); $("cloth").classList.remove("shake"); await swallow(p, from, to, 1300, paint); g.style.opacity = .3;
  }

  // ---------- the hearing at 97 ----------
  const thing = (m) => STORY.find((s) => s.id === m.id)[m.k], listed = (l, none) => l.length ? l.map((m) => `<li>${pips(m.w, m.bad ? RED : LEAF)}<span>${thing(m).of}</span></li>`).join("") : `<li class="none">${none}</li>`;
  const court = (pro, con, n) => picture(["office #b9793f #7a2f22", ["court", 0, 0, 1, 0, { pro: pro.map((m) => thing(m).who), con: con.map((m) => thing(m).who), tilt: n / 4 }]]);
  async function hearing({ p, n, pro, con, to }) {
    says(any(SAYS.stop), "smug"); $("cloth").classList.add("shake"); SOUND.hiss(); bigDraw(big, { open: .6 }); await wait(900); $("cloth").classList.remove("shake");
    show(`<div class="art">${court(pro, con, n)}</div><div class="words"><p class="tab">${whose(p)}</p><h2>Square 97. The hearing.</h2><div class="sides"><ul>${listed(pro, "Nobody came.")}</ul><ul>${listed(con, "Nobody came. The clerk checks behind the door.")}</ul></div><button class="btn on">And the verdict?</button></div>`, "hearing"); SOUND.page(); await button(p, find(".on"));
    const v = n < 0 ? "The snake looks at the people who came for you. It moves over." : n === 0 ? "Exactly even. The clerk counts it again. The snake moves over." : n < 4 ? "Close. They only ask for a short fall, to make the point." : n < 9 ? "They got here early and talked. They have a name now, a logo and a plan." : "They've compared notes. They've formed a government. You are its first law.";
    find(".sides").outerHTML = `<p class="big">${n > 0 ? `Down ${97 - to}` : "Let them pass"}</p><p class="then">${v}</p>`; const worst = [...con].sort((a, b) => b.w - a.w || a.age - b.age)[0]; find(".on").textContent = n > 0 ? (worst ? "What did I do?" : "Oh no") : "Walk past it, slowly"; n > 0 ? SOUND.stamp() : SOUND.climb(); await button(p, find(".on")); await shut(); if (n > 0 && worst) await tale(p, worst, [["next", "Oh no"]]);
    if (n > 0) { const w = big; says(any(SAYS.down), "smug"); await swallow(p, 97, to, 1400 + Math.min(n, 12) * 170, (o) => bigDraw(w, o)); return bigTo(0); }
    says(any(SAYS.pass), "shock"); await hop(p, 97, 100, 420, "happy"); await wait(400);
  }

  // ---------- one game ----------
  async function play(people, R, opts = {}) {
    const marks = []; made = []; $("cloth").innerHTML = cloth(); spot = people.map(() => el("pieces")); big = 0; skins = 0; const game = karma(STORY, people, R, { level, seen, ...opts }); let e = game.next(), first = true;
    for (; ;) {
      const v = e.value, { p, all } = v; let back;
      if (all && !all[0].label) for (const q of all) { q.label = esc(q.name || "You"); dress(q); stand(q); }
      if (v.t === "end") return { ...v, marks };
      if (v.t === "turn") {
        document.body.dataset.dark = darkness(level, p.age); desk(p, all); const n = weight(p); $("pieces").append(spot[p.i]); await bigTo(n);
        says(first ? any(past.lives && mode === "solo" ? SAYS.again : SAYS.born) : p.left <= 2 ? any(SAYS.dim) : n >= 6 ? any(SAYS.heavy) : n <= -6 ? any(SAYS.light) : any(SAYS.roll)); first = false;
        $("rollword").textContent = all.length < 2 ? "Roll" : mine(p) ? (mode === "link" ? "Your roll" : `${p.name}, roll`) : `${p.name}'s turn`;
        await take(p, (press, ok) => { $("roll").disabled = !ok; $("roll").onclick = () => press("roll"); if (ok) $("roll").focus({ preventScroll: true }); });
      } else if (v.t === "roll") { desk(p, all); await roll(v.a, v.b); await hop(p, v.from, v.to); await wait(150); }
      else if (v.t === "choice") back = await choose(v);
      else if (v.t === "chosen") { await chose(v); desk(p, all); marks.push(v.bad ? "🟥" : "🟩"); made.push({ id: v.card.id, k: v.k, bad: v.bad, told: 0 }); says(any(!v.bad && p.row === 2 ? SAYS.row : v.card.b.bad ? SAYS.both : v.bad && heft(v.card, v.k) > 3 ? SAYS.dark : v.bad ? SAYS.short : SAYS.long), v.card.lvl > 2 && v.bad ? "shock" : v.bad ? "smug" : "calm"); await hop(p, v.from, v.to, v.bad ? 70 : 100, v.bad ? "happy" : "sad"); await bigTo(weight(p)); await wait(350); }
      else if (v.t === "ladder") { marks.push("🪜"); says(any(SAYS.gift), "calm"); await wait(600); await tale(p, v.m, [["next", `Up ${v.to - v.from}`]]); says(any(SAYS.up), "calm"); await climb(p, v.from, v.to); }
      else if (v.t === "snake") { marks.push("🐍"); says(any(SAYS.bite), "smug"); SOUND.hiss(); await wait(700); back = await tale(p, v.m, [["take", `Down ${Math.min(v.steps, p.at - 1)}`], ...v.others.map((q) => [q.i, `Blame ${q.label}`])]); }
      else if (v.t === "fall") { if (v.blamed) { says(any(v.sticks ? SAYS.blame : SAYS.back), "smug"); await wait(900); } await bite(v.who, v.from, v.to); if (!v.blamed) says(any(SAYS.paid)); }
      else if (v.t === "hearing") { marks.push(v.n > 0 ? "⚖️🐍" : "⚖️🚪"); await hearing(v); }
      if (p && v.t !== "turn") desk(p, all); e = game.next(back);
      if (e.value?.all) for (const q of e.value.all) if (q !== e.value.p) dress(q);
    }
  }

  const CAP = (s) => s.replace(/^./, (c) => c.toUpperCase());
  /** How a life ended, in words and a picture. */
  function ending(winner, p, marks) {
    const bad = marks.filter((x) => x === "🟥").length, good = marks.filter((x) => x === "🟩").length, n = weight(p);
    const [title, text, art] = winner ? [`You got out, at ${p.age}`, "Nobody has done that since the forms were changed. The clerk has to stand up and find a pen.", picture(["street #f7d58a #f4ab1d", ["you", 116, 206, .95, 0, { mood: "happy", old: p.age > 62 }], ["clerk", 276, 206, .62, 0, { mood: "shock" }]])]
      : p.fell ? [`Eaten at 97. Finished on ${p.at}.`, `You got there quickly. So did ${p.fell.con.length ? thing([...p.fell.con].sort((a, b) => b.w - a.w)[0]).of : "your file"}.`, court([], p.fell.con, 6)]
      : good > bad + 1 ? [`A wonderful person. Square ${p.at}.`, "Everybody you ever helped came to say goodbye. They all agreed that you were never on time.", picture(["street #bfe4e6", ["queue", 180, 164, 1.12, 0, { n: 9 }], ["say", 180, 56, 1.1, 0, { t: "so kind. so late.", w: 150 }]])]
      : [p.at > 84 ? `So close. Square ${p.at}.` : `Your lamp went out. Square ${p.at}.`, n > 0 ? "The snake at 97 hardly got to meet you. It says it can wait." : "Some good, some bad, and quite a few low rolls. A life, basically.", picture(["night", ["lamp", 180, 120, 1.9, 0, { left: 0 }]])];
    return { title, text, art, bad, good };
  }
  const copies = (words) => { const b = $("copy"); b.onclick = async () => { try { if (navigator.share && matchMedia("(pointer: coarse)").matches) return await navigator.share({ text: words }); await navigator.clipboard.writeText(words); b.textContent = "Copied"; } catch (e) { if (e.name !== "AbortError") b.textContent = "Couldn't copy"; } }; };
  /** One ending, opened from a list. */
  function peek([id, k], back, word) { const s = STORY.find((x) => x.id === id), key = `${id}.${k}`; if (!past.ends.includes(key)) { past.ends.push(key); remember(); } show(`<div class="words head"><h2>You ${s[k].did}</h2></div><div class="strip">${s[k].tale.map(([pic, line]) => `<figure><div class="art">${picture(pic)}</div><figcaption>${line}</figcaption></figure>`).join("")}</div><div class="ends"><button class="btn on">${word}</button></div>`, isBad(s, k) ? "bill" : "bill gift"); SOUND.page(); find(".on").onclick = back; }
  const lines = (l) => l.map(([id, k]) => { const s = STORY.find((x) => x.id === id); return `<li><button data-e="${id}.${k}">${pips(1, isBad(s, k) ? RED : LEAF)}${CAP(s[k].of)}</button></li>`; }).join(""), opens = (back, word) => sheet.querySelectorAll("[data-e]").forEach((b) => { b.onclick = () => { b.disabled = true; peek(b.dataset.e.split("."), back, word); }; });
  const untold = (l) => l.length ? `<h3>You never found out about</h3><ul class="album">${lines(l)}</ul>` : "", rest = () => made.filter((x) => !x.told).map((x) => [x.id, x.k]);
  async function solo() {
    for (; ;) {
      seed = Math.floor(Math.random() * 2 ** 31); log = []; at97 = 0; level = past.level; seen = past.seen; const was = past.ends.length;
      const { winner, all: [p], marks } = await play([{ kind: past.as, owed: past.owed }], seeded(seed)), e = ending(winner, p, marks);
      const next = any(REBORN.filter(([k]) => k !== p.kind)), n = weight(p), left = p.deeds.filter((m) => !m.paid && !STORY.find((s) => s.id === m.id).needs && (winner || n <= 0 ? !m.bad : m.bad)), best = winner && past.best && p.age < past.best; SOUND.end(); await wait(500);
      const m = left.length ? any(left) : null; past = { ...past, lives: past.lives + 1, as: next[0], best: winner ? Math.min(past.best || 999, p.age) : past.best, owed: m ? { id: m.id, k: m.k } : null }; remember();
      const worst = p.fell?.con?.[0] ?? p.back.find((x) => x.bad), others = rest(), words = `97, a karma game (${LEVELS[level - 1][0]})\n${marks.join("")}\n${e.title.replace(/\.$/, "")}.${worst ? ` I ${thing(worst).did}. ${thing(worst).tale.map((x) => x[1]).join(" ")}` : ""}\n${SHARE}`;
      await new Promise((r) => { const screen = () => { const fresh = past.ends.length - was;
        show(`<div class="art">${e.art}</div><div class="words"><p class="tab">${winner ? "Square 100" : `Age ${p.age}`}</p><h2 class="big">${e.title}</h2><p>${e.text}${best ? " It's your fastest life so far." : ""}</p>${untold(others)}<ul class="sum"><li><span>Endings you've seen</span><b>${past.ends.length} of ${TOTAL}${fresh ? ` (${fresh} new)` : ""}</b></li>${past.best ? `<li><span>Youngest you've got out</span><b>${past.best}</b></li>` : ""}</ul>${m ? `<p>${m.bad ? `<b>${CAP(thing(m).of)}</b> comes with you.` : `Somebody still remembers <b>${thing(m).of}</b>. That comes with you.`}</p>` : ""}<button class="btn" id="darker">${LEVELS[level - 1][0]}. Change it?</button><div class="two"><button class="btn on">${winner ? "Go round again" : "Be born again"}, as ${next[1]}</button><button class="btn" id="copy">Share this life</button></div></div>`, "over");
        copies(words); opens(screen, "Back"); find(".on").onclick = r; $("darker").onclick = async () => { past.level = await dial(past.level, "Be born again"); remember(); r(); }; }; screen(); }); await shut();
    }
  }

  // ---------- the dial: how dark may it get? ----------
  /** Asks how dark it may get, and gives back 1, 2 or 3. */
  const dial = (start, go = "Be born") => new Promise((done) => {
    let l = start;
    show(`<div class="words"><h2>How dark may it get?</h2><svg id="dial" viewBox="-152 -152 304 172" role="img" aria-label="A dial with three steps">${P.dial()}<g id="needle">${path("M-9 0L0 -122L9 0Z", CLOTH, 4)}</g>${circ(0, 0, 17, GOLD, 5)}</svg><input id="dark" type="range" min="1" max="3" step="1" value="${l}" aria-label="How dark may it get?"><div id="names">${LEVELS.map(([n], i) => `<button type="button" data-l="${i + 1}">${n}</button>`).join("")}</div><p id="about" aria-live="polite"></p><button class="btn on">${go}</button></div>`, "dialbox");
    const set = (x, loudly) => { l = x; $("dark").value = x; sheet.dataset.l = x; $("needle").style.transform = `rotate(${(x - 2) * 60}deg)`; $("about").textContent = LEVELS[x - 1][1]; $("dark").setAttribute("aria-valuetext", LEVELS[x - 1][0]); sheet.querySelectorAll("[data-l]").forEach((b) => b.setAttribute("aria-pressed", +b.dataset.l === x)); if (loudly) x === 3 ? SOUND.hiss() : SOUND.page(); };
    set(l); $("dark").oninput = (e) => set(+e.target.value, 1); sheet.querySelectorAll("[data-l]").forEach((b) => { b.onclick = () => set(+b.dataset.l, 1); }); find(".on").onclick = () => done(l);
  });

  // ---------- today's life: the same dice and the same dilemmas for everybody, once a day. Only the two milder decks ----------
  const DAY = "karma-97-day", today = () => { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }, FIRST = 20812, dayLevel = (d) => (d % 2 ? 1 : 2);
  function dayDone(r) {
    show(`<div class="words"><p class="tab">Life no. ${r.day - FIRST + 1}</p><h2 class="big">${r.title}</h2><p class="marks" aria-label="${r.marks.length} events">${r.marks.join("")}</p><ul class="sum"><li><span>Today's deck</span><b>${LEVELS[dayLevel(r.day) - 1][0]}</b></li><li><span>Days in a row</span><b>${r.row}</b></li></ul><p>Everybody gets the same dice and the same dilemmas today. Send it to someone who thinks they're a better person.</p>${untold((r.rest ?? []).filter(([id]) => exists(id)))}<div class="two"><button class="btn on" id="copy">Share today's life</button><button class="btn" id="stop">Done</button></div></div>`, "over");
    copies(`97, life no. ${r.day - FIRST + 1} (${LEVELS[dayLevel(r.day) - 1][0]})\n${r.marks.join("")}\n${r.title.replace(/\.$/, "")}.\n${SHARE}`); $("stop").onclick = () => location.reload(); opens(() => dayDone(r), "Back");
  }
  async function daily() {
    const day = today(), had = store(DAY); mode = "day"; seed = day * 7919 % 2 ** 31; log = had?.day === day && !had.title ? had.log ?? [] : []; at97 = 0; level = dayLevel(day); seen = [];
    const row = had?.day === day ? had.row : had?.day === day - 1 && had.title ? had.row + 1 : 1; store(DAY, { day, row, log });
    const { winner, all: [p], marks } = await play([{ kind: "person" }], seeded(seed)); SOUND.end(); await wait(400); const r = { day, row, marks, rest: rest(), title: ending(winner, p, marks).title }; store(DAY, r); dayDone(r);
  }

  // ---------- your file: every ending you've seen ----------
  function album() {
    show(`<div class="words"><h2>Your file</h2><p>${past.ends.length} of ${TOTAL} endings. Lives so far: ${past.lives}.</p>${LEVELS.map(([n], i) => { const l = STORY.filter((s) => s.lvl === i + 1).flatMap((s) => ["a", "b"].map((k) => [s, k])), have = l.filter(([s, k]) => past.ends.includes(`${s.id}.${k}`)); return `<h3>${n}, ${have.length} of ${l.length}</h3><ul class="album">${lines(have.map(([s, k]) => [s.id, k])) || "<li>Nothing yet.</li>"}</ul>`; }).join("")}<button class="btn on" id="close">Close the file</button></div>`, "file"); $("close").onclick = () => { file.hidden = true; };
    opens(album, "Back to your file");
  }
  const KINDS = ["person", "goat", "pigeon", "samosa"];
  async function together() {
    const R = seeded(seed), played = [...seen], wins = names.map(() => 0);
    for (let g = 0; ; g++) {
      const { winner, all } = await play(names.map((name, i) => ({ name, kind: KINDS[(i + g) % 4] })), R, { seen: played }), row = [...all].sort((a, b) => b.at - a.at || a.age - b.age), top = winner ?? row[0], tie = !winner && row[1].at === top.at; if (!tie) wins[top.i]++; SOUND.end(); await wait(400);
      show(`<div class="art">${winner ? picture(["street #f7d58a #f4ab1d", [top.kind === "person" ? "you" : top.kind, 112, top.kind === "person" ? 206 : 118, 1, 0, { mood: "happy", face: 1 }], ["trophy", 256, 112, 1.2]]) : picture(["night", ["lamp", 180, 120, 1.9, 0, { left: 0 }]])}</div><div class="words"><p class="tab">Game ${g + 1}</p><h2 class="big">${winner ? `${top.label} got out, at ${top.age}` : tie ? "Nobody got out. It's a tie." : `Nobody got out. ${top.label} got furthest.`}</h2><ul class="sum">${row.map((q) => `<li><span>${q.label}, square ${q.at}${q.fell ? ", eaten once" : ""}</span><b>${wins[q.i]} won</b></li>`).join("")}</ul><div class="two"><button class="btn on">Play again</button><button class="btn" id="stop">Leave</button></div></div>`, "over");
      $("stop").onclick = leave; await button(null, find(".on")); await shut();
    }
  }
  const leave = () => { store(ROOM, null); history.replaceState(null, "", location.pathname); location.reload(); };

  // ---------- two phones ----------
  const NAMES = "karma-97-names", known = store(NAMES) ?? [], room = () => store(ROOM);
  const code = (location.hash.match(/^#([A-Z]{4})$/) || [])[1];
  const script = (src) => new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
  async function connect({ code, host, name }) {
    mode = "link"; me = host ? 0 : 1; const saved = room()?.code === code ? room() : null; seed = saved?.seed || (host ? Math.floor(Math.random() * 2 ** 31) : 0); names = saved?.names?.length ? saved.names : host ? [name] : []; log = saved?.log ?? []; at97 = 0; level = saved?.level ?? level; seen = saved?.seen ?? (host ? past.seen : []); store(ROOM, { code, host, name, seed, names, log, level, seen }); history.replaceState(null, "", "#" + code);
    let on = false; const begin = () => { if (on || names.length < 2) return; on = true; start(together); }, address = `${location.origin}${location.pathname}#${code}`, status = (t) => { const n = $("netline"); if (n) n.textContent = t; $("net").hidden = !on || !t; $("net").textContent = t; };
    if (names.length < 2) {
      show(`<div class="words"><h2>${host ? "Send them the link" : "Joining"}</h2>${host ? `<p>Open it on their phone, and the game starts by itself.</p><div class="code">${code}</div><div class="two"><button class="btn on" id="send">Send the link</button><button class="btn" id="stop">Cancel</button></div>` : `<div class="two"><button class="btn" id="stop">Cancel</button></div>`}<p class="hint" id="netline">Connecting</p></div>`, "lobby"); $("stop").onclick = leave;
      if (host) $("send").onclick = async () => { try { if (navigator.share) return await navigator.share({ title: "97, a karma game", text: `${name} wants to play 97 with you`, url: address }); await navigator.clipboard.writeText(address); $("send").textContent = "Link copied"; } catch (e) { if (e.name !== "AbortError") $("send").textContent = address.replace("https://", ""); } };
    } else begin();
    if (!window.Peer) { try { await script("peerjs.min.js"); } catch { return status("Couldn't load. Check your connection."); } }
    const ok = (l) => Array.isArray(l) && l.length < 3000 && l.every((x) => typeof x === "string" ? x.length < 8 : Number.isInteger(x));
    link = phoneLink({ code, host, prefix: "cg-97-v3-", state: () => ({ seed, names, log, name, level, seen }),
      heard: (s) => {
        if (host) { if (names.length < 2 && typeof s.name === "string") { names = [name, s.name.slice(0, 14) || "Guest"]; share(); begin(); } }
        else if (names.length < 2 && Array.isArray(s.names) && s.names.length === 2 && Number.isInteger(s.seed)) { seed = s.seed; level = [1, 2, 3].includes(s.level) ? s.level : 1; seen = Array.isArray(s.seen) ? s.seen.filter((x) => typeof x === "string").slice(0, 99) : []; names = s.names.map((x) => String(x).slice(0, 14)); if (ok(s.log)) log = s.log; share(); begin(); }
        if (s.seed === seed && ok(s.log) && s.log.length > log.length) { log = s.log; store(ROOM, { ...room(), log }); waiting?.(); }
      },
      changed: (s) => status({ on: "", waiting: on ? "Waiting for the other phone" : "Keep this page open while they join.", missing: "Looking for the game", away: "The other phone is away. The game will wait.", trouble: "No connection. Trying again.", cannot: "This browser can't connect two phones.", connecting: "Connecting" }[s] ?? "") });
  }

  // ---------- the way in ----------
  const wake = () => { if (!ear) try { ear = new (window.AudioContext || window.webkitAudioContext)(); ear.resume(); } catch {} };
  async function start(run) { file.hidden = true; SOUND.climb(); $("title").classList.add("going"); await wait(450); $("title").hidden = true; run(); }
  const field = (i, v = "") => `<input class="field" maxlength="12" autocomplete="off" placeholder="${["First player", "Second player", "Third player", "Fourth player"][i]}" aria-label="Name of player ${i + 1}" value="${esc(v)}">`, unique = (l) => l.map((n, i) => n || ["Person", "Goat", "Pigeon", "Samosa"][i]);
  function lobby() {
    const online = typeof phoneLink === "function";
    show(`<div class="words"><h2>Play together</h2><p>Everybody has a lamp and a snake. First one out wins. When something bites you, you can try to blame somebody else.</p><div class="two">${online ? `<button class="btn on" id="two">On two phones</button>` : ""}<button class="btn${online ? "" : " on"}" id="one">Pass one phone round</button><button class="btn" id="close">Back</button></div></div>`, "lobby");
    $("close").onclick = () => { file.hidden = true; }; if (online) $("two").onclick = () => ask(1); $("one").onclick = () => ask(2);
  }
  function ask(n) {
    const pass = n > 1; show(`<form class="words"><h2>${pass ? "Who's playing?" : "Your name"}</h2>${pass ? "<p>Two to four players. Leave the others empty.</p>" : ""}${Array.from({ length: pass ? 4 : 1 }, (_, i) => field(i, known[i])).join("")}<div class="two"><button class="btn on">Next</button><button class="btn" type="button" id="close">Back</button></div></form>`, "lobby"); $("close").onclick = lobby;
    find("form").onsubmit = async (ev) => { ev.preventDefault(); wake(); const l = [...sheet.querySelectorAll("input")].map((x) => x.value.trim().slice(0, 12)); store(NAMES, [...l, ...known.slice(l.length)]); level = past.level = await dial(past.level, pass ? "Start" : "Make the game"); remember(); seen = past.seen; if (!pass) return connect({ code: Array.from({ length: 4 }, () => any([..."ABCDEFGHJKLMNPRSTUVWXYZ"])).join(""), host: true, name: l[0] || "Person" });
      const m = l.filter(Boolean); names = unique(m.length > 1 ? m : [m[0] || "", ""]); mode = "same"; seed = Math.floor(Math.random() * 2 ** 31); log = []; at97 = 0; start(together); };
  }
  // ---------- the poster ----------
  function poster() {
    const coil = through([[262, 92], [330, 128], [352, 214], [286, 268], [190, 250], [92, 262], [44, 330], [96, 398], [200, 384], [306, 372], [364, 430], [312, 492], [190, 486], [90, 500], [40, 560]], 14), o = { w: 40, body: LEAF, spots: GOLD };
    const nums = (dx, dy, f, st) => `<text x="${200 + dx}" y="${418 + dy}" font-size="330" text-anchor="middle" class="yatra" fill="${f}" ${st}>97</text>`;
    $("poster").innerHTML = `${times(24, (i) => at(200, 300, 1, i * 15, path("M-26 -760L0 0L26 -760Z", "#f9bd3f", 0)))}${snake(coil, o)}${nums(8, 9, INK, "")}${nums(0, 0, RED, `stroke="${INK}" stroke-width="7" paint-order="stroke"`)}${nums(0, 0, "url(#buti2)", "")}${snake(coil, { ...o, from: .42, to: .66, head: 0 })}${snake(coil, { ...o, from: 0, to: .2, open: 1 })}${at(236, 190, .001, 0, "")}${at(112, 196, .98, -4, piece("person", 8, "smile"))}`;
  }
  poster(); $("clerk").innerHTML = clerk("bored"); $("cloth").innerHTML = cloth(); bigDraw(3); dice(3, 4);
  $("sound").onclick = () => { loud = !loud; $("sound").setAttribute("aria-pressed", loud); $("sound").setAttribute("aria-label", loud ? "Sound on" : "Sound off"); $("sound").classList.toggle("off", !loud); };
  if (past.lives) { $("born").textContent = "Be born again"; $("back").textContent = past.best ? `Youngest you've got out: ${past.best}` : `Lives so far: ${past.lives}. Times you've got out: 0.`; }
  $("born").onclick = async () => { wake(); past.level = await dial(past.level, past.lives ? "Be born again" : "Be born"); remember(); start(solo); };
  const had = store(DAY), did = had?.day === today() && had.title; $("day").textContent = did ? "Today's life: done" : "Today's life"; $("day").onclick = () => { wake(); did ? dayDone(had) : start(daily); };
  $("filed").hidden = !past.ends.length; $("filed").textContent = `Your file: ${past.ends.length} of ${TOTAL} endings`; $("filed").onclick = album; $("with").onclick = () => { wake(); lobby(); };
  const saved = room();
  if (code && typeof phoneLink === "function") {
    if (saved?.code === code) { $("born").textContent = "Carry on with the game"; $("born").onclick = () => { wake(); connect(saved); }; $("with").textContent = "Leave it"; $("with").onclick = leave; $("day").hidden = true; }
    else { $("day").hidden = true; $("back").textContent = "Somebody is waiting for you."; $("born").textContent = "Join them"; $("born").onclick = () => { wake(); show(`<form class="words"><h2>Your name</h2>${field(1, known[0])}<div class="two"><button class="btn on">Join</button></div></form>`, "lobby"); find("form").onsubmit = (ev) => { ev.preventDefault(); const n = find("input").value.trim().slice(0, 12) || "Goat"; store(NAMES, [n, ...known.slice(1)]); connect({ code, host: false, name: n }); }; }; }
  }
}
