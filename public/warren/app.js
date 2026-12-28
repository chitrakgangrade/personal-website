import { PRICES, RECORD_CLOSE } from './prices.js';

const SPOTIFY = { name: 'Spotify Q3 results, 22 Oct', url: 'https://www.sec.gov/Archives/edgar/data/0001639920/000114036126040435/ef20084028_ex99-1.htm' };
const GOLDMAN = { name: 'Gustav Söderström, co-CEO, Goldman Sachs conference, 9 Sep', url: 'https://stockanalysis.com/stocks/spot/transcripts/743964-goldman-sachs-communacopia-technology-conference-2026/' };
const ALPHABET = { name: 'Alphabet Q3 earnings call, 28 Oct', url: 'https://stockanalysis.com/stocks/googl/transcripts/712854-q3-2026/' };

export const BELIEFS = [
  {
    text: 'People will keep paying more for it',
    yes: [
      { lead: '+9.3%', body: 'Average revenue per Premium subscriber rose to €4.95 a month. Without currency effects it rose 7.5%.', source: SPOTIFY },
      { quote: 'We are more expensive than our competitors in all markets, and we still do not see the churn.', source: GOLDMAN },
    ],
    no: [{ lead: '9% vs 11%', body: 'Paying subscribers grew more slowly than total users.', source: SPOTIFY }],
  },
  {
    text: 'Profit will grow as it gets bigger',
    yes: [
      { lead: '33.0%', body: 'Gross margin, up from 31.6% a year earlier and a record for a third quarter.', source: SPOTIFY },
      { lead: '€820m', body: 'Operating income Spotify expects next quarter, up from €672m this quarter.', source: SPOTIFY },
    ],
    no: [{ lead: '15% vs 16%', body: 'Operating income grew slightly more slowly than revenue over the past year.', source: SPOTIFY }],
  },
  {
    text: 'YouTube won’t catch up',
    yes: [{ lead: '306m', body: 'Premium subscribers, 6 million more than last quarter and 1 million more than Spotify forecast.', source: SPOTIFY }],
    no: [
      { lead: '150m+', body: 'YouTube Music and Premium subscribers, including free trials.', source: ALPHABET },
      { quote: 'Subscriptions continue to grow faster than ads, led by YouTube Music Premium.', source: { ...ALPHABET, name: 'Philipp Schindler, Alphabet earnings call, 28 Oct' } },
    ],
  },
];

const NEWSROOM = { name: 'Spotify newsroom', url: 'https://newsroom.spotify.com/2026-04-28/spotify-q1-2026-earnings/' };
export const MOMENTS = [
  { date: '2026-02-10', change: 14.7, title: 'Spotify rose 14.7% today', body: 'It reported record user growth for the end of 2025.', window: 'Your window opens on Thursday.', source: { name: 'Forbes', url: 'https://www.forbes.com/sites/tylerroush/2026/02/10/spotify-rallies-19-pacing-best-day-ever-after-record-user-growth/' } },
  { date: '2026-04-28', change: -12.4, title: 'Spotify fell 12.4% today', body: 'Results were solid, but it expects operating income to drop from €715m to €630m next quarter.', window: 'Your window opens on Thursday.', source: NEWSROOM },
  { date: '2026-05-21', change: 13.1, title: 'Spotify rose 13.1% today', body: 'It set out its long-term growth targets at its investor day.', window: 'Your window is open.', source: { name: 'MarketBeat', url: 'https://www.marketbeat.com/articles/spotifys-north-star-outlook-was-music-to-investors-ears/' } },
  { date: '2026-09-09', title: 'Your co-CEO spoke at Goldman Sachs', body: '“We are more expensive than our competitors in all markets, and we still do not see the churn.”', source: { ...GOLDMAN, name: 'Transcript' } },
  { date: '2026-10-22', change: 11.1, title: 'Spotify rose 11.1% today', body: 'It added 6 million paying subscribers and expects a stronger fourth quarter.', window: 'Your window opens on Monday.', source: { ...SPOTIFY, name: 'Q3 results' } },
  { date: '2026-10-28', title: 'A rival just reported', body: 'YouTube passed 150 million Music and Premium subscribers, including trials. Spotify has 306 million.', source: { ...ALPHABET, name: 'Alphabet call' } },
  { date: '2026-12-08', title: 'Highest close in over a year', body: 'Spotify closed at $646.42. That is still 17% below its record of $775.90, set in June 2025.', window: 'Your window closes in 10 days.' },
];

// Example replies. Each one shows the note Warren would keep and what it changes.
const ALPHABET_CALL = { ...ALPHABET, name: 'Alphabet call, 28 Oct' };
export const TALK = [
  { say: 'YouTube is the one rival that worries me. Should it?', reply: 'It’s a real rival. YouTube has passed 150 million Music and Premium subscribers, including trials. Spotify has 306 million and added 6 million last quarter. Because YouTube’s figure includes trials, the two don’t compare exactly.', source: ALPHABET_CALL, note: { kind: 'Worry', text: 'YouTube is the one rival that worries you', so: 'You’ll hear the day Alphabet reports, and how Spotify compares.' } },
  { say: 'Tell me the same day if it moves more than 10%.', reply: 'I will, along with the likely reason. In the past year you’d have heard from me on 10 February, 28 April, 21 May and 22 October.', note: { kind: 'Wants to know', text: 'Price moves of more than 10%', so: 'You’ll get the move and the likely reason that day.' } },
  { say: 'I’d rethink if profit stopped growing. Is it?', reply: 'Not so far. Operating income was €672m last quarter, up 15% on a year ago. But revenue grew 16%, so profit grew slightly more slowly than sales. Spotify expects €820m next quarter.', source: { ...SPOTIFY, name: 'Q3 results, 22 Oct' }, note: { kind: 'Would change your mind', text: 'Profit stops growing', so: 'You’ll get this number after every set of results.' } },
];

export const tally = (beliefs) => ({
  yes: beliefs.reduce((n, b) => n + b.yes.length, 0),
  no: beliefs.reduce((n, b) => n + b.no.length, 0),
});

if (typeof document !== 'undefined') {
  const $ = (id) => document.getElementById(id);
  const dots = (b) => '<span class="dot yes"></span>'.repeat(b.yes.length) + '<span class="dot no"></span>'.repeat(b.no.length);
  const item = (e) => `<li>${e.quote ? `<blockquote>“${e.quote}”</blockquote>` : `<strong>${e.lead}</strong><p>${e.body}</p>`}<a href="${e.source.url}" target="_blank" rel="noopener">${e.source.name}</a></li>`;

  $('beliefs').innerHTML = BELIEFS.map((b, i) => `<button type="button" data-i="${i}"><span>${b.text}</span><span class="dots" aria-hidden="true">${dots(b)}</span><span class="sr">${b.yes.length} for, ${b.no.length} against</span></button>`).join('');
  const show = (i) => {
    document.querySelectorAll('#beliefs button').forEach((el, n) => el.setAttribute('aria-pressed', n === i));
    const b = BELIEFS[i];
    $('evidence').innerHTML = `<div><h3><span class="dot yes"></span>Backs it up</h3><ul>${b.yes.map(item).join('')}</ul></div><div><h3><span class="dot no"></span>Goes against it</h3><ul>${b.no.map(item).join('')}</ul></div>`;
  };
  $('beliefs').addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (button) show(Number(button.dataset.i));
  });
  show(0);
  const t = tally(BELIEFS);
  $('tally').textContent = `This quarter, ${t.yes} things back up your reasons and ${t.no} go against them.`;

  // Chart and phone: one selected message drives both.
  const day = (iso, opts) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...opts }).format(new Date(iso));
  const at = MOMENTS.map((m) => PRICES.findIndex((p) => p[0] === m.date));
  const path = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
  const scale = (rows, W, H, pad, lo = Math.min(...rows.map((r) => r[1])), hi = Math.max(...rows.map((r) => r[1]))) =>
    (r, i) => [pad.l + (i / (rows.length - 1)) * (W - pad.l - pad.r), pad.t + (1 - (r[1] - lo) / (hi - lo)) * (H - pad.t - pad.b)];
  const chart = $('chart');
  let now = MOMENTS.length - 1;
  let points = [];

  const drawChart = () => {
    const W = chart.clientWidth, H = chart.clientHeight, pad = { l: 12, r: 16, t: 64, b: 32 };
    if (!W) return;
    points = PRICES.map(scale(PRICES, W, H, pad, 380, 680));
    const line = path(points), [x, y] = points[at[now]], m = MOMENTS[now];
    const months = PRICES.map((p, i) => [p[0], i]).filter(([d], i) => i && d.slice(0, 7) !== PRICES[i - 1][0].slice(0, 7)).filter((_, i) => i % (W < 520 ? 3 : 2) === 0);
    const tx = Math.max(44, Math.min(W - 44, x));
    chart.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="Spotify share price from $${PRICES[0][1]} in December 2025 to $${PRICES.at(-1)[1]} in December 2026">
      <defs><linearGradient id="fill" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".28"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
      <path d="${line}L${points.at(-1)[0]} ${H - pad.b}L${points[0][0]} ${H - pad.b}Z" fill="url(#fill)"/>
      <path d="${line}" class="price"/><line x1="${x}" x2="${x}" y1="44" y2="${y}" class="drop"/>
      ${months.map(([d, i]) => `<text x="${points[i][0]}" y="${H - 8}" text-anchor="middle">${day(d, { month: 'short' })}</text>`).join('')}
      ${at.map((i, n) => `<circle cx="${points[i][0]}" cy="${points[i][1]}" r="${n === now ? 10 : 6}" class="${n === now ? 'on' : ''}"/>`).join('')}
      <rect x="${tx - 44}" y="12" width="88" height="32" rx="16" class="pill"/><text x="${tx}" y="34" text-anchor="middle" class="tag">${m.change ? `${m.change > 0 ? '+' : '−'}${Math.abs(m.change)}%` : `$${Math.round(PRICES[at[now]][1])}`}</text></svg>`;
  };
  const select = (n) => {
    now = Math.max(0, Math.min(MOMENTS.length - 1, n));
    $('thread').innerHTML = MOMENTS.slice(0, now + 1).map((m, i) => `<div class="bubble${i === now ? ' new' : ''}"><time datetime="${m.date}">${day(m.date, { day: 'numeric', month: 'long' })}</time><h3>${m.title}</h3><p>${m.body}</p>${m.window ? `<p class="win">${m.window}</p>` : ''}${m.source ? `<a href="${m.source.url}" target="_blank" rel="noopener">${m.source.name}</a>` : ''}</div>`).join('');
    $('thread').scrollTop = $('thread').scrollHeight;
    $('where').textContent = `Message ${now + 1} of ${MOMENTS.length}`;
    $('prev').disabled = now === 0;
    $('next').disabled = now === MOMENTS.length - 1;
    drawChart();
  };
  // Plays through the year once, and stops as soon as someone takes over.
  let timer;
  const pick = (n) => { clearInterval(timer); select(n); };
  $('prev').addEventListener('click', () => pick(now - 1));
  $('next').addEventListener('click', () => pick(now + 1));
  $('thread').addEventListener('pointerdown', () => clearInterval(timer));
  chart.addEventListener('click', (e) => {
    const x = e.clientX - chart.getBoundingClientRect().left;
    const gaps = at.map((i) => Math.abs(points[i][0] - x));
    pick(gaps.indexOf(Math.min(...gaps)));
  });
  select(now);
  const sizes = new ResizeObserver(drawChart);
  sizes.observe(chart);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    select(0);
    timer = setInterval(() => { select(now + 1); if (now === MOMENTS.length - 1) clearInterval(timer); }, 2600);
  }

  // Example chat. Notes appear as you reply, and can be deleted.
  const notes = [{ kind: 'Reason', text: 'People will keep paying more for it', so: 'You’ll hear about price rises and people leaving.' }];
  const drawNotes = (fresh) => {
    $('notes').innerHTML = notes.map((n, i) => `<li${n === fresh ? ' class="new"' : ''}><span class="kind">${n.kind}</span><b>${n.text}</b><p>${n.so}</p><button type="button" data-i="${i}" aria-label="Delete note: ${n.text}">Delete</button></li>`).join('') || '<li><p>Nothing yet. Tell Warren why you hold the stock and your updates will match it.</p></li>';
  };
  const asked = new Set();
  const ask = (i) => {
    const t = TALK[i];
    asked.add(i);
    $('lines').insertAdjacentHTML('beforeend', `<p class="mine">${t.say}</p><div class="bubble new"><p>${t.reply}</p>${t.source ? `<a href="${t.source.url}" target="_blank" rel="noopener">${t.source.name}</a>` : ''}</div>`);
    $('lines').scrollTop = $('lines').scrollHeight;
    $('asks').innerHTML = TALK.map((x, n) => (asked.has(n) ? '' : `<button type="button" data-i="${n}">${x.say}</button>`)).join('');
    $('asks').hidden = asked.size === TALK.length;
    notes.push(t.note);
    drawNotes(t.note);
  };
  $('asks').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    ask(Number(b.dataset.i));
    ($('asks').querySelector('button') ?? $('lines')).focus({ preventScroll: true });
  });
  $('notes').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    notes.splice(Number(b.dataset.i), 1);
    drawNotes();
    ($('notes').querySelector('button') ?? $('lines')).focus({ preventScroll: true });
  });
  ask(0);

  // Small pictures, drawn from the same real numbers.
  const art = (id, inner) => { $(id).innerHTML = `<svg viewBox="0 0 320 180" aria-hidden="true">${inner}</svg>`; };
  const box = { l: 24, r: 24, t: 32, b: 28 };
  const oct = PRICES.filter(([d]) => d >= '2026-10-08' && d <= '2026-11-04');
  const op = oct.map(scale(oct, 320, 180, box)), oi = oct.findIndex(([d]) => d === '2026-10-22');
  art('art-move', `<path class="l" d="${path(op)}"/><path class="l hot" d="${path(op.slice(oi - 1, oi + 1))}"/><circle class="b" cx="${op[oi][0]}" cy="${op[oi][1]}" r="7"/><text x="${op[oi][0] - 18}" y="${op[oi][1] + 4}" text-anchor="end" class="n">+11.1%</text>`);
  const yp = PRICES.map(scale(PRICES, 320, 180, { l: 24, r: 24, t: 40, b: 20 }, 400, RECORD_CLOSE));
  art('art-high', `<line class="dash" x1="24" x2="296" y1="40" y2="40"/><text x="24" y="28">All-time record $775.90</text><path class="l" d="${path(yp)}"/><circle class="b" cx="${yp.at(-1)[0]}" cy="${yp.at(-1)[1]}" r="7"/>`);
  art('art-results', [['Q3', 672, 'b'], ['Q4 forecast', 820, 'o']].map(([n, v, c], i) => { const h = v / 8, x = 72 + i * 100; return `<rect class="${c}" x="${x}" y="${148 - h}" width="76" height="${h}" rx="6"/><text x="${x + 38}" y="${138 - h}" text-anchor="middle" class="n">€${v}m</text><text x="${x + 38}" y="168" text-anchor="middle">${n}</text>`; }).join(''));
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  art('art-ceo', Array.from({ length: 34 }, (_, i) => { const h = 12 + rand() * 84 * Math.sin(((i + 2) / 37) * Math.PI); return `<rect class="${i < 13 ? 'b' : 'g'}" x="${24 + i * 8}" y="${90 - h / 2}" width="4" height="${h}" rx="2"/>`; }).join(''));
  const r = 62, r2 = r * Math.sqrt(150 / 306);
  art('art-rival', `<circle class="b" cx="104" cy="90" r="${r}"/><circle class="o" cx="${104 + r + 20 + r2}" cy="${90 + r - r2}" r="${r2}"/><text x="104" y="88" text-anchor="middle" class="n w">306m</text><text x="104" y="108" text-anchor="middle" class="w">Spotify</text><text x="${124 + r + r2}" y="${88 + r - r2}" text-anchor="middle" class="n">150m+</text><text x="${124 + r + r2}" y="${108 + r - r2}" text-anchor="middle">YouTube</text>`);
  art('art-window', Array.from({ length: 31 }, (_, i) => { const c = i + 1, x = 34 + (c % 7) * 38, y = 18 + Math.floor(c / 7) * 30; const d = i + 1; return `<rect class="${d === 18 ? 'b' : d >= 9 && d < 18 ? 't' : 'none'}" x="${x}" y="${y}" width="26" height="26" rx="6"/><text x="${x + 13}" y="${y + 18}" text-anchor="middle" class="${d === 18 ? 'w' : d > 18 ? 'dim' : ''}">${d}</text>`; }).join(''));

  const week = PRICES.filter(([d]) => d >= '2026-11-27' && d <= '2026-12-04');
  const wp = week.map(scale(week, 480, 120, { l: 8, r: 8, t: 16, b: 12 }));
  $('week').innerHTML = `<svg viewBox="0 0 480 120" aria-hidden="true"><path class="l" d="${path(wp)}"/><circle class="b" cx="${wp.at(-1)[0]}" cy="${wp.at(-1)[1]}" r="6"/></svg>`;
  $('weekly').innerHTML = [['Price', `$${week.at(-1)[1].toFixed(2)}, 19% below its record`], ['Your reasons', `${t.yes} things back them up, ${t.no} go against`], ['Coming up', 'Your window closes on 18 December. Results are due around early February.']].map(([k, v]) => `<li><b>${k}</b><span>${v}</span></li>`).join('');

  $('waitlist').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.currentTarget;
    const button = f.querySelector('button');
    const data = Object.fromEntries(new FormData(f));
    data.interview = f.elements.interview.checked;
    button.disabled = true;
    $('status').textContent = 'Adding you';
    try {
      const res = await fetch('https://warren-hazel.vercel.app/api/waitlist', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      const reply = await res.json();
      if (!res.ok) throw new Error(reply.error);
      f.reset();
      $('status').textContent = 'You’re on the list. We’ll email you if a place opens up.';
    } catch (err) {
      $('status').textContent = err instanceof TypeError ? 'We couldn’t reach the server. Try again.' : err.message;
    } finally { button.disabled = false; }
  });
}
