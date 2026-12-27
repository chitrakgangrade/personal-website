// The top of the Blog page: the clock in Amsterdam and the line about what I am probably doing. The same board as the front page (src/hours/hours.html).
// Needs content.js (daysLate), moments.js (the lines) and board.js (the dots) to be loaded first.
{
  const $ = (id) => document.getElementById(id), calm = matchMedia("(prefers-reduced-motion: reduce)"), n = daysLate();
  const amsterdam = (o) => new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Amsterdam", ...o }).format(new Date());
  // The wall clock in Amsterdam. "?clock=2026-12-25T04:25" shows the page as it would look then; it only changes the words and the colour.
  const wallNow = () => {
    const set = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)$/.exec(new URLSearchParams(location.search).get("clock") ?? "");
    const p = set ? { y: +set[1], mo: +set[2], d: +set[3], h: +set[4] % 24, m: +set[5] % 60 } : Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Amsterdam", year: "numeric", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).map((x) => [x.type, +x.value]));
    const q = set ? p : { y: p.year, mo: p.month, d: p.day, h: p.hour % 24, m: p.minute };
    q.dow = new Date(Date.UTC(q.y, q.mo - 1, q.d)).getUTCDay(); // 0 is Sunday
    return q;
  };
  const board = BOARD.mount({ led: $("led"), dots: $("dots"), face: () => "blog", facts: () => ({ late: n }), hour: () => wallNow().h, less: () => calm.matches, tell: (t) => { $("note").textContent = t; }, time: () => `${amsterdam({ weekday: "short" }).toUpperCase()} ${amsterdam({ hour: "2-digit", minute: "2-digit" })}` });
  const now = wallNow(), lines = MOMENTS[momentOf(now)].lines;
  $("note").textContent = `Violet, like the ink of an old rubber stamp. ${momentLine(now, Math.floor(Math.random() * lines.length))} Have a look around.`;
  board.ink(); board.size(); board.clock(); setInterval(board.clock, 5000);
}
