---
title: "The Chore Tracker I Never Open"
date: 2026-08-20
description: "A Notion-based deep-cleaning tracker, a chat instead of a form for logging what got done, and a daily WhatsApp nudge turned into a friendly competition instead of a guilt trip."
line: "When did we last clean the extractor fan? No idea. Something else knows now."
tags: ["automation", "notion-api"]
side: make
draft: false
---

My wife and I have a house. The house has chores. Somewhere between "weekly" and "once a year," those chores stop being obvious, and the honest answer to "when did we last clean the extractor fan" is "no idea." That's the actual problem -- not that deep cleaning is hard, it's that nobody has visibility into what's overdue until it's gross enough to notice on its own.

So I built a small system for it. Not an app -- a Notion database and a chat habit.

## The tracker

It's a Notion database of recurring deep-clean chores -- kitchen, bathroom, living room, appliances, all of it -- each with a frequency: some are practically weekly (spider webs, bathroom mats), some are yearly (rugs, smoke detectors, the stuff you forget exists until it fails). Every task tracks when it was last done, and from that one field it can always tell you two things: what's coming up, and what's already overdue.

The part I actually care about isn't the database, though -- it's that I never touch it directly.

## Logging chores, conversationally

No forms, no manual data entry. After a cleaning session I just tell Claude what got done -- "mopped the house, cleaned the stove top, did the bathroom mats today" -- and it matches my casual phrasing to the right rows and updates everything in one shot. I don't have to know the exact task name or open Notion at all.

Adding a new recurring chore works the same way: "add cleaning the Roborock every 3 months" and it's in the system, with a sensible default frequency if I don't bother specifying one. The tracker grows the same way I'd describe it to a person, not the way a database schema wants it described.

Asking what to do is the other half. Before a cleaning session I just ask "what should I do today," and depending on how much time or energy I mention, I get a short, easy-first list -- not the entire overdue backlog dumped on me at once. Fifteen minutes gets you three quick wins; an open Saturday gets you the yearly stuff too.

## The daily nudge, gamified

A cron job on my home server reads through the tracker every morning and sends a WhatsApp message with the day's cleaning status -- what's overdue, what's coming up soon. The first version of this was a flat checklist, and it worked about as well as flat checklists always do: I read it, felt mildly guilty, and did nothing.

The fix wasn't a better checklist, it was a different framing. Now it keeps a running tally of who's done more of the chores lately -- me or my wife -- and turns the morning message into a lightweight daily scoreboard instead of a to-do list. It's a quiz, not a nag. Guilt is easy to ignore; a running score you might be losing is a lot harder to ignore, especially when the other player is someone you'd genuinely like to beat. Same underlying data, completely different behavior on the other end of it.

## The actual point

None of this required building an app. The "interface" is just a conversation with a general-purpose assistant that already knows how to parse messy human phrasing, and the "product" is a Notion database plus a cron job most of this site's other projects already use in some form. What made it usable day to day wasn't more structure -- it was removing the structure I would've had to interact with directly. I talk to it like I'd talk to a person who's tracking this for me, and it turns that into rows, dates, and a nudge that actually works because it's fun to open instead of another thing asking something of me.
