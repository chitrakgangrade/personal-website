# personal-website

Chitrak Gangrade's site: a small static blog built with Astro and deployed to
GitHub Pages at <https://chitrakgangrade.github.io/personal-website/>.

## The idea

The site is a window envelope. One flat blue, one white window holding the
thing you came to read, and everything else printed straight on the blue. It
looks simple on the outside and keeps the working on the inside.

Three rules keep it that way:

1. One window per page. If something isn't the main thing, it goes on the blue.
2. Vermillion is for the seal and the suns on the stamps. Never links or buttons.
3. One typeface (Public Sans, self-hosted). No third-party requests, no cookies,
   no tracking. The site says so out loud, so keep it true.

## Running it

```bash
npm install
npm run dev       # http://localhost:4321/personal-website
npm run build     # type check, then build to dist/
npm run preview   # serve dist/ locally
```

Pushing to `main` deploys it. Nothing else does.

## Adding a post

Create `src/content/blog/my-post.md`. The file name becomes the URL.

```markdown
---
title: "My Post Title"
date: 2026-12-09
description: "Plain summary, used by search results, RSS and link previews."
line: "The dry one-liner shown on the site."
tags: ["notes"]
draft: true
---
```

- `draft: true` means no page is built at all, not just a hidden link.
- `amended: 2026-08-01` is optional, for posts you reopen later.
- The postage stamp draws itself from the post's sentence lengths
  (`src/utils/ridge.ts`). Long sentences make tall mountains.

## Adding a project

Add an entry to `src/data/projects.ts`. The first four also show on the homepage.

## Things hidden in the envelope

Spoilers, mostly so future me doesn't delete them as dead code.

| Where | What |
| --- | --- |
| Homepage window | The dotted words unfold into the long version. |
| Footer | Holds the page up to the light: seams, security pattern, margin notes with live measurements. |
| End of a post | Press the seal. The post comes back stamped in the list, and you get your reading time in rice. |
| Homepage, under "Writing" | The filing status is worked out from the last post and gets worse by itself. |
| Day/night button after 22:00 | Hut rules. |
| Any bad URL | Nothing to declare. |
| Printing a post | Read the last line. |
| View source | Second line of the page. |
