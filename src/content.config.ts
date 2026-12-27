// Content Collections config (Astro 5's Content Layer API).
// Defines the shape of everything in src/content/blog/*.md and how it's
// loaded. Add more collections here later (e.g. "notes", "til") the same way.
import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

const blog = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/blog" }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    // Plain summary for search results, RSS and link previews.
    description: z.string(),
    // The dry one-liner shown on the site itself. Falls back to description.
    line: z.string().optional(),
    // Set when a post is reopened later, e.g. 2026-08-19. Shown as "amended".
    amended: z.coerce.date().optional(),
    // Freeform. Only used by the RSS feed.
    tags: z.array(z.string()).default([]),
    // Optional: a side that also lists the post, when it really belongs there: work, make (tinkering), walk (travel) or read.
    // It doesn't change the colour. Every post is violet, the blog's colour.
    side: z.enum(["work", "make", "walk", "read"]).optional(),
    // draft posts are excluded from the blog index, RSS feed, and sitemap,
    // and don't get a page built for them at all (see blog/[slug].astro)
    draft: z.boolean().default(false),
  }),
});

export const collections = { blog };
