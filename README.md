# personal-website

Chitrak Gangrade's site, built with Astro and deployed to GitHub Pages at
<https://chitrakgangrade.github.io/personal-website/>.

## The idea

One day in four flat colours. The site opens on whatever I am probably doing in
Amsterdam right now:

| Side | Colour | When |
| --- | --- | --- |
| Working | pink, the third copy of a form | weekdays, 8:00 to 18:00 |
| Tinkering | green, a server that is still up | weekday evenings |
| Travelling | yellow, an Austrian trail sign | weekends |
| Reading | blue, a Hiroshige sky | 22:00 to 8:00 |

At weekends the note says I’m out for a walk, not travelling, so the site never hints that nobody is home.
Old links to `#walking` still work.

Scrolling past the end of a side carries you into the next one. A dot is how you
get anywhere: it wears the colour of where it goes, and it gets there by growing.

Three rules:

1. Nothing moves by itself, except the page turning green at 18:00 if you're
   still on the front.
2. Tricks are rewards for looking, never the main thing.
3. Everything comes from this site: fonts, scripts, pictures. No cookies, no
   trackers. Spotify is only asked for once somebody presses play.

## Running it

```bash
npm install
npm run dev       # http://localhost:4321/personal-website
npm run build     # type check, then build to dist/
npm run preview   # serve dist/ locally
```

Only `main` changes the live site. Each open pull request also gets a preview at
`/preview/<number>/`, hidden from search engines and removed when it's merged or closed.
A preview is still public, so the privacy check below applies before the pull request is opened.

## Where things are

| File | What |
| --- | --- |
| `src/hours/hours.html` | The page: all of its style and behaviour. |
| `src/hours/page.ts` | Turns it into the front page or a post's own page. |
| `src/hours/content.js` | Shared by every version. The post list is written into it at build time. |
| `public/site/me.js` | Every word on the four sides, and the exhibits' data. |
| `public/site/songs.js` | The music for each side: Spotify song codes or a public playlist link. |
| `public/site/*.html` | The four other versions, linked from "Other versions". |
| `public/site/fonts/` | Mona Sans, Recursive and Geist, self-hosted. |

## Adding a post

Create `src/content/blog/my-post.md`. The file name becomes the address.

```markdown
---
title: "My Post Title"
date: 2026-12-09
description: "Plain summary, used by search results, RSS and link previews."
line: "The dry one-liner shown on the site."
side: make
tags: ["notes"]
draft: true
---
```

- `side` is `work`, `make`, `walk` or `read`. It sets the post's colour and the
  side it's listed first on. Leave it out and it's `read`.
- `draft: true` means no page is built at all, not just a hidden link.
- The front page says how late the next post is, as if posts were quarterly
  returns. Publishing one resets it.

## Before anything goes public

Every score shown is 4 out of 5 or better. Nothing about money, health, family plans,
other people's private details, or work beyond the job title. The privacy check lives outside this
repository, so the list of private words isn't public either.

## Things hidden in the site

Spoilers, mostly so future me doesn't delete them as dead code.

| Where | What |
| --- | --- |
| The clock under the headline | Press it for news. |
| The full stop of each headline | Go near it. |
| Any bad address | Nothing to declare. |
| The end of a post | Press the last dot. |
| Other versions | Four earlier designs, kept running. |
