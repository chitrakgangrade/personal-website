import rss from "@astrojs/rss";
import type { APIContext } from "astro";
import { getPosts } from "../utils/posts";
import { withBase } from "../utils/url";

export async function GET(context: APIContext) {
  const posts = await getPosts();

  return rss({
    title: "Chitrak Gangrade",
    description: "Notes on investing, automation and how to live, from a product manager in Amsterdam.",
    // @astrojs/rss emits `site` as-is for the channel <link> -- it doesn't
    // know about astro.config.mjs's `base`, so join them here or the feed's
    // top-level link points at the domain root instead of /personal-website.
    site: new URL(withBase("/"), context.site!),
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.date,
      link: withBase(`/blog/${post.id}/`),
      categories: post.data.tags,
    })),
  });
}
