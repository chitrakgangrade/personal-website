import { getCollection, type CollectionEntry } from "astro:content";

export type Post = CollectionEntry<"blog">;

/** Published posts, newest first. Drafts never leave the building. */
export async function getPosts(): Promise<Post[]> {
  const posts = await getCollection("blog", ({ data }) => !data.draft);
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

/** "August 2026" */
export const monthYear = (d: Date) => d.toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

/** Minutes to read, at a comfortable 230 words a minute. */
export const minutes = (post: Post) => Math.max(1, Math.round((post.body ?? "").split(/\s+/).filter(Boolean).length / 230));

/** The line under a post's title on its own page. */
export const metaLine = (post: Post) => `${monthYear(post.data.date)}. ${minutes(post)} min.`;
