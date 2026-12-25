// The rules, with no drawing in them. The page asks for the next event, shows it, and sends back what was chosen.
// The same seed and the same choices always give the same game. That is how two phones stay in step.
//
// Every choice has a short way and a long way.
//   Short: you move ahead now. It feeds the snake at 97, and sometimes it comes back early and bites.
//   Long: you go back now. Later somebody returns the favour with a ladder. Each long way in a row costs more, because word gets round.
// Everybody stops at 97. If as much speaks for you as against you, the snake lets you pass and you're out.
// If not, you fall 12 squares for each point against you. You have 11 rolls.
const RULES = { rolls: 11, years: 8, drop: 12, again: 3, gift: 4, bites: 6, early: .25, earlyTogether: .5, bounce: 6 };
const seeded = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const weight = (p) => p.bad - p.good;
const tail = (p) => Math.max(1, 97 - RULES.drop * Math.max(0, weight(p)));
const longCost = (card, p) => card.b.steps + RULES.again * p.row;

function* karma(cards, people, R) {
  const int = (a, b) => a + Math.floor(R() * (b - a + 1)), one = (l) => l[int(0, l.length - 1)], together = people.length > 1, used = new Set();
  const all = people.map((o, i) => ({ i, name: o.name, kind: o.kind, at: 1, left: RULES.rolls, turn: 0, age: 1, bad: 0, good: 0, row: 0, open: [], deeds: [], back: [], picks: 0, fell: 0 }));
  people.forEach((o, i) => { if (o.owed) { const c = cards.find((x) => x.id === o.owed.id); if (c) add(all[i], c, o.owed.k, 1); } });
  function add(p, card, k, old = 0) {
    const w = old ? 1 : card.w, m = { id: card.id, k, w, age: old ? 0 : p.age, old, steps: card[k].steps, due: p.turn + int(2, 4), comes: k === "b" || old || R() < (together ? RULES.earlyTogether : RULES.early) };
    p[k === "a" ? "bad" : "good"] += w; p.open.push(m); p.deeds.push(m); return m;
  }
  const deal = (p) => {
    let pool = cards.filter((c) => !used.has(c.id)); if (!pool.length) { used.clear(); pool = cards; }
    const small = pool.filter((c) => c.w === 1), card = one(p.picks++ || !small.length ? pool : small); used.add(card.id); return card;
  };
  function* turn(p) {
    yield { t: "turn", p, all };
    const a = int(1, 6), b = int(1, 6), from = p.at; p.left--; p.turn++; p.age = 1 + p.turn * RULES.years; p.at = Math.min(97, from + a + b);
    yield { t: "roll", p, all, a, b, from, to: p.at };
    if (p.at === 97) {
      const n = weight(p), f = p.deeds.filter((m) => m.k === "b"), g = p.deeds.filter((m) => m.k === "a" && !m.paid), to = n <= 0 ? 100 : tail(p);
      yield { t: "hearing", p, all, n, pro: f, con: g, to }; p.at = to;
      if (n <= 0) return true;
      p.fell = { n, con: g, to }; p.bad = p.good = p.row = 0; p.open = []; p.deeds = []; return false;
    }
    const m = p.open.find((x) => x.comes && x.due <= p.turn);
    if (m) {
      p.open.splice(p.open.indexOf(m), 1); p.back.push(m); m.paid = 1;
      if (m.k === "b") { const f0 = p.at, to = Math.min(96, f0 + m.steps + RULES.gift); yield { t: "ladder", p, all, m, from: f0, to }; p.at = to; return false; }
      const steps = m.steps + RULES.bites, others = together ? all.filter((q) => q !== p && q.left + q.turn && q.at > 1) : [];
      const pick = yield { t: "snake", p, all, m, steps, others }, blamed = others.find((q) => q.i === pick), sticks = blamed && weight(blamed) >= weight(p), who = sticks ? blamed : p;
      p.bad -= m.w; const f0 = who.at, to = Math.max(1, f0 - steps - (blamed && !sticks ? RULES.bounce : 0));
      yield { t: "fall", p, all, who, blamed, sticks, from: f0, to }; who.at = to; return false;
    }
    const card = deal(p), cost = longCost(card, p), k = (yield { t: "choice", p, all, card, cost }) === "a" ? "a" : "b", f0 = p.at, before = weight(p);
    p.row = k === "b" ? p.row + 1 : 0; const to = k === "a" ? Math.min(96, f0 + card.a.steps) : Math.max(1, f0 - cost); add(p, card, k);
    yield { t: "chosen", p, all, card, k, from: f0, to, before }; p.at = to; return false;
  }
  for (let i = together ? int(0, all.length - 1) : 0; all.some((p) => p.left); i = (i + 1) % all.length) if (all[i].left && (yield* turn(all[i]))) return yield { t: "end", winner: all[i], all };
  return yield { t: "end", winner: null, all };
}
