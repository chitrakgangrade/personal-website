// The rules, with no drawing in them. The page asks for the next event, shows it, and sends back what was chosen.
// The same seed and the same choices always give the same game. That is how two phones stay in step, and how everybody gets the same daily life.
//
// Most choices have a short way and a long way.
//   Short: you move ahead now. It feeds the snake at 97, and sometimes it comes back early and bites.
//   Long: you go back now. Later somebody returns the favour with a ladder. Each long way in a row costs more, because word gets round.
// Some choices are two bad ones: both move you ahead and both feed the snake, but not equally.
// How bad (or good) something is runs from 1, petty, to 5, monstrous. The worse it is, the further it takes you, and the more it weighs.
// Everybody stops at 97. If as much speaks for you as against you, the snake lets you pass and you're out.
// If not, you fall 8 squares for each point against you. You have 11 rolls.
const RULES = { rolls: 11, years: 8, drop: 8, again: 3, gift: 5, bites: 6, early: .25, earlyTogether: .5, bounce: 6 };
const seeded = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const weight = (p) => p.bad - p.good;
const tail = (p) => Math.max(1, 97 - RULES.drop * Math.max(0, weight(p)));
/** What the last few good deeds in a row add to the next one. It adds up faster in the darker decks. */
const extra = (p) => p.row * (RULES.again + (p.level > 1 ? p.level : 0));
const isBad = (card, k) => k === "a" || !!card.b.bad;
const heft = (card, k) => card[k].w ?? card.w;
const longCost = (card, p) => card.b.bad ? card.b.steps : card.b.steps + extra(p);
/** How dark a dilemma may be at this age. It starts small, whatever you asked for, and grows up with you. */
const darkness = (level, age) => age < 17 ? Math.min(level, 1) : age < 33 ? Math.min(level, 2) : level;

/** level: 1 to 3, how dark it may get. seen: dilemmas played before, which are kept for last. */
function* karma(cards, people, R, { level = 1, seen = [] } = {}) {
  const own = () => seeded(Math.floor(R() * 2 ** 31)), die = own(), deck = own(), fate = own(), int = (r, a, b) => a + Math.floor(r() * (b - a + 1)), together = people.length > 1, used = new Set(), before = new Map(seen.map((id, i) => [id, i + 1]));
  const all = people.map((o, i) => ({ i, name: o.name, kind: o.kind, level, at: 1, left: RULES.rolls, turn: 0, age: 1, bad: 0, good: 0, row: 0, open: [], deeds: [], back: [], picks: 0, fell: 0 }));
  people.forEach((o, i) => { if (o.owed) { const c = cards.find((x) => x.id === o.owed.id); if (c) add(all[i], c, o.owed.k, 1); } });
  function add(p, card, k, old = 0) {
    const bad = isBad(card, k), w = old ? 1 : heft(card, k), due = int(fate, 2, 4), luck = fate();
    const m = { id: card.id, k, w, bad, age: old ? 0 : p.age, old, steps: card[k].steps, due: p.turn + due, comes: !bad || !!old || luck < (together ? RULES.earlyTogether : RULES.early) };
    p[bad ? "bad" : "good"] += w; p.open.push(m); p.deeds.push(m); return m;
  }
  const secret = (p) => p.deeds.filter((m) => m.bad && !m.paid && !m.old && !cards.find((c) => c.id === m.id).needs).at(-1);
  const deal = (p) => {
    if (used.size >= cards.length - 2) used.clear();
    const want = darkness(level, p.age), free = cards.filter((c) => !used.has(c.id) && c.lvl <= level && (!c.needs || secret(p))), fits = (c) => p.age >= c.age[0] && p.age <= c.age[1];
    const near = [(c) => c.lvl === want && fits(c), (c) => c.lvl === want && p.age >= c.age[0], (c) => c.lvl <= want && fits(c), (c) => c.lvl <= want, () => true];
    // Among those that suit your age, take the ones you've never had. If you've had them all, take the oldest ones.
    let pool = near.map((f) => free.filter(f)).find((l) => l.some((c) => !before.has(c.id))) ?? near.map((f) => free.filter(f)).find((l) => l.length) ?? cards;
    const fresh = pool.filter((c) => !before.has(c.id)); pool = fresh.length ? fresh : [...pool].sort((a, b) => before.get(a.id) - before.get(b.id)).slice(0, Math.max(2, Math.ceil(pool.length / 2)));
    const card = pool[int(deck, 0, pool.length - 1)]; p.picks++; used.add(card.id); return card;
  };
  function* turn(p) {
    yield { t: "turn", p, all };
    const a = int(die, 1, 6), b = int(die, 1, 6), from = p.at; p.left--; p.turn++; p.age = 1 + p.turn * RULES.years; p.at = Math.min(97, from + a + b);
    yield { t: "roll", p, all, a, b, from, to: p.at };
    if (p.at === 97) {
      const n = weight(p), pro = p.deeds.filter((m) => !m.bad), con = p.deeds.filter((m) => m.bad && !m.paid), to = n <= 0 ? 100 : tail(p);
      yield { t: "hearing", p, all, n, pro, con, to }; p.at = to;
      if (n <= 0) return true;
      p.fell = { n, con, to }; p.bad = p.good = p.row = 0; p.open = []; p.deeds = []; return false;
    }
    const m = p.open.find((x) => x.comes && x.due <= p.turn);
    if (m) {
      p.open.splice(p.open.indexOf(m), 1); p.back.push(m); m.paid = 1;
      if (!m.bad) { const f0 = p.at, to = Math.min(96, f0 + m.steps + RULES.gift); yield { t: "ladder", p, all, m, from: f0, to }; p.at = to; return false; }
      const steps = m.steps + RULES.bites, others = together ? all.filter((q) => q !== p && q.at > 1) : [];
      const pick = yield { t: "snake", p, all, m, steps, others }, blamed = others.find((q) => q.i === pick), sticks = blamed && weight(blamed) >= weight(p), who = sticks ? blamed : p;
      p.bad -= m.w; const f0 = who.at, to = Math.max(1, f0 - steps - (blamed && !sticks ? RULES.bounce : 0));
      yield { t: "fall", p, all, who, blamed, sticks, from: f0, to }; who.at = to; return false;
    }
    const about = secret(p), card = deal(p), cost = longCost(card, p), k = (yield { t: "choice", p, all, card, cost, about: card.needs ? about : null }) === "a" ? "a" : "b", bad = isBad(card, k), f0 = p.at;
    p.row = bad ? 0 : p.row + 1; const to = bad ? Math.min(96, f0 + card[k].steps) : Math.max(1, f0 - cost); add(p, card, k);
    yield { t: "chosen", p, all, card, k, bad, from: f0, to }; p.at = to; return false;
  }
  for (let i = together ? int(fate, 0, all.length - 1) : 0; all.some((p) => p.left); i = (i + 1) % all.length) if (all[i].left && (yield* turn(all[i]))) return yield { t: "end", winner: all[i], all };
  return yield { t: "end", winner: null, all };
}
