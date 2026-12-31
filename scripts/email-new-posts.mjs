// Emails subscribers about a new blog post, through Kit. Runs after every deploy (.github/workflows/email-new-posts.yml).
// The email carries the whole post, so nobody has to click through. It reads the live RSS feed, picks a post dated FIRST_DAY or later and at most MAX_AGE_DAYS old that Kit has no email
// for yet, and schedules one email to everyone, an hour from now. In that hour Chitrak can cancel it in Kit > Broadcasts.
// Posts from before FIRST_DAY are never emailed, so switching this on didn't send the old posts to everybody.
//
//   node scripts/email-new-posts.mjs            the real thing (needs KIT_API_KEY)
//   node scripts/email-new-posts.mjs --dry      shows what it would do, without calling Kit
//   node scripts/email-new-posts.mjs --test     makes a draft in Kit, reads it back and deletes it (checks the key and settings)
//   node scripts/email-new-posts.mjs --preview  makes a draft of the newest post in Kit and leaves it there, unsent
import { pathToFileURL } from "node:url";
import { appendFileSync } from "node:fs";

export const FEED = "https://chitrakgangrade.com/rss.xml";
export const FIRST_DAY = "2026-12-28";
export const MAX_AGE_DAYS = 3;
export const DELAY_MINUTES = 60;
const API = "https://api.kit.com/v4";
// Everyone on the list: Kit sends to all subscribers when no filter is given (it refuses an "all_subscribers" filter).
// The --test run checks that Kit reads it back as all subscribers.
export const EVERYONE = undefined;

const decode = (s) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, "&").trim();
export const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// The posts in an RSS feed: title, link, description and the day it is dated.
export function readFeed(xml) {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, item]) => {
    const tag = (name) => decode(item.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`))?.[1] ?? "");
    const date = new Date(tag("pubDate"));
    return { title: tag("title"), link: tag("link"), description: tag("description"), day: Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10) };
  }).filter((p) => p.title && /^https:\/\/chitrakgangrade\.com\/blog\/[\w-]+\/$/.test(p.link) && p.day);
}

// Posts that may be emailed today: dated FIRST_DAY or later, at most MAX_AGE_DAYS old, and no Kit email mentions their link yet.
export function postsToSend(posts, broadcasts, now = new Date()) {
  const today = now.toISOString().slice(0, 10);
  const oldest = new Date(now.getTime() - MAX_AGE_DAYS * 86400000).toISOString().slice(0, 10);
  const sent = (link) => broadcasts.some((b) => `${b.description ?? ""} ${b.content ?? ""}`.includes(link));
  return posts.filter((p) => p.day >= FIRST_DAY && p.day >= oldest && p.day <= today && !sent(p.link)).sort((a, b) => b.day.localeCompare(a.day));
}

// The whole post, taken from its live page (the text inside #prose), made safe for email:
// nothing that runs or moves, every address in full, and pictures as wide as the email.
export const SITE = "https://chitrakgangrade.com";
export function postBody(pageHtml) {
  const open = pageHtml.indexOf('id="prose">');
  if (open < 0) return null;
  const from = open + 'id="prose">'.length;
  const ends = ['<section class="engage"', '<p class="soft" id="postcount"'].map((m) => pageHtml.indexOf(m, from)).filter((i) => i > 0);
  if (!ends.length) return null;
  let b = pageHtml.slice(from, Math.min(...ends)).replace(/<\/div>\s*$/, "");
  b = b.replace(/<(script|style|iframe|svg|canvas|button|form|video|audio|object|noscript)\b[\s\S]*?<\/\1>/gi, "");
  b = b.replace(/<(input|embed|link|meta)\b[^>]*>/gi, "");
  b = b.replace(/\son\w+="[^"]*"/gi, "");
  b = b.replace(/\b(src|href)="\/(?!\/)/g, `$1="${SITE}/`);
  b = b.replace(/<img\b([^>]*?)\/?>/g, (m, attrs) => `<img${attrs.replace(/\s(width|height|loading|decoding|style|srcset|sizes)="[^"]*"/g, "")} style="display:block;width:100%;max-width:600px;height:auto;border-radius:12px">`);
  b = b.replace(/\sid="[^"]*"/g, "");
  b = b.trim();
  return b.replace(/<[^>]+>/g, "").trim().length >= 200 ? b : null; // too little text means the page changed: send nothing
}

// The email itself, laid out the way the newsletters Chitrak reads do it: who it's from at the top (logo, name, date,
// read time, a link to the page), the whole post, then a footer that says why you got it and, if someone forwarded it,
// where to sign up. Kit adds the unsubscribe link and postal address under that.
// Colours are the blog's (violet face); the logo is a PNG because Gmail doesn't show SVG.
export const LOGO = `${SITE}/apple-touch-icon-v2.png`;
export const SIGNUP_URL = `${SITE}/blog/`;
const INK = "#1c0a42", SOFT = "#6b5a92", LINE = "#e4dcf7";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const niceDay = (day) => { const [y, m, d] = (day ?? "").split("-").map(Number); return y ? `${d} ${MONTHS[m - 1]} ${y}` : ""; };
export const readMinutes = (html) => Math.max(1, Math.round((html ?? "").replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length / 230));

export function emailFor(post, now = new Date()) {
  const link = esc(post.link);
  const meta = [niceDay(post.day), post.body && `${readMinutes(post.body)} min read`].filter(Boolean).join(" · ");
  const header = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 28px;border-bottom:1px solid ${LINE}"><tr>`
    + `<td width="52" style="vertical-align:middle;padding:0 0 16px"><a href="${SITE}/"><img src="${LOGO}" width="40" height="40" alt="CG" style="display:block;width:40px;height:40px;border-radius:10px;border:0"></a></td>`
    + `<td style="vertical-align:middle;padding:0 0 16px;font-size:15px;line-height:1.35"><a href="${SITE}/" style="color:${INK};font-weight:700;text-decoration:none">Chitrak Gangrade</a>`
    + (meta ? `<br><span style="color:${SOFT};font-size:13px">${esc(meta)}</span>` : "") + `</td>`
    + `<td align="right" style="vertical-align:middle;padding:0 0 16px;font-size:13px;white-space:nowrap"><a href="${link}" style="color:${SOFT}">Read on the site</a></td>`
    + `</tr></table>`;
  const footer = `<div style="margin:40px 0 0;padding:20px 0 0;border-top:1px solid ${LINE};font-size:14px;line-height:1.55;color:${SOFT}">`
    + `<p style="margin:0 0 10px">Thanks for reading. Reply to this email and it comes straight to me.</p>`
    + `<p style="margin:0 0 10px"><strong style="color:${INK}">Did someone forward this to you?</strong> <a href="${SIGNUP_URL}" style="color:${INK}">Get the next post by email</a>.</p>`
    + `<p style="margin:0">You're getting this because you signed up at <a href="${SITE}/" style="color:${SOFT}">chitrakgangrade.com</a>.</p>`
    + `</div>`;
  const content = [header, `<h1>${esc(post.title)}</h1>`, post.body, footer].filter(Boolean).join("\n");
  return {
    subject: post.title,
    preview_text: post.description,
    description: `New post: ${post.link}`,
    content,
    public: false,
    published_at: now.toISOString(),
    send_at: new Date(now.getTime() + DELAY_MINUTES * 60000).toISOString(),
  };
}

async function kit(path, { method = "GET", body } = {}) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { "X-Kit-Api-Key": process.env.KIT_API_KEY, Accept: "application/json", ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20000),
  });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
  if (!res.ok) throw new Error(`Kit said ${res.status} to ${method} ${path}: ${json?.errors?.join("; ") ?? text.slice(0, 300)}`);
  return json;
}

async function allBroadcasts() {
  const out = [];
  let after = "";
  for (let page = 0; page < 20; page++) {
    const r = await kit(`/broadcasts?per_page=1000${after ? `&after=${encodeURIComponent(after)}` : ""}`);
    out.push(...(r?.broadcasts ?? []));
    if (!r?.pagination?.has_next_page) break;
    after = r.pagination.end_cursor;
  }
  return out;
}

const log = (line) => {
  console.log(line);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${line}\n\n`);
};

async function main() {
  const dry = process.argv.includes("--dry"), test = process.argv.includes("--test"), preview = process.argv.includes("--preview");
  if (!dry && !process.env.KIT_API_KEY) throw new Error("KIT_API_KEY is not set");

  if (test) {
    const now = new Date();
    const probe = { ...emailFor({ title: "[Test] Please ignore", link: "https://chitrakgangrade.com/blog/test/", description: "A test draft. It is deleted straight away." }, now), send_at: null, description: "Test draft from email-new-posts.mjs" };
    const made = (await kit("/broadcasts", { method: "POST", body: probe })).broadcast;
    log(`Test draft made: id ${made.id}, status ${made.status}, template "${made.email_template?.name}", sends to ${JSON.stringify(made.subscriber_filter)}`);
    const everyone = JSON.stringify(made.subscriber_filter ?? []).includes("all_subscribers");
    log(everyone ? "It goes to all subscribers." : "WARNING: Kit did not read this as all subscribers.");
    await kit(`/broadcasts/${made.id}`, { method: "DELETE" });
    log(`Test draft ${made.id} deleted.${everyone ? " The key and settings work." : ""}`);
    if (!everyone) process.exit(1);
    return;
  }

  const xml = await (await fetch(`${FEED}?v=${Date.now()}`, { signal: AbortSignal.timeout(20000) })).text();
  const posts = readFeed(xml);

  if (preview) {
    // A draft of the newest post, never scheduled, for Chitrak to look at in Kit and send himself a test.
    const post = posts[0];
    post.body = postBody(await (await fetch(post.link, { signal: AbortSignal.timeout(20000) })).text());
    if (!post.body) throw new Error(`Couldn't find the text of ${post.link}`);
    const made = (await kit("/broadcasts", { method: "POST", body: { ...emailFor(post), send_at: null, subject: `[Preview] ${post.title}`, description: "Preview draft from email-new-posts.mjs. Delete when done." } })).broadcast;
    log(`Preview draft made in Kit > Broadcasts: "${made.subject}" (id ${made.id}, ${made.status}). It is never sent by itself.`);
    return;
  }
  const broadcasts = dry ? [] : await allBroadcasts();
  const due = postsToSend(posts, broadcasts);
  if (!due.length) { log(`No new post to email. ${posts.length} posts in the feed, newest dated ${posts[0]?.day ?? "never"}.`); return; }

  const post = due[0]; // one email per run; any other new post goes out on the next deploy
  const page = await fetch(`${post.link}?v=${Date.now()}`, { signal: AbortSignal.timeout(20000) });
  if (!page.ok) { log(`Not yet: ${post.link} answers ${page.status}, so it isn't live. The next deploy tries again.`); return; }
  post.body = postBody(await page.text());
  if (!post.body) throw new Error(`Couldn't find the text of ${post.link} on its page, so nothing was scheduled`);

  const email = emailFor(post);
  if (dry) { log(`Would schedule "${email.subject}" for ${email.send_at}:\n${email.content}`); return; }
  const made = (await kit("/broadcasts", { method: "POST", body: email })).broadcast;
  if (!JSON.stringify(made.subscriber_filter ?? []).includes("all_subscribers")) log(`WARNING: Kit did not read broadcast ${made.id} as all subscribers. Check it in Kit > Broadcasts.`);
  log(`Scheduled "${made.subject}" (Kit broadcast ${made.id}, ${made.status}) for ${made.send_at}. To stop it, open Kit > Broadcasts before then.`);
  if (due.length > 1) log(`${due.length - 1} more new post(s) wait for the next deploy.`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((err) => { log(`Failed: ${err.message}`); process.exit(1); });
}
