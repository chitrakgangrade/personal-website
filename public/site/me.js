// Everything the page says about me, in one place. Change words here, not in the page.
// Nothing is read live from my notes: if it is not typed in this file, nobody can see it.
// Before publishing, run source/check-public.py. It stops low scores and private words.
const ME = {
  work: {
    slug: "working", name: "Working", colour: "pink", like: "the third copy of any form",
    say: "I work in tax, where a cake once had to prove it was not a biscuit",
    about: ["I’m a group product manager at Booking.com, in tax technology. Before this I worked on tax at Stripe.", "Much of the job is deciding what a thing is. Here are five real decisions. See if you would have made the same ones."],
    position: "I’d like the tax to be the least interesting line on any bill.",
    led: ["SOMEBODY IS BEING CHARGED THE RIGHT TAX.", "NO COMPLAINTS TODAY. CHECKING THAT THE INBOX WORKS."],
    write: ["If you know a stranger case than these,", "please send it to me"],
    then: "In the evening I go home and tinker",
  },
  make: {
    slug: "tinkering", name: "Tinkering", colour: "green", like: "a server that is still up",
    say: "I automate small jobs at home, which has turned into a large job",
    about: ["In the evenings I write small programs that save me two minutes a day. So far they have cost me the evenings.", "This is a normal weekday. Move along it to see who is doing what."],
    position: "Any chore done twice deserves a program. The program deserves more time than the chore.",
    led: ["SAVING TWO MINUTES A DAY. IT TOOK ALL WEEKEND.", "NOTHING IS ON FIRE. CHECKING AGAIN."],
    write: ["If you have automated something that did not need it,", "show me"],
    then: "At the weekend I look for a hill",
  },
  walk: {
    slug: "walking", name: "Walking", colour: "yellow", like: "a trail sign in Austria",
    say: "I like walking uphill, so naturally I live in the Netherlands",
    about: ["On weekends I look for a hill. The country keeps them all in one corner, so I usually leave it.", "I like villages with more mountains than people, and then I like to sit down."],
    position: "I like holidays with no plan. I plan them carefully.",
    led: ["HIGHEST POINT NEARBY: A BRIDGE.", "YUZU IS THE BEST CITRUS. THIS IS NOT UP FOR DISCUSSION."],
    write: ["A mountain hut with a good vegetarian dinner is reason enough to", "write to me"],
    then: "After dark I read",
  },
  read: {
    slug: "reading", name: "Reading", colour: "blue", like: "the sky in a Hiroshige print",
    say: "I give every book a score, and so far no author has complained",
    about: ["At night I read. Novels from Japan, long histories, and now and then a book that would like to improve me.", "These all got five out of five. The other scores stay between me and the authors."],
    position: "Most samurai ended up in administration. I find this comforting.",
    led: ["ONLY THE SCHEDULED JOBS ARE UP.", "ONE MORE CHAPTER. THIS IS THE FOURTH."],
    write: ["There are more than a hundred books on my list already.", "Please recommend another"],
    then: "In the morning I go to work",
  },
};

// What the music button says on each side. The songs are in songs.js, which source/pick-songs writes.
const MUSIC = { work: { ask: "What I work to" }, make: { ask: "What I tinker to" }, walk: { ask: "What I walk to" }, read: { ask: "What I read to" } };

// ---------- Working ----------
// Real rulings: question, choices, which one is right, where, why, and the line for the end. Sources are in source/FACTS.md.
const CASES = [
  ["Is a Jaffa Cake a cake or a biscuit?", ["Cake", "Biscuit"], 0, "United Kingdom, 1991", "It goes hard when it is stale, like a cake. Biscuits go soft. This was looked at carefully.", "A Jaffa Cake is a cake."],
  ["Are the X-Men human?", ["Human", "Not human"], 1, "United States, 2003", "Dolls look like people, and were taxed at 12%. Toys look like anything else, at 6.8%. So the company that made the X-Men argued that they were not people, and won.", "The X-Men are not people."],
  ["Is Subway’s bread bread?", ["Bread", "Not bread"], 1, "Ireland, 2020", "Bread may have sugar up to 2% of the weight of the flour. Subway’s had 10%. For tax, it stopped being bread.", "Subway’s bread is not bread."],
  ["Is a tomato a fruit or a vegetable?", ["Vegetable", "Fruit"], 0, "United States, 1893", "The judges agreed that it was a fruit. Then they looked at how people eat it, which is with dinner and not for dessert.", "A tomato is a vegetable."],
  ["Is caramel popcorn a snack or a sweet?", ["Snack", "Sweet"], 1, "India, 2024", "Salted popcorn was a snack, at 5%. Add caramel and it was a sweet, at 18%. This lasted nine months.", "Caramel popcorn is a sweet. Or it was."],
];
const VERDICTS = [
  "You would have been overruled five times.",
  "The judges also needed a while.",
  "The judges also needed a while.",
  "That is enough to hold a meeting about it.",
  "Keep this quiet, or somebody will send you the next one.",
  "Either you work in tax, or you once sat next to someone who does.",
];
const JOB = ["What this has to do with my job", "Someone books a room, then adds breakfast, a bicycle and a late checkout. In one country that is one thing. In the next it is four, each with its own rate, and one of the rates changed on Monday.", "The software has to know all this before the guest has finished typing their name."];

// ---------- Tinkering ----------
// Minutes of the day: from, to, who is busy ("run" is a program, "me" is me), what is going on.
const DAY = [
  [0, 480, "", "This page is blue. I’m asleep, or telling people I was reading."],
  [480, 490, "run", "This page turns pink by itself. I’ve started work."],
  [490, 1080, "", "I’m at work, looking after much larger programs."],
  [1080, 1090, "run", "This page turns green by itself. I’m home."],
  [1090, 1320, "me", "I’m at home, improving something that was already working."],
  [1320, 1330, "run", "This page turns blue by itself. I’m reading."],
  [1330, 1440, "", "I’m reading. The page gets some time to itself."],
];
const DAYNOTE = "The three lit dots are this page changing colour on its own. The 23 dark ones are me, improving it anyway.";
// A small copy of the chore tracker. The chores are real, the dates are not.
const CHORES = {
  head: "A chore tracker I talk to", note: "This is a small working copy. The chores are real. I made up the dates, for my own protection.",
  // name, how often, days until it is due (minus is late), days after doing it, quick
  list: [["Bathroom mats", "weekly", -3, 7, 1], ["Spider webs", "weekly", -1, 7, 1], ["Stove top", "every two weeks", 0, 14, 1], ["Mop the house", "every two weeks", 2, 14, 0], ["Extractor fan", "every three months", -40, 90, 0], ["Smoke detectors", "once a year", 210, 365, 0]],
  say: [
    ["Mopped the house, cleaned the stove top, did the bathroom mats", "done", [3, 2, 0], "Three done. I worked out what “did” meant."],
    ["What can I do in fifteen minutes?", "quick", [], ""],
    ["When did we last clean the extractor fan?", "ask", [4], "Let’s say it was due 40 days ago."],
  ],
};

// ---------- Walking ----------
// Heights in metres. "at" is where along the drawing it sits. Scores are my own.
const HILLS = [
  { at: .07, name: "Amsterdam", where: "two metres below the sea", high: 0, score: 5, line: "Home. I gave one of the canals five out of five. It’s a canal, but I reviewed it anyway." },
  { at: .235, name: "Vaalserberg", where: "322 metres", high: 322, line: "The small bump. It is the highest point in the European Netherlands, and there is a road to the top." },
  { at: .425, name: "Bovec", where: "Slovenia, 434 metres", high: 434, score: 5, line: "I rented a bike and the shop chose the route. Nothing went wrong, because I wasn’t asked." },
  { at: .585, name: "Mühlbach", where: "Austria, 860 metres", high: 860, score: 4.5, line: "Dramatic mountains and almost nobody there. Half a point held back, in case there is a better one." },
  { at: .815, name: "Zermatt", where: "Switzerland, 1,608 metres", high: 1608, score: 5, line: "For the Indian restaurant. There is also a mountain." },
];
const RIDGE = [[0, 0], [.17, 0], [.205, 60], [.235, 322], [.262, 40], [.318, 20], [.35, 700], [.368, 1150], [.388, 900], [.405, 470], [.425, 434], [.44, 620], [.476, 2587], [.505, 1500], [.53, 1750], [.56, 900], [.585, 860], [.6, 1200], [.648, 2941], [.685, 2000], [.71, 2250], [.75, 1300], [.79, 1700], [.815, 1608], [.84, 2300], [.895, 4478], [.925, 3250], [.955, 3700], [1, 2700]];
const VISIT = ["One day in Amsterdam", "For when you come over. I have given every one of these five out of five.", [
  ["Morning", "a Sense of Place", "Coffee. A relaxed room and a serious espresso."],
  ["Before lunch", "Herengracht", "Walk along it. It is completely flat, which I have forgiven."],
  ["Lunch", "The Madras Diaries", "South Indian food. I am strict about South Indian food."],
  ["If it rains", "Tuschinski", "A cinema that is often better looking than the film."],
  ["Night", "Paradiso", "It used to be a church. I go for the concerts."],
]];

// ---------- Reading ----------
// Only books I gave five out of five. Title, author, real page count, colour, what it is good for, the year I read it
// (null when I don't remember), the address of my review when there is one (null if not), a short description of the book,
// and why I'd recommend it (null until I have written it myself, and then only the description shows).
// The description is plain and spoiler-free. The "why" line is only ever mine, taken from my own words.
const BOOKS = [
  ["Hirayasumi", "Keigo Shinzō", 192, "green", "japan short", 2025, null,
    "A gentle manga about a young man drifting through ordinary days in a small Tokyo house, and the neighbours who keep wandering in.", null],
  ["A Wild Sheep Chase", "Haruki Murakami", 353, "yellow", "japan", 2026, null,
    "An ordinary man is sent to find one particular sheep, and the search turns strange, lonely and a little funny.", null],
  ["Kafka on the Shore", "Haruki Murakami", 480, "green", "japan", 2026, "kafka-on-the-shore-review",
    "A runaway fifteen-year-old and an old man who talks to cats follow separate paths that slowly start to meet.",
    "Nothing else I read this year made me feel like I'd actually been somewhere."],
  ["Siddhartha", "Hermann Hesse", 152, "pink", "short", 2020, null,
    "A young man in ancient India leaves everything behind to find out how to live, and tries one path after another.", null],
  ["The Way of Kings", "Brandon Sanderson", 1007, "paper", "winter", 2018, null,
    "A huge fantasy of storm-battered lands, a long war, and a few people on different sides who each carry a secret.", null],
  ["Days at the Morisaki Bookshop", "Satoshi Yagisawa", 150, "yellow", "japan short", 2025, null,
    "After a bad breakup, a young woman moves into the room above her uncle's second-hand bookshop in Tokyo.", null],
  ["The God of Small Things", "Arundhati Roy", 340, "green", "", null, null,
    "Twins in Kerala, a family house and one tangled season, told by hopping around in time.", null],
  ["Sum", "David Eagleman", 110, "pink", "short", 2022, null,
    "Forty short, odd stories about what might happen after we die, each a different guess.", null],
  ["Lonesome Dove", "Larry McMurtry", 960, "yellow", "winter", 2026, null,
    "Two retired Texas Rangers drive a herd of cattle north to Montana, in a very long and very slow western.", null],
  ["Persepolis", "Marjane Satrapi", 153, "paper", "short", null, null,
    "A graphic memoir of growing up in Iran during the revolution, and then as a teenager far from home.", null],
  ["The Courage to Be Disliked", "Ichiro Kishimi, Fumitake Koga", 288, "pink", "japan", 2020, null,
    "A philosopher and a sceptical young man argue over several nights about whether people can really change.", null],
  ["The Courage to Be Happy", "Ichiro Kishimi, Fumitake Koga", 272, "paper", "japan", 2026, "courage-to-be-happy-review",
    "The sequel: the same two men meet again, and the young man now asks what to do with these ideas in real life.",
    "It gave me a question worth keeping: when something goes wrong, what's the third side?"],
  ["The Shadow of the Wind", "Carlos Ruiz Zafón", 487, "green", "winter", 2016, null,
    "A boy in Barcelona picks one book from a hidden library of forgotten books, and finds someone is destroying every copy.", null],
  ["Born a Crime", "Trevor Noah", 289, "paper", "", 2017, null,
    "The comedian's childhood in South Africa under apartheid, as the son of a Black mother and a white father.", null],
  ["A Tree Grows in Brooklyn", "Betty Smith", 496, "pink", "winter", 2018, null,
    "A girl grows up in a poor, crowded corner of early twentieth-century Brooklyn, with books as her way out.", null],
  ["A Thousand Splendid Suns", "Khaled Hosseini", 372, "yellow", "", null, null,
    "Two women in Afghanistan, born a generation apart, end up under one roof through decades of upheaval.", null],
];
const MOODS = [["short", "Something short"], ["japan", "From Japan"], ["winter", "For the whole winter"], ["any", "You choose"]];
// What I'm reading now, and the last books I finished (title, author, score out of five, address of my review if there is one).
// Keep both the same as the Books list in Notion.
const TABLE = ["On the table now", "I’m reading two books at once, which is one way to avoid finishing either.", [["Parasyte", "Hitoshi Iwaaki"], ["The Death of Ivan Ilyich", "Leo Tolstoy"]]];
const LAST = ["Last read", [["The Courage to Be Happy", "Ichiro Kishimi, Fumitake Koga", 5, "courage-to-be-happy-review"], ["Kafka on the Shore", "Haruki Murakami", 5, "kafka-on-the-shore-review"]]];
