import { readFileSync } from "node:fs";
import { join } from "node:path";
import { getCollection, type CollectionEntry } from "astro:content";
import { imageMetadata } from "astro/assets/utils";
import { withBase } from "./url";

export type Post = CollectionEntry<"blog">;

/** Published posts, newest first. Drafts never leave the building. */
export async function getPosts(): Promise<Post[]> {
  const posts = await getCollection("blog", ({ data }) => !data.draft);
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

/** "August 2026" */
export const monthYear = (d: Date) => d.toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

/** Minutes to read, at a comfortable 230 words a minute. */
export const minutes = (post: Post) => Math.max(1, Math.round((post.body ?? "").replace(/!\[[^\]]*\]\([^)]*\)/g, "").split(/\s+/).filter(Boolean).length / 230));

/** The line under a post's title on its own page. */
export const metaLine = (post: Post) => `${monthYear(post.data.date)}. ${minutes(post)} min.`;

/**
 * The post as HTML. A picture in a post is written as ![what it shows](/blog-art/<post>/<name>.webp) and lives in public/.
 * Here it gets the site's address and its size, so the text below doesn't jump while it loads.
 */
export async function postHtml(post: Post): Promise<string> {
  let html = post.rendered?.html ?? "";
  for (const [tag, src] of [...html.matchAll(/<img src="(\/[^"]+)"/g)]) {
    const { width, height } = await imageMetadata(readFileSync(join(process.cwd(), "public", src)), src);
    html = html.replace(tag, `<img width="${width}" height="${height}" loading="lazy" decoding="async" src="${withBase(src)}"`);
  }
  return html;
}
