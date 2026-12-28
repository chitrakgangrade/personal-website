# personal-website

Chitrak Gangrade's site, built with Astro and deployed to GitHub Pages at
<https://chitrakgangrade.com/>.

## The idea

One day in four flat colours. The site opens on whatever I am probably doing in
Amsterdam right now:

| Side | Colour | When |
| --- | --- | --- |
| Working | pink, the third copy of a form | weekdays, 8:00 to 18:00 |
| Tinkering | green, a server that is still up | weekday evenings |
| Travel | yellow, a Lisbon tram | weekends |
| Reading | blue, a Hiroshige sky | 22:00 to 8:00 |

The Blog and its posts are violet. Stats is sky blue.

At weekends the note says I’m out for a walk, not travelling, so the site never hints that nobody is home.
The tab is `#travel`. Old links to `#walking` and `#travelling` still open it.

Scrolling past the end of a side carries you into the next one. A dot is how you
get anywhere: it wears the colour of where it goes, and it gets there by growing.

Three rules:

1. Nothing moves by itself, except the page turning green at 18:00 if you're
   still on the front.
2. Tricks are rewards for looking, never the main thing.
3. Everything comes from this site: fonts, scripts, pictures. No cookies, no
   trackers. Spotify is only asked for once somebody presses play. The one other
   outside call is the comments list under a post, which asks this site's own
   small comments service (`comments-api/`) once the post is showing.

## Running it

```bash
npm install
npm run dev       # http://localhost:4321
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
| `src/utils/agent-text.mjs`, `src/pages/text/` | The text version of the site (`/text/index.txt`, one `.md` per tab and post, `all.txt` for the "Copy for Claude" button). Built from `me.js`, `reading.js` and published posts, so it can't drift. |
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

- Every post is violet, the blog's colour. `side` is optional: `work`, `make`, `walk` or `read`
  also lists the post on that side. Use it only when the post really belongs there.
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

The "Working with AI" section on `/stats` reads `src/data/ai.json`, written by `scripts/ai-snapshot.mjs`. It saves four
counts per day per bucket: input, output, cache writes and cache reads. No costs, model names, project names or prompts
are read or saved. A stored day is never lowered, so the record survives logs being cleaned up. The section stays hidden
while the file has no days.

- **Me** comes from a pinned `ccusage` (`npx ccusage@20.1.4 claude daily --instances --json --offline`). Projects whose name
  contains `autopilot` are skipped there.
- **My team of agents** comes from Autopilot's own run logs, `logs/<run>/*.jsonl`, because every agent runs with session
  saving off and ccusage can't see them. Each reply's usage counts once (by message id), and a day is the day the log file
  was last written. The folder is `~/Claude/autopilot/logs`; set `AUTOPILOT_LOGS` or pass the folder as the first argument to change it.

The snapshot script only writes the file. Publishing is `scripts/ai-publish.sh`: it resets its clone to `origin/main`,
runs the snapshot, and commits and pushes `src/data/ai.json` to `main` only when it changed. It stops if any other file
changed. Decided by Chitrak on 24 Dec 2026: publish nightly, straight to `main`.

**Installed on the Mac (24 Dec 2026):** a clone used only for this job at `~/Claude/automation/website-ai-usage`, and
`~/Library/LaunchAgents/com.chitrak.website-ai-usage.plist` (from `scripts/ai-snapshot.plist`), every night at 02:00.
The log is `~/Library/Logs/website-ai-usage.log`. Run it by hand with
`launchctl kickstart gui/$(id -u)/com.chitrak.website-ai-usage`. Turn it off with
`launchctl bootout gui/$(id -u)/com.chitrak.website-ai-usage`.

A "run logs not found" message means the logs folder is somewhere else. A "ccusage output" or "run log" message means a
format changed: check it by hand, then adjust `parseUsage` or `parseRunLog`. The Mac must be awake at 02:00 (the
keep-awake job does that while Chitrak is logged in).

## The stats page updates itself

`/stats` reads two files, `src/data/life.json` and `src/data/shipped.json`. `scripts/stats-update.mjs` rebuilds them
every morning at 07:00 on my Mac (`scripts/stats-nightly.sh`), and the footer says when. Each source is one small file in `scripts/stats/sources/`:

| Source | Fills in | Comes from |
| --- | --- | --- |
| `garmin` | steps, step days, 10,000-step days, biggest day, sleep | the Garmin Log in Notion: the date, steps and sleep hours only |
| `workouts` | workouts by month and kind | the shared workout sheet for the year, read as CSV. A type counts by how it starts: Gym, PT and Home workout are strength, Squash and Padel are squash |
| `lifts` | the top weight on each lift already on the page, only upward | the Notes of each session in the Workout Log: lines like `Leg Extension: 45kg x12` or `3x8 @ 100kg`, warm-ups left out. A jump of more than half in one go is treated as a misread |
| `notion-days` | days of food logged, average protein on those days, mornings on the scale | two Notion logs: the food log's date and daily protein total, and the weight log's page title (its date) |
| `books` | books finished and rated this year | the Books list, same columns as the reading lists |
| `trips` | countries visited this year, added only | Travel History: a country whose last visit is this year, once that month is over. Trips already on the page, and their places, stay as written |
| `github` | merged changes | pull requests merged this year in the repos in `scripts/stats-config.json` |

What it never touches: the squash ranking, which lifts are shown, their starting weight and "when" text, `projects`, the 2027 goals, and `countriesEver`
(that comes from the atlas). Each source writes only its own fields.

- **A source fails:** it keeps its old numbers and its old date. If a source's date is two days old, the run ends red.
  Garmin counts as failed if its latest day is older than yesterday.
- **Checks before anything is written:** only known fields and types, no digits in place names, no email-like or
  web-address text, no trip that hasn't ended, no source writing a field it doesn't own. A year total going down holds that
  source and ends the run red. The run then builds the site, runs the tests and stops if any file besides the two data files changed.
- **The log** names sources and pass or fail, never numbers. The run logs of this repository are public.
- **Year switch:** on the first run of a new year, the old year gets one last pass and is marked `frozen`. A frozen year is never
  written again. If a source fails that night, the year stays open and tries again the next night.
- **Try it:** `node scripts/stats-update.mjs --dry-run` says which files would change, without writing. `--today 2027-01-01` pretends it's that day.
  Without the keys below, every source says "Not set up yet" and keeps its numbers.

Setup on the Mac, once:

1. **Settings:** `~/.config/website-stats/env`, `chmod 600`, never in this repo. It holds the Notion list ids, one workout
   sheet id a year (`WORKOUT_SHEET_ID_2026`, then `WORKOUT_SHEET_ID_2027`) and `NOTION_TOKEN`. A sheet must allow
   "anyone with the link can view". Dates without a year, like `2-Jan`, are only read from a sheet named for its year.
2. **Notion:** an internal integration with only "Read content", shared with the Garmin Log, Workout Log, Daily Meal Log,
   Daily Weight Log, Travel History and Books. Its token goes after `NOTION_TOKEN=` in the settings file.
3. **GitHub** is read with the Mac's `gh` login. The token is held in memory for the run and never written down.
4. **A clone used only for this job:** `git clone https://github.com/chitrakgangrade/personal-website ~/Claude/automation/website-stats`.
   The job resets it to `origin/main` every run.
5. **Schedule:** copy `scripts/stats-nightly.plist` to `~/Library/LaunchAgents/com.chitrak.website-stats.plist`, then
   `launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.chitrak.website-stats.plist`. Run it now with
   `launchctl kickstart gui/$(id -u)/com.chitrak.website-stats`. The log is `~/Library/Logs/website-stats.log`.
6. After a correction that lowers a total, run it once by hand with `ACCEPT_LOWER=all sh scripts/stats-nightly.sh` in the clone.

Each run publishes only the two data files, only when the tests pass and the site builds. It runs only while I'm logged in on the Mac.
`scripts/stats-update.workflow.yml` is the GitHub Actions version of the same job. It is not in use.

## Email sign-up and comments under posts

Both are set in `src/hours/engage.js` and each shows only once its setting is
filled in (an empty setting hides it, so nothing broken ever shows).

- **Sign-up (Kit):** set `KIT_FORM_ID` to the form's number (Kit > the form >
  Embed > HTML; it is in the form's `action` address). The form posts straight
  to Kit, no script.
- **Comments:** name and comment, no login, no email asked. A comment shows at
  once, and you get an email with the name, text, post and a delete link. They
  are kept by a small service in `comments-api/` (a Vercel project with Upstash
  Redis for storage and Resend for the email). The site stays on GitHub Pages.

### Setting up comments (once)

1. Vercel: Add New Project, import this repo, and set **Root Directory** to
   `comments-api`.
2. In the project: Storage > Create > Upstash Redis (free plan) > connect it to
   the project. It adds its own settings.
3. Settings > Environment Variables (never commit these):
   - `RESEND_API_KEY`: a Resend key (the same one Warren uses is fine)
   - `NOTIFY_EMAIL`: where the "new comment" emails go
   - `FROM_EMAIL`: a sender Resend has verified, like `Comments <comments@your-domain>`
   - `DELETE_SECRET`: any long random string; it signs the delete links
   - `COMMENTS_ON`: `1`
4. Redeploy. Copy the project address (like `https://comments-api-xyz.vercel.app`)
   into `COMMENTS_API` in `src/hours/engage.js`.
5. Put the Kit form number into `KIT_FORM_ID`.

**Switching comments off everywhere:** set `COMMENTS_ON` to `0` in Vercel. The
forms disappear and posting is refused; the site needs no redeploy.

**New posts:** add the post's slug and title to `comments-api/posts.json`
(a test fails if the list and the published posts differ). Words that block a
comment live in `comments-api/blocked-words.json`.

**What it checks, since nothing is approved first:** a hidden trap field, 3
comments per visitor per hour and one per 20 seconds, name up to 40 and comment
up to 1000 characters, no links, a blocked-words list, and comments always shown
as plain text. The visitor limit uses a hash of the address with a salt that
changes daily, kept for one hour at most; the address itself is never stored or
logged. If the service is down, the post reads as normal and the comment area
says "Comments are not available right now."

**Delete link:** opening it shows one button; pressing it deletes. That extra tap
stops mail scanners that open links from deleting by themselves.

**Seeing it before it's wired up:** add `?demo` to a post's address. It shows
both parts with clearly marked test data, entirely in the browser; nothing is
saved or sent. Without `?demo` nothing shows until the settings above are filled.

**Tests:** `npm test` covers the service with fake storage and email. Not covered
by tests, because they need real accounts: the live Upstash and Resend calls.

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

The footer says "A few things here react when you press them." It is the only hint, and it is static. Any new trick goes in this table and gets no banner, badge or label.

## Where to find what

| Page | How you get there |
| --- | --- |
| The four sides (`#working`, `#tinkering`, `#travel`, `#reading`) | The header, the dots, or the full stop of a headline. |
| Posts | The list on each side. |
| Stats (`stats/`) | "Stats" in the header of the front page, sides and posts (on the stats page it is the current page), "Stats" in the footer, and a soft line on each side. |
| Text version of the site | "Text version" and "All in one file" in the footer, plus the AI menu at the top. |
| Stats, back to a side | The stats header is the front page's header (name, four sides with dots, Stats as the current page, the AI menu); the 2026/2027 buttons sit under the page title. Three sections link out where there is a reason: "Check out what I have built" (Tinkering), "See the bookshelf" (Reading), "See the stamps" (Travel). |
| RSS (`rss.xml`) | "RSS" in the footer. |
| Other versions | "Other versions" in the footer. |

## Change log

`/changes/` shows what changed on the site, day by day. Only the footer links to it.
The lines are in `src/data/changes.json`, newest day first. Each pull request that changes
the site adds its own line, written for a reader. Small fixes go in `small`, under the change
they belong to. `part` picks the dot: working, tinkering, travel, reading, stats, blog or site.

- `npm test` fails if a branch changes the site and adds no line. It compares the branch with
  `origin/main`, so fetch first. Numbers refreshed by a script don't need a line.
- If a change should not be mentioned, put `[no-log]` in a commit message.
- GitHub doesn't run the tests on pull requests, so run them before opening one.
- Leave out anything the site keeps private, and never hint that something was taken out.
- Before and after pictures are in `public/site/changes/`, 1200 by 600.
