// Add a project here and it shows up on /projects. The first four also appear
// on the homepage.

export interface Project {
  name: string;
  line: string; // one plain sentence, shown everywhere
  works: string[]; // the inside, folded under "How it works"
  status: "running" | "unfinished";
  links?: { label: string; url: string }[]; // "/..." is a page on this site
}

export const projects: Project[] = [
  {
    name: "Chore tracker",
    line: "Knows when the extractor fan was last cleaned. I have never opened it. I just tell it what got done.",
    works: [
      "A Notion database holds every deep-clean chore, how often it should happen, and when it last did.",
      "I log chores by saying so in plain language. Asking what to do today gets a short list, easy ones first, sized to the time I admit to having.",
      "Every morning a scheduled job reads the tracker and sends a WhatsApp message with the running score. A score you might be losing is harder to ignore than guilt.",
    ],
    status: "running",
    links: [{ label: "The longer story", url: "/blog/the-chore-tracker-i-never-open/" }],
  },
  {
    name: "Investment intelligence",
    line: "Runs every stock I own through the same sell rules, so the decision doesn't depend on how I slept.",
    works: [
      "A rules engine checks each position for stop-losses, early jumps, gain milestones, distance from its all-time high, and how long I have been patient. Whichever rule matters most goes to the top.",
      "A parser turns trading tips shared in chat into dated records with a conviction score, instead of letting them sink in the scrollback.",
      "There is no server. Positions stay in the browser, which is the only place they should be.",
    ],
    status: "running",
  },
  {
    name: "Fitness dashboard",
    line: "Reads my week back to me every morning: meals, training, sleep. It is polite about it.",
    works: [
      "A Python script pulls four Notion databases, including what my watch sends over, and writes one self-contained HTML page. No framework and no build step.",
      "A small Claude call turns the numbers into one sentence, which is waiting on WhatsApp before I am properly awake.",
      "It only publishes when something actually changed, so the history isn't a thousand commits about nothing.",
    ],
    status: "running",
  },
  {
    name: "WhatsApp signals",
    line: "Reads a noisy investing group chat so I don't have to, and writes down the parts worth checking later.",
    works: [
      "Turns informal messages into a list of active ideas, closed trades, how often each name comes up, and how sure people sounded.",
      "Flags urgent language, anything described as confidential, and stocks that get mentioned constantly with no word on when to sell.",
      "Feeds the investment rules above. Runs once a day.",
    ],
    status: "running",
  },
  {
    name: "Personal productivity OS",
    line: "The same trick pointed at messages, calendar and email, to produce one daily list instead of five apps.",
    works: [
      "Reuses the WhatsApp parser: messy input on one side, a short list of things to do on the other.",
      "Notion stays the source of truth for tasks, activity and sleep.",
      "The name is bigger than the software. One of the two will have to change.",
    ],
    status: "unfinished",
  },
  {
    name: "This website",
    line: "You're inside it. Hold it up to the light if you want to see the seams.",
    works: [
      "Static pages built with Astro and served by GitHub Pages. Posts are Markdown files. One typeface, hosted here.",
      "Each stamp is drawn at build time from the sentence lengths of its post, so no two match and none of them can be flattered.",
      "Nothing is tracked. If you stamp a post as read, your browser remembers and I never find out.",
    ],
    status: "running",
    links: [{ label: "Source", url: "https://github.com/chitrakgangrade/personal-website" }],
  },
];
