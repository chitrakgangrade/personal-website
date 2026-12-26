// The site's shared script, with the list of posts written in at build time.
import type { APIRoute } from "astro";
import shared from "../../hours/content.js?raw";
import { getPosts, minutes, monthYear } from "../../utils/posts";
import { withBase } from "../../utils/url";

export const GET: APIRoute = async () => {
  const posts = await getPosts(), home = withBase("/"), live = home.replace(/\/$/, "");
  const list = posts.map((p) => ({ title: p.data.title, line: p.data.line ?? p.data.description, date: monthYear(p.data.date), min: minutes(p), url: `${live}/blog/${p.id}/` }));
  const about = Object.fromEntries(posts.filter((p) => p.data.side).map((p) => [p.id, p.data.side]));
  // Like a quarterly return, the next post is due three months after the last one.
  const last = posts[0]?.data.date ?? new Date(), due = Date.UTC(last.getUTCFullYear(), last.getUTCMonth() + 3, last.getUTCDate());
  const data = [
    `const HOME = ${JSON.stringify(home)};`,
    `const LIVE = ${JSON.stringify(live)};`,
    `const POSTS = ${JSON.stringify(list, null, 1)};`,
    `// The side that also lists a post, from "side" in its front matter. Most posts have none.`,
    `const ABOUT = ${JSON.stringify(about)};`,
    `const daysLate = () => Math.max(0, Math.floor((Date.now() - ${due}) / 864e5));`,
  ].join("\n");
  if (!shared.includes("/*DATA*/")) throw new Error("src/hours/content.js lost its /*DATA*/ line");
  return new Response(shared.replace("/*DATA*/", () => data), { headers: { "Content-Type": "text/javascript; charset=utf-8" } });
};
