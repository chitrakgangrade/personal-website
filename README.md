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
| Travel | yellow, a Lisbon tram | weekends |
| Reading | blue, a Hiroshige sky | 22:00 to 8:00 |

At weekends the note says I’m out for a walk, not travelling, so the site never hints that nobody is home.
The tab is `#travel`. Old links to `#walking` and `#travelling` still open it.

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

## Reading lists from Notion

"On the table now" and "Last read" are written to `public/site/reading.js` by `scripts/sync-books.mjs`,
not typed. It reads only the properties of the Books list (Title, Author, Rating, Status, Date Read,
My review, Detailed review), never the notes inside a page, and never writes review text to the site.

- Reading now: `Status = Currently Reading`. Each links to Goodreads: the address in `scripts/goodreads-links.json`
  if there is one, otherwise a Goodreads search for the title.
- Last read: the two newest `Status = Read` by `Date Read`. A book with `Detailed review = Published` links to its
  post through `scripts/review-links.json` (title to post address); one with no entry is named in the run log.
- Before writing, the script checks its own output for email addresses, phone-like numbers and links other than
  Goodreads. If it finds one it exits red and writes nothing.
- Any error, an empty list or a bad token exits red and writes nothing, so the site keeps the last lists.
- `npm test` runs the tests. `npm run sync-books` runs it by hand (needs the two settings below).
- The books shelf (`BOOKS` in `me.js`) is still written by hand.

One-time setup, about 5 minutes:

1. Go to notion.so/profile/integrations, create an internal integration, read content only. Copy its secret.
2. Open the Books list in Notion, then `...` > Connections, and add the integration. Copy the database id from
   its address (the 32 characters before `?v=`).
3. In GitHub, Settings > Secrets and variables > Actions: add the secret `NOTION_TOKEN`, and the variable
   `BOOKS_DATABASE_ID`.
4. In Settings > Actions > General, tick "Allow GitHub Actions to create and approve pull requests".
5. Move `scripts/sync-books.workflow.yml` to `.github/workflows/sync-books.yml`, then run it once from the Actions tab.

If a run goes red, open it: a 401 means the token or sharing needs renewing. If no sync pull request has appeared
for 8 days while I'm reading, check the Actions tab.

## AI usage numbers

The "Working with AI" section on `/stats` reads `src/data/ai.json`, written every night by
`scripts/ai-snapshot.mjs`. It runs a pinned `ccusage` (`npx ccusage@20.1.4 claude daily --instances --json --offline`),
splits projects into me and my team of agents (a project name containing `autopilot` is the team, set by
`TEAM_WORD` at the top of the script), and saves four counts per day per bucket: input, output, cache writes
and cache reads. No costs, model names, project names or prompts are read or saved. A stored day is never lowered,
so the record survives Claude Code cleaning up its logs. The section stays hidden while the file has no days.

One-time setup on the Mac that runs the job:

1. Check `~/.claude/settings.json` has `"cleanupPeriodDays": 3650`. Without it, Claude Code deletes logs after
   30 days and the first nightly run only sees what is left.
2. Run `node scripts/ai-snapshot.mjs` once by hand from the repo folder, on `main`. It writes the file, commits only
   `src/data/ai.json` as "Update AI usage counts" and pushes to `main`. The first real run is what makes the section appear.
3. Copy `scripts/ai-snapshot.plist` to `~/Library/LaunchAgents/com.personal-website.ai-snapshot.plist`, replace `REPO`
   with this folder's full path and `NODE` with the output of `which node`, then run
   `launchctl load ~/Library/LaunchAgents/com.personal-website.ai-snapshot.plist`. It runs at 02:00.

If a night goes red, read `/tmp/ai-snapshot.log`. The page keeps the last numbers and its "Updated" date shows the gap.
"main refused the push" means the git login or branch protection on that Mac needs fixing; the job never opens a
pull request. A "ccusage output" message means the pinned version's output changed: check it by hand, then adjust
`parseUsage` and bump the pin together.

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
