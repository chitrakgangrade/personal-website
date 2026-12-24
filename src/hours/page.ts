// Turns src/hours/hours.html into a finished page: the homepage, or a post's own page.
// A post's page holds the whole post as plain HTML, for search engines, link previews and
// people without JavaScript. With JavaScript it becomes the same page as the front.
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import html from "./hours.html?raw";
import { withBase } from "../utils/url";

const SITE = "Chitrak Gangrade";
// Where the "Reply by email" line under each post sends mail. PLACEHOLDER: replace with the real address, here only.
export const REPLY_TO = "reply@example.com";
export const replyHref = (title: string) => `mailto:${REPLY_TO}?subject=${encodeURIComponent(`Re: ${title}`)}`;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const swap = (page: string, from: string, to: string) => {
  if (!page.includes(from)) throw new Error(`hours.html no longer contains ${from}`);
  return page.replace(from, () => to);
};

// Browsers keep files for ten minutes. Right after an update, somebody could get the new page with an old script, and then nothing
// showed at all. So each script's address changes when the script does. Scripts made during the build get the time of the build.
const built = Date.now().toString(36);
const freshScripts = (page: string) => page.replace(/(<script src="[^"]*?)(site\/[\w-]+\.js)"/g, (_, before, file) => {
  const saved = `public/${file}`;
  return `${before}${file}?v=${existsSync(saved) ? createHash("sha256").update(readFileSync(saved)).digest("hex").slice(0, 10) : built}"`;
});

export interface PostPart { slug: string; side: string; title: string; meta: string; body: string; published: Date }
export interface Writing { title: string; line: string; url: string }

export function hoursPage(o: { site: URL; path: string; description: string; post?: PostPart; writing?: Writing[] }): string {
  const url = new URL(withBase(o.path), o.site).href, title = o.post ? `${o.post.title} | ${SITE}` : SITE;
  const head = [
    "<!-- Fonts, scripts and pictures all come from this site. No cookies, no trackers. Spotify is only asked once you press play. -->",
    `<meta name="description" content="${esc(o.description)}">`,
    `<link rel="canonical" href="${url}">`,
    `<link rel="icon" type="image/svg+xml" href="${withBase("/favicon.svg")}">`,
    `<link rel="icon" type="image/png" sizes="32x32" href="${withBase("/favicon-32x32.png")}">`,
    `<link rel="apple-touch-icon" sizes="180x180" href="${withBase("/apple-touch-icon.png")}">`,
    `<link rel="alternate" type="application/rss+xml" title="${SITE}" href="${withBase("/rss.xml")}">`,
    `<link rel="sitemap" href="${withBase("/sitemap-index.xml")}">`,
    `<meta property="og:type" content="${o.post ? "article" : "website"}">`,
    `<meta property="og:title" content="${esc(o.post ? o.post.title : SITE)}">`,
    `<meta property="og:description" content="${esc(o.description)}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:image" content="${new URL(withBase(o.post ? `/og/${o.post.slug}.png` : "/og-image.png"), o.site).href}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    ...(o.post ? [`<meta property="og:image:alt" content="${esc(o.post.title)}">`] : []),
    `<meta property="og:site_name" content="${SITE}">`,
    ...(o.post ? [`<meta property="article:published_time" content="${o.post.published.toISOString()}">`] : []),
    `<meta name="twitter:card" content="summary_large_image">`,
  ].join("\n");
  let page = html.replaceAll("{{BASE}}", withBase("/")).replaceAll("{{REPLY_TO}}", REPLY_TO);
  page = swap(page, "{{HEAD}}", head);
  page = swap(page, "<title>Chitrak Gangrade</title>", `<title>${esc(title)}</title>`);
  if (o.post) {
    const p = o.post;
    page = swap(page, '<html lang="en" data-face="work">', `<html lang="en" data-face="${p.side}" data-start="${p.side}">`);
    page = swap(page, "<body>", `<body class="reading" data-post="${p.slug}">`);
    page = swap(page, '<div class="board" id="board">', '<div class="board" id="board" hidden>');
    page = swap(page, '<h1 class="wrap title" id="title" tabindex="-1" hidden></h1>', `<h1 class="wrap title" id="title" tabindex="-1">${esc(p.title)}</h1>`);
    page = swap(page, '<div id="front">', '<div id="front" hidden>');
    page = swap(page, '<article id="post" hidden>', '<article id="post">');
    page = swap(page, `<a href="mailto:${REPLY_TO}" data-to="${REPLY_TO}">`, `<a href="${replyHref(p.title)}" data-to="${REPLY_TO}">`);
    page = swap(page, '<p class="soft" id="meta"></p>', `<p class="soft" id="meta">${esc(p.meta)}</p>`);
    page = swap(page, '<div class="prose" id="prose"></div>', `<div class="prose" id="prose">${p.body}</div>`);
  }
  if (o.writing) {
    const list = o.writing.map((w) => `<li><a href="${w.url}"><b>${esc(w.title)}</b> <span class="dry">${esc(w.line)}</span></a></li>`).join("");
    page = swap(page, "</main>", `<noscript><section class="grid"><div class="about"><h2>Writing</h2></div><ul class="posts">${list}</ul></section></noscript>\n</main>`);
  }
  return freshScripts(page);
}
