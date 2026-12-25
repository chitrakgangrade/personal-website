// Everything you see is drawn here, as flat paint with an ink line, after the old karma boards painted on cloth.
const INK = "#24130f", RED = "#b8232f", BLUE = "#20347c", GOLD = "#f4ab1d", LEAF = "#2f8355", PINK = "#f29aa9", CLOTH = "#fdeccb", SKY = "#8fd0d6", BROWN = "#8a4b2a", GREY = "#8b93a8", WHITE = "#fffaf0", DARK = "rgba(36,19,15,.2)";
const path = (d, f = "none", s = 3, x = "") => `<path d="${d}" fill="${f}" stroke="${s ? INK : "none"}" stroke-width="${s}" ${x}/>`;
const line = (d, w = 3, c = INK, x = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" ${x}/>`;
const circ = (x, y, r, f, s = 3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${s ? INK : "none"}" stroke-width="${s}"/>`;
const oval = (x, y, a, b, f, s = 3, x2 = "") => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" stroke="${s ? INK : "none"}" stroke-width="${s}" ${x2}/>`;
const box = (x, y, w, h, f, r = 3, s = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="${s ? INK : "none"}" stroke-width="${s}"/>`;
const word = (t, x, y, z, f = INK, a = "middle", x2 = "") => `<text x="${x}" y="${y}" font-size="${z}" fill="${f}" text-anchor="${a}" class="yatra" ${x2}>${t}</text>`;
const at = (x, y, s, r, body) => `<g transform="translate(${x} ${y}) rotate(${r || 0}) scale(${Array.isArray(s) ? s.join(" ") : s})">${body}</g>`;
const times = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");

// ---------- people ----------
function eyes(mood, x = 0, y = 0, look = 0) {
  return [-1, 1].map((d) => {
    const cx = x + d * 17;
    const lid = { sleepy: 1, smug: 1, calm: 0, bored: 1 }[mood];
    if (mood === "happy") return line(`M${cx - 9} ${y + 2}q9 -10 18 0`, 3.5);
    if (mood === "shock") return circ(cx, y, 11, WHITE) + circ(cx + look, y, 3.4, INK, 0) + line(`M${cx - 10} ${y - 20}q10 -7 20 0`, 3.5);
    const brow = mood === "angry" ? `M${cx - 11} ${y - 12 + d * 5}L${cx + 11} ${y - 12 - d * 5}` : mood === "sad" ? `M${cx - 11} ${y - 14 - d * 4}L${cx + 11} ${y - 14 + d * 4}` : `M${cx - 11} ${y - 13}q11 -8 22 0`;
    return path(`M${cx - 13} ${y + 1}Q${cx} ${y - 13} ${cx + 13} ${y + 1}Q${cx} ${y + 9} ${cx - 13} ${y + 1}Z`, WHITE, 2.6) + circ(cx + look * 1.2, y - .5, 5, INK, 0) + (lid ? path(`M${cx - 13} ${y + 1}Q${cx} ${y - 13} ${cx + 13} ${y + 1}Q${cx} ${y - 3} ${cx - 13} ${y + 1}Z`, "rgba(120,60,40,.85)", 2) : "") + line(brow, 4);
  }).join("");
}
function mouth(mood, x, y) {
  return { smile: line(`M${x - 11} ${y - 2}q11 11 22 0`, 3.5), happy: path(`M${x - 13} ${y - 4}h26q-3 16 -13 16t-13 -16Z`, "#7c1d22"), smug: line(`M${x - 9} ${y + 2}q12 4 18 -6`, 3.5), angry: line(`M${x - 11} ${y + 4}q11 -10 22 0`, 3.5), sad: line(`M${x - 10} ${y + 4}q10 -9 20 0`, 3.5), shock: oval(x, y + 2, 7, 9, "#7c1d22"), calm: line(`M${x - 9} ${y}h18`, 3.5), sleepy: line(`M${x - 7} ${y}h14`, 3.5), bored: line(`M${x - 9} ${y + 1}h18`, 3.5) }[mood];
}
// A person from the chest up. The feet of the drawing are at 0,0.
function person({ skin = "#c98254", hair = "#2a1a1c", style = "side", wear = "kurta", cloth = LEAF, trim = GOLD, mood = "calm", tash = 0, glasses = 0, bindi = 0, beard = 0, look = 0, old = 0 } = {}) {
  const h = old ? "#d9d4cc" : hair;
  const body = "M-80 2C-82 -46 -46 -62 0 -62C46 -62 82 -46 80 2Z";
  let s = "";
  if (style === "bun") s += circ(0, -178, 19, h) + path("M-44 -120C-52 -186 52 -186 44 -120L40 -98C30 -110 -30 -110 -40 -98Z", h);
  if (style === "long") s += path("M-46 -126C-56 -190 56 -190 46 -126C50 -90 60 -70 50 -44L-50 -44C-60 -70 -50 -90 -46 -126Z", h);
  s += path(body, cloth) + path("M20 -61C54 -56 82 -42 80 2H34C48 -20 40 -44 20 -61Z", DARK, 0);
  if (wear === "kurta") s += path("M-9 -64V-14H9V-64Z", trim, 2.5) + times(3, (i) => circ(0, -50 + i * 14, 2.6, INK, 0));
  if (wear === "sari") s += path("M-46 -56C-10 -20 40 -8 78 -14L80 2H18C-20 -10 -56 -30 -64 -42Z", trim) + line("M-52 -48C-14 -14 34 -2 74 -6", 3, RED);
  if (wear === "suit") s += path("M-22 -62L0 -14L22 -62Z", WHITE) + path("M-5 -56H5L8 -24L0 -12L-8 -24Z", RED, 2.5) + path("M-24 -63L-40 -36L-20 -30L-2 -6L-14 -58Z", cloth) + path("M24 -63L40 -36L20 -30L2 -6L14 -58Z", cloth);
  if (wear === "judge") s += path("M-20 -62L0 -34L20 -62Z", WHITE) + path("M-4 -42L-16 -2H-2L0 -34L2 -2H16L4 -42Z", WHITE, 2.5);
  if (wear === "scrubs") s += path("M-22 -62L0 -30L22 -62Z", skin) + line("M-26 -60C-30 -20 -6 -14 -4 0M26 -60C30 -30 18 -22 16 -14", 3.5, "#3a4358") + circ(16, -11, 6, GREY, 2.5);
  if (wear === "vest") s += path("M-26 -62L0 -22L26 -62Z", WHITE) + path("M-5 -56H5L7 -36L0 -26L-7 -36Z", BLUE, 2.5) + times(4, (i) => line(`M${-66 + i * 6} ${-30 + i * 8}h${132 - i * 12}`, 2, trim));
  s += path("M-15 -86V-60Q0 -48 15 -60V-86Z", skin) + path("M-15 -76Q4 -62 15 -76V-68Q0 -58 -15 -68Z", DARK, 0);
  s += circ(-40, -120, 9, skin) + circ(40, -120, 9, skin);
  s += path("M-40 -128C-42 -176 42 -176 40 -128C40 -98 22 -74 0 -74C-22 -74 -40 -98 -40 -128Z", skin) + path("M14 -164C42 -158 42 -120 38 -110C34 -90 18 -76 4 -74C26 -92 34 -130 14 -164Z", DARK, 0);
  if (beard) s += path("M-40 -122C-36 -104 -18 -104 0 -106C18 -104 36 -104 40 -122C42 -90 24 -62 0 -62C-24 -62 -42 -90 -40 -122Z", h);
  if (style === "side") s += path("M-43 -122C-50 -186 46 -190 44 -124C36 -132 34 -146 26 -152C8 -142 -20 -146 -32 -152C-34 -140 -38 -132 -43 -122Z", h);
  if (style === "bald") s += path("M-43 -112C-50 -130 -46 -146 -38 -152C-38 -138 -38 -124 -36 -112Z", h) + path("M43 -112C50 -130 46 -146 38 -152C38 -138 38 -124 36 -112Z", h) + line("M-14 -160q14 -7 26 0", 2.5, h) + line("M-10 -154q12 -5 20 0", 2.5, h);
  if (style === "bun" || style === "long") s += path("M-42 -122C-48 -180 48 -180 42 -122C36 -146 14 -156 0 -158C-14 -156 -36 -146 -42 -122Z", h);
  if (style === "curly") s += [[-36, -140, 14], [-28, -158, 16], [-8, -168, 17], [14, -167, 16], [32, -154, 15], [40, -136, 12]].map(([x, y, r]) => circ(x, y, r, h)).join("") + path("M-34 -146Q0 -168 36 -146L28 -158Q0 -172 -26 -158Z", h, 0);
  if (style === "cap") s += path("M-46 -134C-46 -186 46 -186 46 -134Q0 -148 -46 -134Z", "#7fc0b4") + line("M-44 -140Q0 -154 44 -140", 2.5);
  s += eyes(mood, 0, -122, look);
  if (glasses) s += times(2, (i) => circ(i ? 17 : -17, -121, 15, "rgba(255,255,255,.25)", 3)) + line("M-2 -122h4M-32 -124l-8 -3M32 -124l8 -3", 3);
  s += line("M1 -118q9 14 -3 18", 3);
  if (tash) s += path("M0 -96C-8 -104 -22 -100 -28 -90C-18 -92 -8 -90 0 -92C8 -90 18 -92 28 -90C22 -100 8 -104 0 -96Z", h, 2);
  s += mouth(mood, 0, tash ? -84 : -89);
  if (bindi) s += circ(0, -141, 4, RED, 1.5) + circ(-40, -106, 4.5, GOLD, 2) + circ(40, -106, 4.5, GOLD, 2);
  return s;
}
const WHO = {
  pinto: { cloth: "#5c8fbf", trim: WHITE, tash: 1, style: "side" },
  auntie: { cloth: RED, trim: GOLD, wear: "sari", style: "bun", bindi: 1, skin: "#b8713f", glasses: 1 },
  uncle: { cloth: "#c9702f", trim: CLOTH, tash: 1, style: "bald", old: 1, skin: "#b8713f" },
  owner: { cloth: PINK, trim: BLUE, wear: "sari", style: "long", skin: "#9c5a34" },
  runner: { cloth: "#6b4a93", trim: PINK, wear: "suit", style: "long", skin: "#c98254" },
  boss: { cloth: "#3b4a6e", wear: "suit", style: "side", glasses: 1, skin: "#d79a6c" },
  tourist: { cloth: "#f0c14b", trim: RED, style: "curly", skin: "#eec09a", hair: "#a3532a" },
  neighbour: { cloth: "#3f9c8f", trim: GOLD, style: "curly", skin: "#8a4f2f" },
  architect: { cloth: "#2b2b33", trim: "#2b2b33", style: "side", glasses: 1, beard: 1, skin: "#c98254" },
  meera: { cloth: LEAF, trim: GOLD, wear: "sari", style: "bun", skin: "#a8663c", bindi: 1 },
  you: { cloth: GOLD, trim: RED, style: "side", skin: "#c98254" },
};
const P = {};
for (const k in WHO) P[k] = (o = {}) => person({ ...WHO[k], ...o });
P.judge = (o) => person({ ...WHO.pinto, wear: "judge", cloth: "#25222c", old: 1, ...o });
P.surgeon = (o) => person({ skin: "#c98254", wear: "scrubs", cloth: "#7fc0b4", style: "cap", ...o });

// The clerk at the Department of Karma. He has seen your file.
function clerk(mood = "bored") {
  const file = (x, y, c, w = 78) => box(x, y, w, 13, c, 2) + line(`M${x + 22} ${y}v13M${x + w - 22} ${y}v13`, 3, RED);
  return `<g>${times(7, (i) => file(-196 + (i % 3) * 5, -26 - i * 14, [CLOTH, "#e7b98a", "#f3d9a4", PINK][i % 4]))}${times(4, (i) => file(118 - (i % 2) * 6, -26 - i * 14, ["#f3d9a4", CLOTH, "#9cc7b0", "#e7b98a"][i]))}
  ${at(0, 6, 1.02, 0, person({ wear: "vest", cloth: "#7d4b33", trim: GOLD, style: "bald", tash: 1, glasses: 1, skin: "#c0794a", mood }))}
  ${path("M-206 -14H206V44H-206Z", "#7a2f22")}${path("M-206 -14H206V-2H-206Z", "#b1512f")}${times(9, (i) => path(`M${-188 + i * 47} 22l11 -11l11 11l-11 11Z`, GOLD, 2))}
  ${at(66, -14, .5, 0, P.stamp())}${at(-66, -13, .42, -8, P.ledger())}</g>`;
}
P.clerk = (o = {}) => clerk(o.mood);

// ---------- animals ----------
P.pigeon = ({ hat, mood, crown } = {}) => line("M-6 44v18M12 44v18M-14 62h16M4 62h16", 4, "#d9574a") + path("M-62 22L-30 6L-34 34Z", "#5d6a8c") + path("M-42 20C-40 -12 -4 -18 10 -34C16 -66 58 -62 56 -32C56 -8 50 8 44 24C34 50 -30 56 -42 20Z", GREY) + path("M10 -34C10 -20 30 -8 54 -18C54 -6 50 8 46 18C28 14 6 0 10 -34Z", "#4f9a86") + path("M8 -20C14 -6 34 4 52 0L48 14C30 10 8 -2 8 -20Z", "#8b5aa0", 0) + path("M-34 14C-14 -4 14 2 22 22C6 38 -22 36 -34 14Z", "#6b7797") + line("M-20 18q14 8 32 4M-12 26q10 4 20 1", 2.5) + path("M55 -40L74 -32L55 -27Z", "#efc06a") + circ(56, -40, 5, WHITE, 2.5) + circ(38, -40, 9, "#f58a2c") + circ(40, -40, 4, INK, 0) + (mood === "angry" ? line("M26 -52L46 -46", 4) : "") + (hat ? path("M12 -54H60L54 -62H48V-82H24V-62H18Z", "#3b2a2a") + line("M24 -66H48", 4, RED) : "") + (crown ? path("M20 -58L18 -80L30 -70L38 -86L46 -70L56 -80L54 -58Z", GOLD) : "");
P.goat = ({ boss, mood } = {}) => path("M-70 60L-66 10H-52L-54 60ZM-30 60L-30 14H-14L-16 60ZM24 60L20 14H36L36 60ZM52 60L46 8H62L64 60Z", "#e8d6bd") + path("M-80 -18C-74 -44 30 -42 52 -36C76 -30 72 22 56 24C20 34 -50 34 -70 22C-82 14 -84 0 -80 -18Z", WHITE) + path("M-40 -36C-28 -10 6 -8 16 -38Z", BROWN) + path("M-80 -14L-96 -30L-76 -30Z", WHITE) + path("M40 -40C44 -96 52 -92 60 -96C96 -100 108 -66 106 -50C104 -36 84 -30 76 -34C70 -14 56 -8 44 -10Z", WHITE) + path("M60 -94C50 -122 36 -126 28 -120C40 -114 46 -104 50 -88ZM74 -96C70 -126 58 -136 48 -134C58 -124 62 -112 64 -94Z", "#c9a06a") + path("M52 -84L26 -78L50 -68Z", PINK) + path("M84 -34C84 -18 78 -10 74 -6C70 -14 70 -24 72 -34Z", "#e8d6bd") + oval(80, -72, 9, 7, GOLD, 2.5) + box(75, -74, 10, 4, INK, 1, 0) + line(mood === "smug" ? "M70 -82L90 -78" : "M70 -84q10 -5 20 0", 4) + line("M88 -42q8 0 12 -6", 3) + (boss ? circ(80, -72, 13, "none", 3) + line("M67 -74L52 -78", 3) + path("M50 -12L62 -10L66 20L56 30L48 18Z", RED) : "");

// ---------- things, all about 100 wide around 0,0 ----------
P.stapler = ({ face } = {}) => path("M-58 24H54C62 24 62 38 54 38H-54C-62 38 -62 24 -58 24Z", "#8e1822") + path("M-52 24L-46 8H40V24Z", "#b9bfca") + path("M-56 6C-60 -18 -40 -26 -18 -24L46 -10C60 -6 60 10 48 12L-46 14C-52 14 -55 12 -56 6Z", RED) + path("M-44 -10C-36 -18 -24 -17 -14 -16L36 -5", "none", 0) + line("M-42 -10C-34 -17 -24 -16 -14 -15L34 -4", 4, "#f07a72") + circ(-42, 10, 6, GOLD, 2.5) + (face ? at(6, 96, .8, 0, eyes("smug", 0, -120)) : "");
P.paper = ({ t = "CV", c = WHITE, n = 4 } = {}) => path("M-32 -44H20L34 -30V44H-32Z", c) + path("M20 -44V-30H34Z", "#dccfb2") + word(t, -2, -18, 20) + times(n, (i) => line(`M-20 ${-4 + i * 11}h${i % 2 ? 30 : 40}`, 3, "#9c8c78"));
P.gavel = () => at(0, 0, 1, -28, box(-8, -8, 74, 14, BROWN, 6) + box(-44, -28, 42, 54, "#a65f35", 6) + line("M-34 -28V26M-12 -28V26", 3, GOLD)) + box(-50, 34, 78, 13, "#6a3420", 4);
P.house = ({ c = PINK, sign } = {}) => path("M-52 48V-6H52V48Z", c) + path("M-62 -4L0 -50L62 -4Z", RED) + path("M-14 48V20C-14 4 14 4 14 20V48Z", BLUE) + times(2, (i) => path(`M${i ? 26 : -42} 28V14C${i ? 26 : -42} 4 ${i ? 42 : -26} 4 ${i ? 42 : -26} 14V28Z`, GOLD)) + (sign ? at(0, -16, 1, -4, box(-44, -13, 88, 26, WHITE) + word(sign, 0, 6, Math.min(18, 134 / sign.length), RED)) : "");
P.tower = ({ n = 5, c = "#e9a15c", ladder } = {}) => box(-34, 50 - n * 22, 68, n * 22, c) + path(`M-40 ${50 - n * 22}H40L30 ${38 - n * 22}H-30Z`, RED) + times(n, (i) => times(2, (j) => path(`M${-22 + j * 26} ${44 - i * 22}v-10q9 -8 18 0v10Z`, (i + j) % 3 ? "#ffe6a3" : BLUE, 2.4))) + (ladder ? line(`M44 50V${40 - n * 22}M56 50V${40 - n * 22}` + times(n * 2, (i) => `M44 ${44 - i * 11}h12`), 3, BROWN) : "");
P.jar = ({ lid = RED } = {}) => path("M-26 -24C-36 -18 -36 -8 -36 0V32C-36 44 36 44 36 32V0C36 -8 36 -18 26 -24Z", "#d9e27c") + path("M-36 4C-20 -4 20 12 36 2V32C36 44 -36 44 -36 32Z", "#a9b83a") + circ(-14, 20, 9, "#e8ef9a", 2.4) + circ(12, 14, 10, "#e8ef9a", 2.4) + circ(4, 32, 8, "#e8ef9a", 2.4) + box(-30, -38, 60, 16, lid, 4) + box(-20, -8, 40, 18, WHITE, 2, 2.4) + word("lime", 0, 6, 14) + line("M-28 -6V22", 4, "rgba(255,255,255,.7)");
P.shelf = ({ fall } = {}) => times(3, (r) => at(0, -44 + r * 44, 1, fall ? [-16, 9, -5][r] : 0, box(-78, 14, 156, 8, BROWN, 2) + times(5, (i) => at(-60 + i * 30 + (fall ? r * 6 : 0), 0, .36, fall ? (i * 31) % 60 - 30 : 0, P.jar({ lid: [RED, BLUE, LEAF][(i + r) % 3] })))));
P.phone = () => at(0, 0, 1, 12, box(-24, -44, 48, 88, "#2b2b3a", 8) + box(-19, -34, 38, 62, "#9be0c5", 3, 2) + circ(0, 36, 4, GREY, 2)) + line("M36 -36q14 10 14 28M46 -48q22 16 22 44", 4, RED);
P.lift = ({ open = 0, sign = "4" } = {}) => box(-58, -58, 116, 116, "#c7a35b", 3) + box(-46, -40, 92, 98, "#4b3526", 0) + box(-46, -40, 46 - open * 30, 98, "#d8dde3", 0) + box(open * 30, -40, 46 - open * 30, 98, "#d8dde3", 0) + (open ? "" : line("M0 -40V58")) + box(-16, -56, 32, 14, INK, 2, 0) + word(sign, 0, -45, 13, GOLD);
P.table = () => path("M-86 0H86L98 22H-98Z", "#a65f35") + path("M-98 22H98V32H-98Z", "#6a3420") + line("M-80 32V58M80 32V58", 6, "#6a3420") + times(5, (i) => at(-66 + i * 33, 8, .22, i * 5 - 10, P.paper({ t: "", n: 5 })));
P.stairs = () => path("M-60 50V34H-36V16H-12V-2H12V-20H36V-38H60V50Z", "#d8a37a") + line("M-60 34H-36V16H-12V-2H12V-20H36V-38H60", 5) + line("M-56 6L56 -70M-56 6V34M0 -32V-2M56 -70V-38", 4, RED);
P.book = ({ t = "", c = BLUE, stuck } = {}) => stuck ? path("M0 -28C-24 -42 -52 -38 -64 -32V36C-50 30 -24 28 0 40C24 28 50 30 64 36V-32C52 -38 24 -42 0 -28Z", WHITE) + line("M0 -28V40") + times(4, (i) => line(`M-52 ${-18 + i * 12}q20 -4 40 4`, 2.5, "#9c8c78")) + path("M14 -22C30 -32 50 -28 54 -10C60 10 44 26 28 22C10 18 6 -8 14 -22Z", "#a9cf6a") : path("M-32 -46H36Q42 -46 42 -40V40H-40V-38Q-40 -46 -32 -46Z", c) + path("M42 38H-32C-42 38 -42 52 -32 52H42V47H-28V43H42Z", WHITE, 2.4) + line("M-28 -46V38", 4, GOLD) + (t ? t.split("|").map((w, i) => word(w, 6, -12 + i * 18, 14, GOLD)).join("") : circ(8, -6, 15, GOLD));
P.coins = ({ n = 6 } = {}) => times(n, (i) => oval(-34 + (i % 3) * 34, 36 - Math.floor(i / 3) * 11 - (i % 3 === 1 ? 6 : 0), 19, 8, GOLD)) + circ(4, -18, 20, GOLD) + word("₹", 4, -10, 24);
P.sneeze = () => path("M-50 0C-60 -20 -40 -34 -26 -28C-20 -46 8 -46 14 -30C34 -36 48 -18 40 -2C56 10 42 30 24 24C14 38 -14 38 -20 24C-40 32 -56 16 -50 0Z", "#cfe8a8") + word("achoo", -4, 5, 24);
P.umbrella = ({ c = RED, r = 0 } = {}) => at(0, 0, 1, r, line("M0 -40V44Q0 56 12 54Q20 52 18 42", 5, BROWN) + path("M-58 -4C-54 -54 54 -54 58 -4Q44 -14 30 -4Q14 -14 0 -4Q-14 -14 -30 -4Q-44 -14 -58 -4Z", c) + path("M0 -42C-18 -34 -30 -20 -30 -4Q-14 -14 0 -4Q14 -14 30 -4C30 -20 18 -34 0 -42Z", GOLD) + line("M0 -50V-42", 5));
P.rain = () => times(16, (i) => line(`M${-150 + (i * 47) % 310} ${-90 + (i * 61) % 170}l-7 18`, 3.5, "#3d74a8"));
P.town = ({ sign = "" } = {}) => at(-56, 6, .62, 0, P.house({ c: "#f0c987" })) + at(52, 2, .7, 0, P.house({ c: "#9cc7b0" })) + at(0, -2, .8, 0, P.tower({ n: 4, c: PINK })) + (sign ? box(-52, 26, 104, 26, WHITE) + word(sign, 0, 45, 17, RED) : "");
P.form = ({ t = "FORM", stamp } = {}) => box(-38, -50, 76, 100, WHITE) + word(t, 0, -30, 16) + times(4, (i) => box(-28, -20 + i * 16, 10, 10, i === 2 ? RED : WHITE, 1, 2.4) + line(`M-12 ${-14 + i * 16}h38`, 3, "#9c8c78")) + (stamp ? at(6, 26, 1, -14, box(-34, -11, 68, 22, "none", 3) + word(stamp, 0, 6, 16, RED)) : "");
P.photo = ({ wanted } = {}) => box(-54, -46, 108, 92, WHITE) + box(-45, -37, 90, 62, SKY, 0) + path("M-45 25V8L-20 -12L6 10L24 -4L45 14V25Z", LEAF) + at(-6, 25, .28, 0, P.tourist({ mood: "happy" })) + path("M14 -37C10 -4 26 10 45 8V-37Z", "#e2a67c") + path("M22 -14Q34 -6 45 -10", "none", 2.5) + (wanted ? word("WANTED", 0, 41, 18, RED) : line("M-22 35h44", 3, "#9c8c78"));
P.train = () => path("M-70 30V-14C-70 -34 40 -38 60 -18C72 -6 74 14 72 30Z", BLUE) + path("M-70 4H72V14H-70Z", GOLD) + times(4, (i) => box(-60 + i * 26, -20, 18, 18, "#ffe6a3", 3)) + times(4, (i) => circ(-50 + i * 34, 34, 9, "#3b2a2a")) + line("M-90 -14h14M-96 2h18M-90 18h14", 4);
P.hotel = () => at(0, 0, 1, 0, P.tower({ n: 5, c: "#c57bb0" })) + box(-46, -76, 92, 24, BLUE) + word("KARAOKE", 0, -58, 18, GOLD);
P.note = () => line("M-16 24V-22L20 -30V16", 5) + oval(-23, 25, 9, 7, INK, 0) + oval(13, 17, 9, 7, INK, 0);
P.mail = ({ n } = {}) => box(-46, -30, 92, 62, WHITE) + path("M-46 -30L0 8L46 -30Z", "#f3d9a4") + (n ? at(42, -32, 1, 0, box(-30, -14, 60, 28, RED, 14) + word(n, 0, 8, 19, WHITE)) : "");
P.server = ({ fire } = {}) => (fire ? path("M-36 -38C-50 -66 -28 -72 -26 -92C-10 -82 -8 -72 -2 -64C4 -84 20 -88 22 -104C42 -82 44 -56 34 -38Z", "#f0641f") + path("M-18 -38C-22 -56 -6 -58 0 -74C12 -62 20 -52 14 -38Z", GOLD) : "") + box(-40, -40, 80, 90, "#4d5877", 5) + times(4, (i) => box(-32, -32 + i * 20, 64, 14, "#2c3450", 2, 2) + circ(22, -25 + i * 20, 3, fire ? RED : "#7be0a0", 0) + line(`M-26 ${-25 + i * 20}h28`, 2.5, "#8b93a8"));
P.list = ({ t = "LIST" } = {}) => box(-36, -48, 72, 98, "#f3d9a4") + box(-16, -56, 32, 14, GREY) + word(t, 0, -22, 17) + line("M-24 -4h48", 4, RED) + times(3, (i) => line(`M-24 ${12 + i * 13}h48`, 2, "#cbb08a"));
P.trophy = () => path("M-28 -44H28C28 0 14 14 0 14C-14 14 -28 0 -28 -44Z", GOLD) + line("M-28 -34C-52 -34 -46 -4 -22 -4M28 -34C52 -34 46 -4 22 -4", 5) + box(-7, 14, 14, 16, "#c9831a", 0) + box(-26, 30, 52, 16, BROWN) + word("1", 0, -12, 26, RED);
P.queue = ({ n = 7 } = {}) => times(n, (i) => at(-126 + i * (252 / (n - 1)), 34 + (i % 2) * 4, .34, 0, person({ ...Object.values(WHO)[(i * 3 + 1) % 9], mood: ["bored", "calm", "sleepy", "angry"][i % 4] })));
P.sign = ({ t = "", c = BLUE, z = 18 } = {}) => line("M0 -10V54", 7, BROWN) + box(-62, -44, 124, t.includes("|") ? 50 : 36, c, 4) + t.split("|").map((w, i) => word(w, 0, -20 + i * 20, z, WHITE)).join("");
P.plant = ({ n = 5, pot = RED, plastic } = {}) => times(n, (i) => { const a = -80 + i * (160 / Math.max(1, n - 1)); return at(0, 4, 1, a, path("M0 0C-15 -20 -13 -44 0 -58C13 -44 15 -20 0 0Z", plastic ? "#58c27a" : i % 2 ? "#3f9a5c" : LEAF) + line("M0 -4V-48", 2)); }) + path("M-28 4H28L20 46H-20Z", pot) + box(-32, -2, 64, 12, pot, 2) + (plastic ? at(30, 24, 1, 12, box(-4, -9, 40, 18, WHITE, 2, 2) + word("plastic", 16, 5, 11)) : "");
P.jungle = () => times(9, (i) => at(-130 + i * 32, 66, .9 + (i % 3) * .5, (i * 37) % 50 - 25, path("M0 0C-22 -30 -20 -74 0 -98C20 -74 22 -30 0 0Z", ["#3f9a5c", LEAF, "#246b45"][i % 3]) + line("M0 -4V-84", 2.5))) ;
P.can = () => path("M-26 -14H26L20 34H-20Z", "#5c8fbf") + path("M24 -4L54 -26L60 -18L24 18Z", "#5c8fbf") + line("M-26 -8C-56 -8 -52 26 -22 26", 6) + times(4, (i) => line(`M${58 + i * 5} ${-12 + i * 9}l-3 12`, 3.5, "#3d74a8"));
P.drip = () => path("M-90 -56H90V-40C70 -30 60 -44 40 -36C20 -26 0 -42 -20 -34C-40 -26 -60 -42 -90 -36Z", "#9fc3d6") + times(6, (i) => path(`M${-70 + i * 28} ${-18 + (i * 29) % 50}c-8 14 8 14 0 0Z`, "#3d74a8", 2)) + path("M-80 52Q0 36 80 52Q0 66 -80 52Z", "#7fb3d1");
P.wifi = ({ c = BLUE, t = "" } = {}) => line("M-44 -14C-20 -40 20 -40 44 -14M-28 4C-12 -12 12 -12 28 4", 9, c) + circ(0, 22, 8, c, 0) + (t ? word(t, 0, 56, 20) : "");
P.door = ({ t = "" } = {}) => box(-40, -60, 80, 116, "#1f6f7a", 4) + box(-30, -50, 60, 42, "#2d8f9a", 2) + circ(26, 10, 6, GOLD) + box(-22, -40, 44, 20, "#10241f", 3, 2) + word("• •", 0, -24, 20, "#7be0a0") + (t ? box(-68, -96, 136, 32, WHITE, 14) + word(t, 0, -74, 19, RED) : "");
P.printer = () => path("M-26 -20V-50H26V-20Z", WHITE) + box(-48, -22, 96, 46, "#6b7390", 6) + box(-32, 6, 64, 10, "#2c3450", 1) + path("M-26 12H26L32 44H-32Z", WHITE) + times(3, (i) => line(`M-18 ${22 + i * 7}h36`, 2.5, "#9c8c78")) + circ(36, -10, 4, RED, 2);
P.samosa = ({ face, tag } = {}) => path("M0 -44C10 -40 52 26 48 36C40 46 -40 46 -48 36C-52 26 -10 -40 0 -44Z", "#dd9a3d") + path("M0 -44C10 -40 52 26 48 36C44 42 20 44 6 43C22 14 16 -20 0 -44Z", "#b9742a", 0) + line("M-38 28Q0 38 38 28", 2.5, "#a0601f") + line("M-10 -14l-6 14M2 -20l-2 14M-22 8l-5 9", 2.5, "#f6cf83") + (face ? at(0, 92, .72, 0, eyes("bored", 0, -118) + mouth("calm", 0, -94)) : "") + (tag ? box(-46, 48, 92, 24, WHITE) + word(tag, 0, 66, 16) : "");
P.plate = () => oval(0, 30, 74, 16, WHITE) + oval(0, 27, 52, 9, "#e6dbc4", 2);
P.balcony = ({ no } = {}) => path("M-52 20V-46C-52 -70 52 -70 52 -46V20Z", GOLD) + path("M-32 20V-36C-32 -54 32 -54 32 -36V20Z", BLUE) + box(-64, 20, 128, 9, RED) + times(8, (i) => line(`M${-56 + i * 16} 29V54`, 5, RED)) + box(-64, 52, 128, 8, RED) + (no ? at(0, -4, 1, -12, box(-54, -17, 108, 34, WHITE) + word("REJECTED", 0, 8, 22, RED)) : "");
P.car = () => path("M-64 24V4C-60 -6 -40 -8 -34 -10C-24 -32 20 -34 32 -10C50 -8 66 -4 66 24Z", GOLD) + path("M-24 -10C-18 -24 14 -24 20 -10Z", SKY) + circ(-36, 26, 13, "#2b2b33") + circ(38, 26, 13, "#2b2b33") + box(-14, 0, 36, 12, WHITE) + word("₹₹₹", 4, 10, 12, RED);
P.cake = () => box(-44, -4, 88, 48, PINK, 6) + path("M-44 6C-34 18 -26 2 -14 12C-2 22 8 2 20 12C30 20 38 6 44 8V-4H-44Z", WHITE) + times(3, (i) => box(-24 + i * 21, -26, 7, 22, [RED, BLUE, LEAF][i], 1) + path(`M${-20.5 + i * 21} -42c-8 12 8 12 0 0Z`, GOLD, 2)) + oval(0, 46, 60, 8, WHITE);
P.button = () => box(-30, -48, 60, 96, "#c9ced6", 8) + circ(0, -20, 15, GOLD) + path("M-7 -16L0 -27L7 -16Z", INK, 0) + circ(0, 20, 15, GOLD) + path("M-7 16L0 27L7 16Z", INK, 0);
P.knee = () => path("M-70 -26C-20 -36 0 -34 16 -14C30 4 26 30 30 54H-4C-6 34 -8 22 -20 16C-34 12 -56 14 -70 14Z", "#c98254") + circ(10, 2, 13, "#dd9a70") + at(10, 2, .8, 0, line("M-12 -12L12 12M12 -12L-12 12", 5, RED)) + path("M-72 -30H-48V18H-72Z", "#7fc0b4");
P.stamp = () => path("M-8 -40C-20 -62 20 -62 8 -40L12 -14H-12Z", BROWN) + box(-30, -16, 60, 16, RED, 3);
P.ledger = () => box(-48, -18, 96, 18, BLUE, 3) + box(-44, -28, 90, 10, WHITE, 1) + box(-48, -36, 96, 10, BLUE, 3) + line("M-20 -36V0", 5, GOLD);
P.phoneLoud = () => P.phone();
P.crowd = ({ n = 9, who = "pigeon" } = {}) => times(n, (i) => at(-130 + (i % 5) * 62 + (i > 4 ? 30 : 0), 6 + Math.floor(i / 5) * 48, .5, 0, P[who]({ hat: i % 4 === 1, crown: i === 3 })));
P.umbrellas = () => times(9, (i) => at(-128 + (i % 5) * 62 + (i > 4 ? 32 : 0), 0 + Math.floor(i / 5) * 48, .5, (i * 23) % 24 - 12, P.umbrella({ c: [RED, BLUE, LEAF, PINK, "#6b4a93"][i % 5] })));
P.say = ({ t = "", c = WHITE, w = 60, z = 18 } = {}) => ((w = Math.max(w, t.length * z * .54 + 24)), path(`M${-w / 2} -18H${w / 2}V16H-4L-16 30L-18 16H${-w / 2}Z`, c) + word(t, 0, 6, z));
P.thumb = () => path("M-20 50V-20C-20 -56 22 -58 22 -22V50Z", "#e2a67c") + path("M-11 -30C-11 -46 13 -46 13 -30V-20C6 -14 -5 -14 -11 -20Z", "#f6d4bb", 2.5) + line("M-14 10q14 6 28 0", 2.5);

P.prince = (o = {}) => person({ skin: "#8a4f2f", cloth: "#6b4a93", trim: GOLD, tash: 1, ...o }) + path("M-34 -158L-40 -196L-18 -178L0 -204L18 -178L40 -196L34 -158Q0 -170 -34 -158Z", GOLD) + circ(0, -176, 5, RED, 2);
P.lion = ({ mood = "smug" } = {}) => path("M-34 58C-60 50 -92 44 -92 14C-92 -8 -60 -10 -30 -6L30 4V58Z", "#e8a33c") + line("M-88 8C-116 -4 -112 -34 -98 -40", 6, "#c9831a") + circ(-98, -42, 9, "#8a3d16") + times(3, (i) => box(-78 + i * 38, 40, 17, 22, "#e8a33c", 6)) + at(34, -14, 1, 0, times(14, (i) => at(0, 0, 1, i * 25.7, path("M-13 -36Q0 -68 13 -36Z", i % 2 ? "#a64f1c" : "#8a3d16", 2.6))) + circ(0, 0, 40, "#8a3d16", 0) + circ(0, 2, 30, "#f0b75a") + at(0, 128, 1, 0, eyes(mood, 0, -132, 2)) + path("M-8 6H8L0 14Z", INK, 0) + path("M-16 18Q0 26 16 18L10 28L4 22L-4 22L-10 28Z", WHITE, 2.4));
P.cannon = ({ fire } = {}) => at(0, 0, 1, -38, box(-52, -20, 104, 40, "#3d4766", 10) + box(42, -25, 16, 50, GOLD, 4) + box(-20, -20, 9, 40, RED, 0)) + circ(-14, 38, 22, BROWN) + circ(-14, 38, 7, GOLD) + (fire ? at(56, -46, 1, 20, times(8, (i) => at(0, 0, 1, i * 45, path("M-9 -12L0 -36L9 -12Z", i % 2 ? GOLD : "#f0641f", 2))) + circ(0, 0, 13, WHITE, 2)) : "");
P.piano = ({ coins } = {}) => box(-62, -46, 124, 92, "#3a2430", 5) + box(-70, 4, 140, 18, "#3a2430", 4) + box(-62, 6, 124, 11, WHITE, 1, 2.4) + times(8, (i) => box(-52 + i * 14, 6, 6, 7, INK, 0, 0)) + box(-50, -36, 100, 30, "#5a3646", 3, 2) + (coins ? at(0, -44, .9, 0, P.coins({ n: 9 })) : "") + line("M-50 46v14M50 46v14", 7);
P.vase = ({ broken, eyes: e, glued } = {}) => { const v = path("M-16 -54H16L12 -38C44 -26 42 28 18 48H-18C-42 28 -44 -26 -12 -38Z", "#3f8fa8") + line("M-32 -12Q0 6 32 -12M-32 14Q0 32 32 14", 4, GOLD) + times(4, (i) => circ(-21 + i * 14, 4 + (i % 3 ? 5 : 0), 3.5, WHITE, 0)); return broken ? at(-34, 30, .8, 0, path("M-34 20L-26 -14L-2 -20L6 4L20 20Z", "#3f8fa8")) + at(26, 26, .8, 20, path("M-24 20L-14 -10L14 -16L26 20Z", "#3f8fa8") + line("M-16 6H22", 4, GOLD)) + at(2, -2, .7, 40, path("M-14 12L-4 -14L16 4Z", "#3f8fa8")) + at(58, 42, .5, 0, path("M-14 12L-4 -14L16 4Z", "#3f8fa8")) : v + (e ? box(-30, -22, 60, 28, INK, 12) + at(0, 118, .9, 0, eyes("shock", 0, -140)) : "") + (glued ? line("M-30 -20L-8 -6L-14 12L6 26L2 46M-8 -6L24 -28M6 26L30 14", 3, "#fff3c9") : ""); };
P.ghost = ({ mood = "smug" } = {}) => path("M-40 54C-60 20 -58 -50 0 -54C58 -50 60 20 40 54L26 40L12 56L0 42L-12 56L-26 40Z", "#d6f0df") + path("M-34 -40L-36 -72L-14 -58L0 -80L14 -58L36 -72L34 -40Q0 -56 -34 -40Z", GOLD) + at(0, 106, 1, 0, eyes(mood, 0, -118) + mouth(mood, 0, -92)) + line("M-54 6Q-78 -2 -74 -26M54 6Q78 -2 74 -26", 7, "#a9d8bb");
P.key = () => circ(-30, 0, 24, GOLD) + circ(-30, 0, 9, CLOTH) + path("M-7 -7H56V22H44V7H34V18H22V7H-7Z", GOLD);
P.flower = () => line("M0 6V52", 6, LEAF) + path("M0 40C-24 36 -32 18 -34 10C-14 12 -2 24 0 40Z", LEAF) + times(9, (i) => at(0, -20, 1, i * 40, path("M0 -10C-17 -26 -12 -50 0 -56C12 -50 17 -26 0 -10Z", i % 2 ? PINK : "#6b4a93", 2.6))) + circ(0, -20, 15, GOLD) + at(0, 62, .55, 0, eyes("happy", 0, -150));
P.scales = ({ tilt = 0, l = 0, r = 0 } = {}) => { const a = Math.max(-1, Math.min(1, tilt)) * 15, dy = Math.sin(a * Math.PI / 180) * 44, pan = (x, y, n, c) => line(`M${x} ${y}l-16 26M${x} ${y}l16 26`, 2.4) + times(Math.min(6, n), (i) => circ(x - 10 + (i % 3) * 10, y + 20 - Math.floor(i / 3) * 9, 5.4, c, 2)) + path(`M${x - 21} ${y + 26}h42q-6 13 -21 13t-21 -13Z`, GOLD, 3); return line("M0 -30V44", 7, BROWN) + box(-24, 42, 48, 10, BROWN, 4) + pan(-44, -24 - dy, l, LEAF) + pan(44, -24 + dy, r, RED) + at(0, -26, 1, a, line("M-46 0H46", 6, "#c9831a")) + circ(0, -26, 7, GOLD); };
P.lamp = ({ left = 1 } = {}) => (left > 0 ? path(`M22 -4C${8 - left * 6} ${-20 - left * 8} 20 ${-34 - left * 14} 24 ${-44 - left * 22}C34 ${-34 - left * 10} 42 -18 30 -4Z`, "#f0641f", 2.6) + path("M23 -4C18 -14 24 -20 25 -28C31 -20 33 -10 29 -4Z", GOLD, 0) : line("M27 -8q-8 -10 0 -18t0 -18", 3.4, "#8b8b95")) + path("M-46 -6C-46 34 20 38 34 2L40 -8L22 -2Z", "#c9702f") + path("M-46 -6Q-8 10 24 -2Q-8 -16 -46 -6Z", "#7a2f22", 2.6) + (left > 0 ? path(`M${-10 - 30 * left} -4Q-8 ${4 + left * 3} ${6 + 14 * left} -2Q-8 ${-8 - left * 4} ${-10 - 30 * left} -4Z`, GOLD, 0) : "") + box(-22, 24, 28, 8, "#7a2f22", 3);
P.sleep = () => word("z", -14, 8, 26, WHITE) + word("z", 4, -10, 20, WHITE);
/** The hearing: who came to speak for you, and who came to speak against you. */
P.court = ({ pro = [], con = [], tilt = 0 } = {}) => {
  const side = (l, d) => l.slice(0, 6).map(([n, o], i, a) => { const tall = WHO[n] || ["judge", "surgeon", "prince", "cop", "reaper"].includes(n), cols = Math.min(3, a.length), x = d * (52 + (i % 3) * (cols > 1 ? 47 : 0) + (i > 2 ? 10 : 0) + (cols === 1 ? 36 : 0)), y = i > 2 ? 54 : 94; return [y, at(180 + x, y + (tall ? 26 : 0), (tall ? .35 : .4) * (i > 2 ? .9 : 1), 0, P[n](o))]; }).sort((a, b) => a[0] - b[0]).map((x) => x[1]).join("");
  return `${side(pro, -1)}${side(con, 1)}${box(-4, 118, 368, 110, "#7a2f22", 0)}${times(12, (i) => path(`M${4 + i * 32} 206l8 -8l8 8l-8 8Z`, GOLD, 0))}${box(12, 128, 92, 28, LEAF, 5)}${word("FOR", 58, 149, 20, WHITE)}${box(256, 128, 96, 28, RED, 5)}${word("AGAINST", 304, 149, 20, WHITE)}${at(180, 154, 1.02, 0, P.scales({ tilt, l: pro.length, r: con.length }))}`;
};

P.dog = ({ mood = "calm" } = {}) => path("M-56 58V6C-56 -10 -30 -14 -4 -10L26 -4V58H10V30H-34V58Z", "#b9793f") + line("M-56 4C-74 -4 -76 -22 -68 -32", 7, "#8a4b2a") + circ(26, -22, 30, "#d39a5c") + path("M2 -44C-16 -46 -18 -14 -6 -4C4 -10 6 -28 8 -40ZM48 -44C66 -46 68 -14 56 -4C48 -10 46 -28 44 -40Z", "#8a4b2a") + at(26, 92, .8, 0, eyes(mood, 0, -148, 1)) + oval(26, -12, 8, 6, INK, 0) + line("M16 0q10 8 20 0", 3.4) + box(6, 10, 40, 8, RED, 3);
P.parrot = () => line("M-46 58H46", 7, BROWN) + path("M8 30L26 74L4 64L-8 76L-10 34Z", BLUE) + path("M-26 -20C-30 -62 32 -62 28 -18C30 20 18 44 -2 46C-24 40 -28 10 -26 -20Z", "#2f9a5a") + path("M4 -14C30 -8 28 26 6 38C-6 22 -8 0 4 -14Z", GOLD) + path("M-24 -30C-46 -30 -48 -12 -38 0C-34 -10 -28 -12 -22 -12Z", "#3b3b44") + circ(-8, -30, 11, WHITE, 2.6) + circ(-10, -29, 4.4, INK, 0) + path("M4 -52C6 -70 18 -74 28 -72C22 -64 22 -56 20 -48Z", RED);
P.carpet = ({ open } = {}) => open ? path("M-84 20L-60 -14H84L60 20Z", RED) + path("M-66 14L-50 -8H66L50 14Z", GOLD, 2) + path("M-46 8L-36 -3H46L36 8Z", BLUE, 2) : box(-78, -22, 150, 44, RED, 20) + times(4, (i) => box(-52 + i * 30, -22, 9, 44, GOLD, 0, 2)) + circ(72, 0, 22, "#8e1822") + line("M72 -12a12 12 0 1 1 -10 18a7 7 0 1 1 10 -8", 3, GOLD) + path("M-78 -10h-20q-8 0 -8 -14h10v6h18ZM-78 14h-20q-8 0 -8 -14h10v6h18Z", "#2b2b33");
P.coffin = ({ t = "" } = {}) => path("M-84 -14L-50 -34H72L86 -14L72 6H-50Z", "#8a4b2a") + path("M-84 -14L-50 6H72L86 -14V10L72 32H-50L-84 10Z", "#5e2f1a") + line("M-44 18H66", 5, GOLD) + line("M-20 -14H30M-6 -24V-4", 6, GOLD) + (t ? word(t, 10, 26, 16, WHITE) : "");
P.grave = ({ t = "R.I.P." } = {}) => path("M-36 50V-16C-36 -56 36 -56 36 -16V50Z", "#a9afba") + path("M14 -44C38 -36 36 -20 36 -16V50H22V-16C22 -30 20 -38 14 -44Z", DARK, 0) + word(t, -1, -4, 20) + line("M-22 10H20M-22 22H12", 3, "#6e7480") + path("M-58 54Q0 34 58 54Z", "#5e7a3f");
P.pills = ({ mint } = {}) => box(-24, -26, 48, 72, mint ? "#bfe4d0" : "#e07b3c", 8) + box(-28, -44, 56, 20, WHITE, 5) + box(-24, -8, 48, 32, WHITE, 0, 2.4) + (mint ? word("mints", 0, 14, 17, LEAF) : word("pills", 0, 14, 17, RED)) + times(3, (i) => oval(40 + i * 17, 42 - (i % 2) * 6, 9, 5, mint ? WHITE : RED, 2.4));
P.cop = (o = {}) => person({ cloth: "#2f4478", wear: "suit", tash: 1, skin: "#b8713f", ...o }) + path("M-48 -146C-50 -188 50 -188 48 -146Q0 -160 -48 -146Z", "#20305c") + path("M-46 -146Q0 -162 46 -146Q38 -134 0 -140Q-38 -134 -46 -146Z", INK) + circ(0, -164, 7, GOLD, 2.4);
P.bomb = ({ lit } = {}) => circ(0, 8, 42, "#2b2b3a") + path("M-24 -12Q-12 -28 6 -26", "none", 5) + line("M-24 -8Q-14 -24 4 -22", 5, "#8b93a8") + box(-10, -46, 22, 14, "#4d5877") + line("M2 -46C4 -66 24 -62 30 -74", 5, BROWN) + (lit ? at(32, -78, .6, 0, times(8, (i) => at(0, 0, 1, i * 45, path("M-7 -6L0 -28L7 -6Z", i % 2 ? GOLD : "#f0641f", 2)))) : "");
P.reaper = ({ mood = "calm", tea } = {}) => line("M70 6V-176", 7, BROWN) + path("M70 -172C30 -196 -14 -186 -30 -160C-4 -170 40 -168 72 -152Z", "#c9ced6") + path("M-72 4C-76 -60 -58 -84 -44 -96C-56 -176 56 -176 44 -96C58 -84 76 -60 72 4Z", "#2b2636") + path("M-32 -110C-34 -160 34 -160 32 -110C30 -84 14 -74 0 -74C-14 -74 -30 -84 -32 -110Z", "#f4ecd9") + at(0, 6, 1, 0, eyes(mood, 0, -122)) + path("M-4 -98L0 -106L4 -98Z", INK, 0) + line("M-14 -88H14M-8 -92v8M0 -92v8M8 -92v8", 2.6) + (tea ? at(-34, -22, .62, 0, P.cup()) : "");
P.cup = ({ c = WHITE, t = "" } = {}) => path("M-34 -16H34C34 22 20 32 0 32C-20 32 -34 22 -34 -16Z", c) + line("M34 -8C56 -10 54 18 26 18", 6) + oval(0, -16, 34, 8, "#a8522a") + line("M-12 -32q-8 -10 0 -20M10 -32q-8 -10 0 -20", 3.4, "#8b8b95") + (t ? word(t, 0, 14, 16, RED) : "");
P.bridge = ({ down } = {}) => (down ? path("M-150 -6H-46L-26 26L-52 10H-150ZM150 -6H46L22 34L54 10H150Z", "#8b6a52") : box(-150, -6, 300, 16, "#8b6a52", 0)) + [-1, 1].map((d) => box(d * 92 - 9, -66, 18, 122, "#6a4a38", 0) + line(`M${d * 92} -62Q${d * 40} ${down ? 40 : -4} ${d * (down ? 34 : 0)} ${down ? 30 : -10}M${d * 92} -62Q${d * 130} -10 ${d * 150} -8`, 4)).join("") + path("M-210 56Q-170 44 -130 56T-50 56T30 56T110 56T210 56V110H-210Z", "#4d8fb0", 2.6);
P.boat = () => path("M-96 4H96C84 40 60 48 0 48C-60 48 -84 40 -96 4Z", GOLD) + path("M-96 4H96L92 16H-92Z", RED) + path("M-210 46Q-170 34 -130 46T-50 46T30 46T110 46T210 46V90H-210Z", "#4d8fb0", 2.6);
P.bed = () => line("M-90 -30V48M90 0V48", 9, BROWN) + path("M-86 14H88V34H-86Z", WHITE) + path("M-30 0C10 -14 60 -10 88 4V26H-30Z", BLUE) + path("M-82 14C-84 -6 -44 -8 -40 10Z", "#fff3d2");
P.fire = () => path("M-44 50C-74 8 -40 -8 -36 -44C-14 -28 -12 -12 -6 -2C0 -36 26 -44 28 -78C56 -44 70 12 44 50Z", "#f0641f") + path("M-22 50C-34 20 -10 14 -4 -10C14 8 34 20 22 50Z", GOLD);
P.straws = () => times(5, (i) => box(-44 + i * 20, i === 3 ? -16 : -46, 9, i === 3 ? 56 : 86, "#f3d08a", 2, 2.6)) + path("M-56 24C-40 8 40 8 58 22C64 50 40 60 0 60C-40 60 -62 50 -56 24Z", "#c98254");
P.bars = () => times(7, (i) => box(-150 + i * 47, -110, 9, 230, "#4d5877", 0, 2.6)) + box(-170, -60, 340, 9, "#4d5877", 0, 2.6);
P.jumper = ({ shut } = {}) => path("M-26 -44L-78 6L-58 26L-38 6V52H38V6L58 26L78 6L26 -44Z", RED) + (shut ? path("M-26 -44Q0 -52 26 -44Q0 -38 -26 -44Z", "#8e1822") : path("M-22 -44Q0 -20 22 -44Q0 -34 -22 -44Z", CLOTH)) + times(5, (i) => path(`M${-34 + i * 15} 6l7 -10l7 10l-7 10Z`, GOLD, 2)) + line("M-38 40H38", 4, GOLD);
P.chair = () => path("M-26 -58H22V6H-26Z", "#a65f35") + path("M-14 -46H10V-8H-14Z", GOLD, 2.6) + path("M-34 6H30L22 20H-42Z", "#8a4b2a") + line("M-38 20V56M20 20V56M-22 20V44M28 10V46", 6, BROWN);
/** A dial for how dark it may get. The needle is turned from the page. */
P.dial = ({ level = 1 } = {}) => { const arc = (a, b, c) => { const p = (d, r) => `${(Math.cos(Math.PI * (1 - d)) * r).toFixed(1)} ${(-Math.sin(Math.PI * d) * r).toFixed(1)}`; return path(`M${p(a, 140)}A140 140 0 0 1 ${p(b, 140)}L${p(b, 86)}A86 86 0 0 0 ${p(a, 86)}Z`, c, 5); };
  return arc(0, 1 / 3, GOLD) + arc(1 / 3, 2 / 3, RED) + arc(2 / 3, 1, "#2b1a33") + at(-96, -58, .5, -30, P.samosa({})) + at(0, -114, .36, 0, P.mail({})) + at(97, -52, .36, 24, P.grave({ t: "" })); };

// ---------- places ----------
const PLACES = {
  room: (c = "#f7c6a0", f = "#a9482e") => `<rect width="360" height="220" fill="${c}"/><rect width="360" height="220" fill="url(#buti)"/>${box(-4, 166, 368, 60, f, 0)}${times(12, (i) => path(`M${i * 32 - 6} 176l8 -6l8 6l-8 6Z`, GOLD, 0))}`,
  street: (c = SKY, f = "#e3b173") => `<rect width="360" height="220" fill="${c}"/>${circ(300, 44, 22, "#fff0b8", 0)}<g opacity=".55">${times(6, (i) => path(`M${i * 64 - 14} 170V${100 - (i * 29) % 50}q28 -30 56 0V170Z`, i % 2 ? "#c98f8f" : "#b98fb0", 0))}</g>${box(-4, 166, 368, 60, f, 0)}${line("M0 176H360", 2, "rgba(36,19,15,.35)")}`,
  night: (c = "#20295c", f = "#141a3f") => `<rect width="360" height="220" fill="${c}"/>${times(18, (i) => circ((i * 67) % 360, (i * 41) % 130 + 8, 1.6 + (i % 3) * .7, "#ffe9b0", 0))}${circ(304, 42, 20, "#ffe9b0", 0)}${circ(296, 38, 17, c, 0)}${box(-4, 166, 368, 60, f, 0)}`,
  office: (c = "#a9cdbf", f = "#5c7c86") => `<rect width="360" height="220" fill="${c}"/><rect width="360" height="220" fill="url(#lines)"/>${times(2, (i) => box(26 + i * 238, 24, 70, 62, "#dff0ee", 2) + line(`M${61 + i * 238} 24v62M${26 + i * 238} 55h70`))}${box(-4, 166, 368, 60, f, 0)}`,
};
/** One painted picture: a place, then things as [name, x, y, size, turn, options]. */
function picture([place, ...things], label = "") {
  const [name, ...tint] = place.split(" ");
  return `<svg viewBox="0 0 360 220" role="img" aria-label="${label}" preserveAspectRatio="xMidYMid slice">${PLACES[name](...tint)}${things.map(([n, x, y, s = 1, r = 0, o]) => at(x, y, s, r, P[n](o))).join("")}</svg>`;
}

// ---------- the snake ----------
/** A painted snake along a list of points, head first. seen: how much of it is out, from the tail. bulge: where the swallowed one is, 0 head to 1 tail. */
function snake(points, { w = 26, body = LEAF, spots = GOLD, seen = 1, bulge = -1, open = 0, crown = 0, from = 0, to = 1, head = 1 } = {}) {
  const N = points.length - 1, a = Math.round(N * Math.max(from, 1 - seen)), b = Math.round(N * to), L = [], R = [], mid = [];
  if (b - a < 2) return "";
  for (let i = a; i <= b; i++) {
    const p = points[Math.max(0, i - 1)], q = points[Math.min(N, i + 1)], dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1, u = i / N;
    let k = w / 2 * Math.min(1, .72 + u * 3) * Math.min(1, (1 - u) * 4.5 + .06);
    if (bulge >= 0) k += w * .55 * Math.exp(-((u - bulge) ** 2) / .0011);
    const [x, y] = points[i], nx = -dy / d, ny = dx / d;
    L.push([x + nx * k, y + ny * k]); R.push([x - nx * k, y - ny * k]); mid.push([x, y, nx, ny, k, dx / d, dy / d, i]);
  }
  const P2 = (l) => l.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L"), z = Math.max(3, w * .11);
  let s = `<path d="M${P2(L)}L${P2(R.reverse())}Z" fill="${body}" stroke="${INK}" stroke-width="${z}" stroke-linejoin="round"/>`;
  s += `<path d="M${mid.map(([x, y, nx, ny, k]) => `${(x - nx * k * .55).toFixed(1)} ${(y - ny * k * .55).toFixed(1)}`).join("L")}" fill="none" stroke="rgba(36,19,15,.22)" stroke-width="${w * .28}" stroke-linecap="round"/>`;
  const gap = Math.max(2, Math.round(w * 1.05 / (Math.hypot(points[1][0] - points[0][0], points[1][1] - points[0][1]) || 1)));
  for (const [x, y, nx, ny, k, tx, ty, i] of mid) if (i % gap === 0 && i > gap * .8 && k > w * .2) {
    const m = k * .62, n = w * .34;
    s += `<path d="M${x + nx * m} ${y + ny * m}L${x + tx * n} ${y + ty * n}L${x - nx * m} ${y - ny * m}L${x - tx * n} ${y - ty * n}Z" fill="${spots}" stroke="${INK}" stroke-width="${z * .6}" stroke-linejoin="round"/><circle cx="${x}" cy="${y}" r="${w * .09}" fill="${RED}"/>`;
  }
  if (head) {
    const [x, y, , , , tx, ty] = mid[0], r = Math.atan2(-ty, -tx) * 180 / Math.PI + 90, k = w / 26, j = open * 15;
    s += `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})">${line(`M0 -30q-2 -10 0 -16l-7 -9M0 -46l7 -9`, 3, RED)}${open ? path(`M-15 -2C-22 -16 -20 -30 -8 ${-34 - j}H8C20 -30 22 -16 15 -2Z`, "#7c1d22") + path(`M-9 ${-33 - j}l3 12l4 -11ZM9 ${-33 - j}l-3 12l-4 -11Z`, WHITE, 1.5) : ""}${path(open ? "M-19 14C-30 0 -28 -16 -17 -20Q0 -12 17 -20C28 -16 30 0 19 14Q0 22 -19 14Z" : "M-17 14C-28 0 -24 -20 -10 -30C-4 -34 4 -34 10 -30C24 -20 28 0 17 14Q0 22 -17 14Z", body)}${[-1, 1].map((d) => circ(d * 14, -6, 7.5, "#ffe45c", 2.4) + oval(d * 14, -6, 2, 5.5, INK, 0)).join("")}${path("M0 -10l6 9l-6 9l-6 -9Z", spots, 1.8)}${crown ? path("M-15 12L-18 34L-8 24L0 38L8 24L18 34L15 12Q0 18 -15 12Z", GOLD, 2.4) + circ(0, 18, 3, RED, 1.4) : ""}</g>`;
  }
  return s;
}
/** A winding line from one point to another. */
function winding([x0, y0], [x1, y1], { waves = 2, size = 46, n = 90, flip = 1 } = {}) {
  const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1;
  return Array.from({ length: n + 1 }, (_, i) => { const u = i / n, o = Math.sin(u * Math.PI * waves) * size * flip * Math.sin(Math.PI * Math.min(1, u * 1.15 + .04)) ** .35; return [x0 + dx * u - dy / d * o, y0 + dy * u + dx / d * o]; });
}
/** A smooth line through a few points. */
function through(pts, per = 16) {
  const out = [], g = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < per; j++) { const t = j / per, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; out.push([0, 1].map((k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3))); }
  return [...out, pts.at(-1)];
}

// ---------- who you are on the board ----------
/** The player's piece, standing at 0,0. A person grows old; other lives are stranger. */
function piece(kind, age = 1, mood = "smile") {
  const shadow = oval(0, 0, 30, 8, "rgba(36,19,15,.35)", 0);
  if (kind !== "person") return shadow + at(0, { pigeon: -36, goat: -34, samosa: -30, stapler: -26, plant: -28 }[kind], { goat: .58 }[kind] || .62, 0, P[kind]({ face: 1, crown: 0 })) + (kind === "plant" ? at(0, 52, .5, 0, eyes("calm", 0, -120)) : "");
  const s = age < 13 ? .72 : age < 20 ? .88 : 1, old = age > 62, h = old ? "#e9e3d8" : "#2a1a1c", cloth = age < 13 ? "#e9573f" : age < 40 ? GOLD : age < 62 ? "#5c8fbf" : "#c57bb0";
  return shadow + at(0, 0, s, 0, line("M-9 -4V-22M9 -4V-22", 7) + path("M-22 -18C-24 -50 -14 -58 0 -58C14 -58 24 -50 22 -18Z", cloth) + line("M0 -56V-34", 3, RED) + line(old ? "M20 -42L32 -26M34 -34V2" : "M20 -44L30 -30", 5) + line("M-20 -44L-30 -30", 5) + circ(0, -78, 25, "#c98254") + path(old ? "M-26 -80C-30 -94 -22 -100 -18 -96C-16 -88 -20 -84 -22 -76ZM26 -80C30 -94 22 -100 18 -96C16 -88 20 -84 22 -76Z" : "M-26 -78C-32 -112 32 -112 26 -78C18 -92 -6 -88 -14 -94C-18 -88 -22 -86 -26 -78Z", h) + (mood === "shock" ? circ(-9, -78, 6, WHITE, 2) + circ(9, -78, 6, WHITE, 2) + circ(-9, -78, 2, INK, 0) + circ(9, -78, 2, INK, 0) + oval(0, -64, 4, 5, "#7c1d22", 2) : circ(-9, -78, 3, INK, 0) + circ(9, -78, 3, INK, 0) + line("M-7 -68q7 6 14 0", 2.6)));
}
