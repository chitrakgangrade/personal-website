// The small dot board: the clock in Amsterdam, and a show when somebody taps it. Used by the front page (src/hours/hours.html) and the Blog page.
// The words are in SHOWS, at the bottom. A show is a list of beats:
//   tow(who, text, chaser)  somebody pulls the text across the board
//   flip(text, seconds)     the dots turn over and the text stands still. It has to fit: 56 dots, so about nine letters
//   count(from, to, make)   a number runs up or down
//   type([...])             typed letter by letter; "<3" takes three letters back
//   bar(text)               a bar that fills up, and stops just before the end
const BOARD = (() => {
  const COLS = 56, ROWS = 7;
  const F = { " ": "0000000000", ".": "0060600000", ",": "0050300000", ":": "0036360000", "'": "0005030000", "!": "00005F0000", "?": "0201510906", "-": "0808080808", "+": "08083E0808", "%": "2313086462", 0: "3E5149453E", 1: "00427F4000", 2: "4261514946", 3: "2141454B31", 4: "1814127F10", 5: "2745454539", 6: "3C4A494930", 7: "0171090503", 8: "3649494936", 9: "064949291E", A: "7E1111117E", B: "7F49494936", C: "3E41414122", D: "7F4141221C", E: "7F49494941", F: "7F09090101", G: "3E41415132", H: "7F0808087F", I: "00417F4100", J: "2040413F01", K: "7F08142241", L: "7F40404040", M: "7F0204027F", N: "7F0408107F", O: "3E4141413E", P: "7F09090906", Q: "3E4151215E", R: "7F09192946", S: "4649494931", T: "01017F0101", U: "3F4040403F", V: "1F2040201F", W: "7F2018207F", X: "6314081463", Y: "0304780403", Z: "6151494543" };
  const strip = (s) => { const out = []; for (const c of s) { let g = (F[c] ?? F[" "]).match(/../g).map((h) => parseInt(h, 16)); if (c === " ") g = [0, 0, 0]; else { while (g.length > 1 && !g[0]) g = g.slice(1); while (g.length > 1 && !g.at(-1)) g = g.slice(0, -1); } out.push(...g, 0); } out.pop(); return out; };
  // Everybody looks to the left, because that is where the words go. Two drawings each, for the legs, the wheels and the waves.
  const cols = (rows) => Array.from({ length: rows[0].length }, (_, x) => rows.reduce((v, r, y) => v | (r[x] === "#" ? 1 << y : 0), 0));
  const CAST = Object.fromEntries(Object.entries({
    bike: [["......##......", "......##......", "...#####......", ".##.#.###.##..", "#..##..###..#.", "#..#.##.#...#.", ".##....#..##.."], ["......##......", "......##......", "...#####......", ".##.#.###.##..", "#.#.#.#.##..#.", "#..#..##.##.#.", ".##.......##.."]],
    tram: [["...........##...........", ".######################.", "##..#...#...##...#...#.#", "#...#...#...##...#...#.#", "########################", "########################", "..##..##........##..##.."]],
    duck: [["..##..........", ".####.........", "##.##.....#...", "..##.######...", "..##########..", "...########...", "##..##..##..##"], ["..##..........", ".####.........", "##.##.....#...", "..##.######...", "..##########..", "...########...", "..##..##..##.."]],
    plane: [["..........##...", ".........##..##", "..##########.##", ".#.############", "..############.", ".......##......", "........##....."]],
    cat: [["#.#........##.", "###.........##", "#.#..........#", "####.########.", ".###########..", "..#.#....#.#..", ".#..#....#..#."], ["#.#.........##", "###..........#", "#.#.........#.", "####.########.", ".###########..", "...##....##...", "...##.....#..."]],
    dog: [["..##.........#", ".#.##.......#.", "######.....#..", "###.########..", "....########..", "....#.#..#.#..", "...#...##...#."], ["..##........#.", ".#.##......#..", "######.....#..", "###.########..", "....########..", ".....##..##...", ".....##..##..."]],
    snail: [["#.#...####....", "#.#..#....#...", ".#..#..##..#..", ".##.#.#..#.#..", "..#.#..#.#.#..", "..###...#.##..", "...##########."], ["#.#...####....", ".#...#....#...", ".#..#..##..#..", ".##.#.#..#.#..", "..#.#..#.#.#..", "..###...#.##..", "..############"]],
    robot: [["....#....", ".#######.", ".#.#.#.#.", ".#######.", "..#####..", ".#.###.#.", "..##.##.."], ["....#....", ".#######.", ".##.#.##.", ".#######.", "#.#####.#", "...###...", "...#.##.."]],
    fish: [[".............", "...#####...##", ".##.######.##", "############.", ".###.#####.##", "...#####...##", "............."], [".............", "...#####....#", ".##.######.##", "############.", ".#########.##", "...#####....#", "............."]],
    ghost: [["..#####..", ".#######.", ".#..#..#.", ".#..#..#.", ".#######.", ".#######.", ".#.#.#.#."], ["..#####..", ".#######.", ".#..#..#.", ".#..#..#.", ".#######.", ".#######.", "..#.#.#.."]],
  }).map(([k, v]) => [k, v.map(cols)]));

  // ---------- the shows ----------
  const tow = (who, text, chaser) => ({ kind: "tow", who, text, chaser }), flip = (text, secs = 1.15) => ({ kind: "flip", text, secs }), count = (from, to, make = String, secs = 1.6) => ({ kind: "count", from, to, make, secs, text: make(to) }), type = (keys) => ({ kind: "type", keys, text: keys.reduce((t, k) => (/^<\d+$/.test(k) ? t.slice(0, -k.slice(1)) : t + k), "") }), bar = (text) => ({ kind: "bar", text });
  const SHOWS = {
    work: () => [
      [flip("100", 0.9), count(100, 121), flip("SORRY", 1.4)],
      [tow("tram", "A HOTEL, A WEBSITE AND A TAX OFFICE WALK INTO A BAR."), flip("WHO PAYS?", 1.8)],
      [flip("MEETING"), flip("COULD BE"), flip("AN EMAIL"), flip("5 EMAILS", 1.5)],
      [type(["TAX: FUN", "<2", "INE"]), flip("PROMISE", 1.4)],
      [tow("duck", "CALM ON THE SURFACE. TAX RULES UNDERNEATH."), flip("QUACK", 1.4)],
    ],
    make: () => [
      [bar("99%"), flip("STILL 99%", 1.8), flip("REBOOT", 1.4)],
      [flip("3 BUGS", 0.9), flip("2 BUGS", 0.9), flip("1 BUG", 0.9), flip("NO BUGS!", 1.3), flip("9 BUGS", 1.8)],
      [type(["IT WROKS", "<4", "ORKS"]), flip("MOSTLY", 1.5)],
      [tow("robot", "THE AI WROTE IT. I ONLY SAID NO FOUR TIMES."), flip("TEAMWORK", 1.5)],
      [tow("cat", "SAVES TWO MINUTES A DAY. TOOK ALL WEEKEND."), flip("WORTH IT", 1.5)],
    ],
    walk: () => [
      [count(1, 9, (n) => `ITALY ${n}`, 2), flip("10?", 1.2), flip("SI!", 1.4)],
      [tow("plane", "34 COUNTRIES. I STILL CHECK MY PASSPORT 4 TIMES."), flip("5 TIMES", 1.6)],
      [flip("ALTITUDE"), flip("-2 M", 1.5), flip("NICE VIEW", 1.6)],
      [flip("ROME", 0.9), flip("ON TIME", 1), flip("BARI", 0.9), flip("ON TIME", 1), flip("WORK", 0.9), flip("DELAYED", 1.8)],
      [tow("fish", "ALL THE WAY DOWN HERE, TO BE IGNORED BY A FISH."), flip("BLUB", 1.5)],
    ],
    read: ({ books = 100 }) => [
      [flip("23:10", 1), flip("ONE MORE"), flip("00:25", 1), flip("ONE MORE"), flip("02:40", 1.2), flip("OH NO", 1.6)],
      [tow("cat", "A CAT, A WELL AND A MAN COOKING SPAGHETTI."), flip("MURAKAMI", 1.2), flip("BINGO!", 1.4)],
      [count(1, books, (n) => `${n} BOOKS`, 2.2), flip("SEND TEA", 1.6)],
      [tow("ghost", "THE TWO-STAR BOOKS KNOW WHAT THEY DID."), flip("BOO!", 1.4)],
      [type(["THE END", "<7", "SEQUEL?"]), flip("PLEASE", 1.4)],
    ],
    blog: ({ late = 0 }) => [
      late ? [tow("snail", `THE NEXT POST IS ${late} ${late === 1 ? "DAY" : "DAYS"} LATE.`), flip("ANY DAY"), flip("NOW", 1.5)] : [tow("dog", "THE NEXT POST IS ON TIME. NOBODY IS MORE SURPRISED."), flip("WOOF", 1.5)],
      [type(["DEAR ALL", "<3", "MUM"]), flip("HELLO", 1.4)],
      [flip("DRAFT 1", 0.9), flip("DRAFT 2", 0.8), flip("DRAFT 9", 0.8), flip("DRAFT 1", 1.8)],
      [tow("duck", "NO NEWSLETTER. NO POP-UP. NO COOKIES."), flip("JUST DUCK", 1.7)],
    ],
  };
  // These can turn up on any page. The last ones depend on what time it is in Amsterdam.
  const ANYWHERE = (h) => [
    [flip("TODAY:", 1), flip("SUN", 0.8), flip("RAIN", 0.8), flip("SUN", 0.8), flip("RAIN", 0.8), flip("BOTH", 1.6)],
    [tow("bike", "TRING TRING!", "dog"), flip("SORRY!", 1.4)],
    h < 6 ? [flip("ZZZ"), flip("ZZZZZ"), flip("WHO'S UP?", 1.8)] : h < 11 ? [count(1, 3, (n) => `COFFEE ${n}`, 2), flip("MORNING!", 1.5)] : h < 17 ? [flip("LUNCH:", 1), flip("BREAD", 1), flip("ON BREAD", 1.8)] : [flip("BIKE HOME"), flip("HEADWIND"), flip("BOTH WAYS", 1.8)],
  ];
  const LAST = [flip("THAT'S IT", 1.3), flip("MORE?", 1.3), flip("OK, AGAIN", 1.5)];
  // What a screen reader hears, and what is shown when somebody has asked for less movement.
  const words = (show) => show.map((b) => b.text).join(show.some((b) => b.kind === "tow") ? " " : ", ").replace(/([.!?:]),/g, "$1");
  // The set for one page: its own shows first, with one for everybody after every two.
  const programme = (face, facts, h, rand = Math.random) => { const mix = (l) => l.map((x) => [rand(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]), own = mix((SHOWS[face] ?? SHOWS.work)(facts)), all = mix(ANYWHERE(h)), out = []; while (own.length || all.length) out.push(...own.splice(0, 2), ...all.splice(0, 1)); return [...out, LAST]; };

  // One picture of a beat, t seconds after it began: 56 columns, or null when it is over. turn says whether the dots turn over or just jump.
  const middle = (c) => { const pad = Math.floor((COLS - c.length) / 2); return [...Array(Math.max(0, pad)).fill(0), ...c]; };
  const PACE = 58; // columns a second
  const picture = (b, t) => {
    if (b.kind === "tow") {
      const who = CAST[b.who], a = who[Math.floor(t * 7) % who.length], rope = Array.from({ length: 5 }, (_, i) => (i % 2 ? 0 : 8)), end = b.chaser ? [...Array(12).fill(0), ...CAST[b.chaser][Math.floor(t * 9) % CAST[b.chaser].length]] : [], line = [...Array(COLS).fill(0), ...a, 0, ...rope, 0, 0, ...strip(b.text), ...end], at = Math.floor(t * PACE); return at > line.length ? null : { cols: line.slice(at, at + COLS), turn: false };
    }
    if (b.kind === "flip") return t > b.secs + 0.25 ? null : { cols: middle(strip(b.text)), turn: true };
    if (b.kind === "count") { if (t > b.secs + 0.8) return null; const k = Math.min(1, t / b.secs), n = Math.round(b.from + (b.to - b.from) * (1 - (1 - k) ** 2)), wide = strip(b.make(b.to)).length, c = strip(b.make(n)); return { cols: [...Array(Math.floor((COLS - wide) / 2)).fill(0), ...c], turn: false }; }
    if (b.kind === "type") { let text = "", clock = 0; for (const k of b.keys) { const back = /^<(\d+)$/.exec(k); if (back) { clock += 0.55; for (let i = 0; i < +back[1]; i++) { clock += 0.09; if (t > clock) text = text.slice(0, -1); } } else for (const c of k) { clock += 0.12; if (t > clock) text += c; } } return t > clock + 0.9 ? null : { cols: [0, 0, ...strip(text || " "), 0, Math.floor(t * 3) % 2 ? 0 : 127], turn: false }; }
    const k = Math.min(0.96, 1 - (1 - Math.min(1, t / 2.2)) ** 3); return t > 2.9 ? null : { cols: Array.from({ length: COLS }, (_, x) => (x === 0 || x === COLS - 1 ? 62 : x < 2 || x > COLS - 3 ? 34 : x < 2 + (COLS - 4) * k ? 62 : 34)), turn: false };
  };

  // ---------- on the page ----------
  // face() says which page it is, facts() what is true today, hour() what time it is, less() whether somebody wants less movement, tell(text) writes a line instead.
  const mount = ({ led, dots, time, face, facts, hour, less, tell }) => {
    const dx = dots.getContext("2d"), want = new Uint8Array(COLS * ROWS), have = new Float32Array(COLS * ROWS); let inkNow = "#000", cell = 7, raf = 0, show = null, beat = 0, t0 = 0, list = [], of = "";
    const put = (c) => { for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) want[y * COLS + x] = (c[x] ?? 0) >> y & 1; };
    const paint = (fast) => { let busy = false; dx.clearRect(0, 0, dots.width, dots.height); dx.fillStyle = inkNow; for (let i = 0; i < want.length; i++) { if (have[i] !== want[i]) { const d = want[i] - have[i], v = fast ? 1 : show ? 0.16 : 0.09; have[i] = Math.abs(d) <= v ? want[i] : have[i] + Math.sign(d) * v; busy ||= have[i] !== want[i]; } const p = have[i], r = cell * 0.41; dx.globalAlpha = p > 0.5 ? 1 : 0.15; dx.beginPath(); dx.ellipse((i % COLS + 0.5) * cell, (Math.floor(i / COLS) + 0.5) * cell, r * Math.max(0.12, Math.abs(2 * p - 1)), r, 0, 0, 7); dx.fill(); } return busy; };
    const frame = (now) => { raf = 0; let fast = less(); if (show) { t0 ||= now; const p = picture(show[beat], (now - t0) / 1000); if (p) { put(p.cols); fast = !p.turn; } else { beat++; t0 = now; if (beat >= show.length) { show = null; clock(); } else { const q = picture(show[beat], 0); put(q.cols); fast = !q.turn; } } } const busy = paint(fast); if (busy || show) wake(); }, wake = () => { raf ||= requestAnimationFrame(frame); };
    const clock = () => { const t = time(); if (!show) { led.setAttribute("aria-label", `${t} in Amsterdam. Press for a show.`); put(strip(t)); wake(); } };
    const next = () => { if (of !== face() || !list.length) { of = face(); list = programme(of, facts(), hour()); } const s = list.shift(); led.setAttribute("aria-label", words(s)); if (less()) { tell(words(s).toLowerCase().replace(/(^|[.!?] )([a-z])|\bi\b/g, (x) => x.toUpperCase())); return; } show = s; beat = 0; t0 = 0; wake(); };
    const size = () => { const w = led.clientWidth, r = Math.min(3, devicePixelRatio || 1); if (!w) return; cell = w * r / COLS; dots.width = Math.round(w * r); dots.height = Math.round(cell * ROWS); dots.style.aspectRatio = `${COLS} / ${ROWS}`; paint(less()); wake(); };
    const ink = () => { inkNow = getComputedStyle(document.documentElement).getPropertyValue("--ink").trim(); wake(); };
    led.addEventListener("click", next); new ResizeObserver(size).observe(led); return { ink, size, clock, stop: () => { show = null; clock(); } };
  };
  return { COLS, ROWS, F, strip, CAST, SHOWS, ANYWHERE, LAST, words, programme, picture, mount };
})();
