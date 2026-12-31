// Everything the Amsterdam guide says. Change words here, not in the page.
// Places come from my own Google Maps. BEEN: I reviewed it or starred it. SIGHTS: the famous ones. SAVED: on my list, and rated 4.5 or more by others.
// Only add a place I have really been to or saved. The dates in SEASONS were checked on 26 December 2026.

export const KINDS = { coffee: "Coffee", eat: "Eat", drink: "Drink", see: "See", out: "Outside", sleep: "Sleep" };

// [id, name, kind, where, line, picture]. Stars are the ones I gave on Google Maps; a favourite has none.
export const BEEN = [
  ["sense", "a Sense of Place", "coffee", "Jordaan", "A relaxed room, a great barista and an incredible espresso. They also take the records seriously.", 5],
  ["company", "Coffee Company, Berenstraat", "coffee", "The Nine Streets", "I gave it five stars in 2019 and have not reopened the case.", 5],
  ["black", "Back to Black", "coffee", "Near the Rijksmuseum", "One of my favourites. Go before the museum, so that you can say you were on your way.", 0],
  ["five", "Five Ways", "coffee", "East", "They roast it themselves. I have not asked what the five ways are.", 0],
  ["madras", "The Madras Diaries", "eat", "Leidseplein", "South Indian food. I am strict about South Indian food.", 5],
  ["otemba", "Otemba Ramen", "eat", "Kinkerstraat", "Ramen, and five stars. Do not wear white.", 5],
  ["sham", "Sham", "eat", "East, by the water", "Syrian. A favourite, and a good reason to cycle all the way east.", 0],
  ["smalle", "Café ’t Smalle", "drink", "Jordaan", "An old café with a terrace on the canal. Get there before everybody else has the same idea, which is about now.", 0],
  ["laurier", "De Laurierboom", "drink", "Jordaan", "A pub where people play chess. You can lose without leaving your chair.", 0],
  ["heren", "Herengracht", "out", "The canals", "Walk along it. It is completely flat, which I have forgiven.", 5],
  ["loman", "Lomanstraat", "out", "Oud-Zuid", "My note on the map says “street with amazing trees”. They lean over until they meet. I have nothing to add.", 0],
  ["tusch", "Tuschinski", "see", "Near Rembrandtplein", "A cinema that is often better looking than the film.", 5],
  ["paradiso", "Paradiso", "see", "Leidseplein", "It used to be a church. I go for the concerts.", 5],
  ["morgan", "Morgan & Mees", "sleep", "West, next to the Jordaan", "I live here, so I have never needed a hotel. This is the one I starred anyway. It also has a restaurant.", 0],
].map(([id, name, kind, where, line, stars]) => ({ id, name, kind, where, line, stars, scene: id }));

// The famous ones. I have not rated these on Google Maps, so they have no stars and say "Landmark".
export const SIGHTS = [
  ["vondel", "Vondelpark", "out", "South of the canals", "Buy bread, cheese and something with bubbles, and lie down. In summer half the city is already there, lying down."],
  ["rijks", "Rijksmuseum", "see", "Museumplein", "Rembrandt, Vermeer and a bike lane straight through the middle of the building. All three are worth seeing."],
  ["gogh", "Van Gogh Museum", "see", "Museumplein", "He sold very little and now you have to book a time slot. Book it before you book the flight."],
  ["anne", "Anne Frank House", "see", "Prinsengracht", "Go if you can. Tickets are only sold on its own website. They come out on Tuesdays at ten, for six weeks later, and they go quickly."],
  ["magere", "Magere Brug", "see", "The Amstel", "The skinny bridge. Come back after dark, when the bulbs are on and everybody is slightly in love."],
  ["cuyp", "Albert Cuyp market", "eat", "De Pijp", "Every day except Sunday. Eat a stroopwafel while it is still hot, and accept what happens to your hands."],
  ["gooyer", "De Gooyer windmill", "drink", "East", "A real windmill with a brewery next to it. I don’t know who thought of that, but I would like to thank them."],
  ["nemo", "The roof of NEMO", "out", "Near Centraal", "It looks like a green ship. Walk up the stairs at the back and sit on top of it. The view is free."],
  ["begijnhof", "Begijnhof", "out", "Behind the Spui", "Go through a small door off a loud street and it goes quiet. People live here, so you go quiet as well."],
  ["noordermarkt", "Noordermarkt", "eat", "Jordaan", "Go on a Saturday, for the farmers’ market. You will leave with cheese you have no plan for."],
  ["westerpark", "Westerpark", "out", "West", "An old gasworks with grass around it. Fewer visitors, more frisbees."],
].map(([id, name, kind, where, line]) => ({ id, name, kind, where, line, stars: 0, sight: true, scene: id }));

// Saved on my map, and rated 4.5 or more by other people on Google Maps (checked on 26 December 2026). Anything lower came off.
// These lines describe the place. They must not claim that I have been.  [.., picture]
export const SAVED = [
  ["ceuvel", "Café de Ceuvel", "drink", "Noord", "Old houseboats, pulled up onto dry land and given a café. The boats seem fine with it.", "ceuvel"],
  ["sluisje", "Café ’t Sluisje", "drink", "Nieuwendammerdijk, Noord", "On an old dike in what used to be a village. The ride there is half the reason.", "sluisje"],
  ["koffie", "De Koffieschenkerij", "coffee", "In the Oude Kerk", "Coffee and cake inside the oldest church in the city.", "church"],
  ["fockink", "Wynand Fockink", "drink", "Behind Dam square", "A tasting room for jenever. You bow to the glass for the first sip, so stretch first.", "jenever"],
  ["wildeman", "In de Wildeman", "drink", "Near Centraal", "A beer tasting room. Take notes while you can.", "beer"],
  ["nnea", "nNea", "eat", "Bilderdijkstraat", "Pizza that people get serious about. Book, or stand outside and smell it.", "pizza"],
  ["sherpa", "Sherpa", "eat", "Leidseplein", "Nepali food, a few doors from the busiest square in town.", "sherpa"],
  ["tigris", "Tigris & Eufraat", "eat", "Javastraat, East", "Middle Eastern, on a street where every second door smells of lunch.", "tigris"],
  ["dilet", "La Dilettante", "drink", "De Pijp", "Natural wine. Some of it is cloudy, and this is explained to you.", "dilet"],
  ["santini", "Santi & Santini", "eat", "Jordaan", "Food from Puglia, on a street you would walk down anyway.", "pasta"],
  ["pastai", "Pastai", "eat", "Jan Pieter Heijestraat", "Fresh pasta near the Vondelpark. Useful after lying down all afternoon.", "ravioli"],
  ["azuma", "Azuma", "eat", "Oud-Zuid", "Japanese, and close to the museums.", "sushi"],
  ["soju", "Soju Bar", "eat", "De Pijp", "Korean fried chicken and small green bottles.", "soju"],
  ["bonboon", "Bonboon", "eat", "Jordaan", "Vegan, and dressed up for the evening.", "greens"],
  ["robin", "Robin Food Kollektief", "eat", "West", "A kitchen run by volunteers. The name does most of the explaining.", "pot"],
  ["rasoi", "Rasoi", "eat", "Rivierenbuurt", "Indian food, a little south of where the visitors stop.", "curry"],
  ["lakhay", "Lakhay", "eat", "De Pijp", "Nepali and Tibetan. Sherpa has competition.", "soup"],
  ["esh", "Esh Pitabar", "eat", "Van Baerlestraat", "Things in a pita, round the corner from the museums. Bend forward while you eat.", "pita"],
  ["omelegg", "Omelegg", "eat", "De Pijp", "Omelettes. They have thought about this more than you have.", "egg"],
  ["koeke", "Het Koekemannetje", "eat", "The Nine Streets", "The name means the little cookie man. That should be enough.", "cookies"],
  ["kafenion", "Kafenion", "coffee", "Bloemgracht", "Coffee with a Greek name, on one of the prettier canals.", "greek"],
  ["moods", "Moods Coffee Corner", "coffee", "Lindengracht", "A small corner for coffee. It closes in the afternoon, so be a morning person for once.", "moods"],
  ["fuku", "Friedhats FUKU Cafe", "coffee", "Bos en Lommer", "Roasters with a cafe. A bit out of the way, which keeps the queue honest.", "hats"],
  ["cavia", "Filmhuis Cavia", "see", "West", "A very small cinema up a flight of stairs.", "film"],
  ["kriterion", "Kriterion", "see", "Weesperbuurt", "A cinema run by students, which explains a lot and excuses the rest.", "popcorn"],
  ["anita", "De Nieuwe Anita", "see", "West", "Looks like somebody’s living room, with a band in it.", "gig"],
  ["ot301", "OT301", "see", "Overtoom", "An old film academy that was squatted and never quite calmed down.", "dance"],
].map(([id, name, kind, where, line, scene]) => ({ id, name, kind, where, line, stars: 0, saved: true, scene }));

// Places I named myself, 31 December 2026. The facts in the lines were checked that day.
export const NAMED = [
  ["winkel", "Winkel 43", "eat", "Noordermarkt, Jordaan", "Where I take visitors on their first evening. The apple pie does most of the talking.", "pie"],
  ["p96", "Café P96", "drink", "Prinsengracht", "One last drink, except that everybody else in Amsterdam had the same plan. The most lively bar I know that is still open late.", "late"],
  ["egel", "Egelantiersgracht", "out", "Jordaan", "My favourite canal: small, quiet, and lined with trees. Café ’t Smalle is on it, which I am sure is a coincidence.", "canal"],
  ["pazzi", "Pazzi", "eat", "Jordaan", "Pizza, in a small place with few tables. I love it anyway, or possibly because of that.", "pizza"],
  ["beans", "Screaming Beans", "coffee", "Runstraat, The Nine Streets", "Coffee. In my experience nobody screams, and it is good enough that somebody should.", "beans"],
  ["stapele", "Van Stapele", "eat", "Rokin", "They make one cookie. Dark chocolate outside, white chocolate inside, and until they run out.", "cookies"],
  ["selma", "Selma’s", "eat", "Herenstraat", "A Swedish bakery. I have not learned how to say any of it, and I point.", "buns"],
  ["louf", "Louf", "eat", "De Pijp", "Some of the best bread in town. It closes at three, which is a strong position for a bakery to take.", "loaf"],
  ["kailash", "Kailash Parbat", "eat", "Weteringschans", "Vegetarian Indian food, and where I go when it isn’t The Madras Diaries.", "curry"],
].map(([id, name, kind, where, line, scene]) => ({ id, name, kind, where, line, stars: 0, scene }));

// The parts of town, for browsing. Every place is in exactly one.
const TOWN = [
  ["jordaan", "Jordaan and the canals", "smalle sense anne heren noordermarkt laurier koeke kafenion company santini bonboon moods winkel p96 egel pazzi beans selma"],
  ["centre", "The centre", "tusch madras magere paradiso begijnhof fockink koffie wildeman sherpa stapele"],
  ["south", "Museums and De Pijp", "loman vondel gogh rijks cuyp dilet black esh soju azuma omelegg lakhay rasoi louf kailash"],
  ["east", "East and the water", "gooyer nemo sham tigris five kriterion"],
  ["west", "West", "otemba westerpark nnea anita fuku ot301 pastai robin cavia morgan"],
  ["noord", "Noord, across the water", "ceuvel sluisje"],
].map(([id, name, ids]) => ({ id, name, ids: ids.split(" ") }));

// Extra detail for a place, shown when it is opened. Every field is optional, and a place with no entry looks as it always did.
// Only write what I said myself, or a public fact. "checked" is the date it was last checked, as YYYY-MM-DD, and is required.
// Example: tusch: { order: "…", when: "…", sit: "…", skip: "…", near: "…", checked: "2027-01-05" }
export const TIP_LABELS = { order: "What to order", when: "When to go", sit: "Where to sit", skip: "What to skip", near: "Close by" };
export const TIPS = {
  smalle: { sit: "On the terrace. It is my favourite one when the sun is out.", checked: "2026-12-31" },
};

// What I told you about each place: my own ticks, 28 and 31 December 2026. A place with no entry says nothing about me.
// love: been, and love it. been: been. send: never been, but I'd send you.
export const MINE = Object.fromEntries([
  ["love", "sense smalle laurier heren noordermarkt madras tusch paradiso fockink wildeman black loman vondel rijks gogh cuyp five sham gooyer nemo kriterion otemba morgan westerpark fuku anita ot301 ceuvel sluisje bonboon magere winkel p96 egel pazzi beans stapele selma louf kailash"],
  ["been", "kafenion moods koffie"],
  ["send", "rasoi"],
].flatMap(([k, ids]) => ids.split(" ").map((id) => [id, k])));

// Every place in this file, for the tick list and the drawn city. The guide itself only shows PLACES: the ones I have been to and love.
export const ALL = [...BEEN, ...SIGHTS, ...SAVED, ...NAMED].map((p) => ({ ...p, area: TOWN.find((a) => a.ids.includes(p.id))?.id, tips: tipsFor(p.id) }));
export const PLACES = ALL.filter((p) => MINE[p.id] === "love").map(({ saved, ...p }) => p);
export const AREAS = TOWN.map((a) => ({ ...a, ids: a.ids.filter((id) => MINE[id] === "love") }));

// Mine as well, but without a road to it in ams-map.json yet, so it has no spot on the map. [name, line]
export const ALSO_MINE = [];

// The tips for one place as a list of [label, text] pairs, in a fixed order. Empty when there are none.
function tipsFor(id) {
  const t = TIPS[id];
  if (!t) return [];
  return Object.keys(TIP_LABELS).filter((k) => t[k]).map((k) => [TIP_LABELS[k], t[k]]).concat(t.checked ? [["Checked", t.checked]] : []);
}

export const SEASONS = {
  spring: { name: "Spring", bg: "#ff9f86", ink: "#33100a", soft: "#6e2f22", day: "#ffb9a3",
    say: "The flowers are real. So is the wind.",
    facts: [["Dark at", "about 20:30 in mid-April"], ["Weather", "around 13 degrees, and all four seasons before lunch"], ["Do this", "cycle out to the tulip fields. They are usually at their best between 15 and 25 April"], ["Bring", "a raincoat. An umbrella lasts one bridge"]] },
  summer: { name: "Summer", bg: "#7fd0ee", ink: "#06283a", soft: "#1c4d64", day: "#9fdcf3",
    say: "It stays light until ten, and nobody goes home.",
    facts: [["Dark at", "about 22:00 in June"], ["Weather", "around 22 degrees, or 31 with no air conditioning and a lot of discussion"], ["Do this", "swim somewhere, then sit next to a canal until it gets dark. That takes a while"], ["Bring", "swimming things, and a jacket you won’t admit to needing"]] },
  autumn: { name: "Autumn", bg: "#f2a640", ink: "#2b1500", soft: "#603404", day: "#f7bd63",
    say: "The best light, the best trees and the most rain.",
    facts: [["Dark at", "about 18:40 in mid-October"], ["Weather", "around 14 degrees. The rain comes from the side"], ["Do this", "ride down the Lomanstraat, then hide in a cinema"], ["Bring", "shoes that have met water before"]] },
  winter: { name: "Winter", bg: "#2a2160", ink: "#f6f0ff", soft: "#c3b7ee", day: "#6d6bb8",
    say: "Dark by half past four. They put lights on the canals to apologise.",
    facts: [["Dark at", "about 16:30 in December"], ["Weather", "around 6 degrees, and less than that on a bike"], ["Do this", "walk the Amsterdam Light Festival in the evening. This winter it is on until 17 January, and looking from the street is free"], ["Bring", "gloves. You will be steering"]] },
};

// Six lessons, each with its own picture. Keep the lines short: people are standing next to a bike.
export const BIKE = [
  ["Get one", "From a shop with a counter. Never from a man on a bridge.", "shop"],
  ["Lock it twice", "Once to itself, once to the city.", "locks"],
  ["Red is for bikes", "On foot? Then you are the problem.", "lane"],
  ["Cross rails at an angle", "Your wheel fits the groove exactly. Somebody must have measured.", "tram"],
  ["Arm out to turn", "Keep right. Your phone stays in your pocket, or there’s a fine.", "hands"],
  ["Lights on at night", "Also a fine. The Dutch are relaxed about most other things.", "lamps"],
];

// The days in the drawn city (/amsterdam/ride/). Their stops are built into public/site/city/, so a place that is not one I love
// is still on the road there, but the bike rides past it and says nothing.
export const RIDES = [
  { ride: "canals", title: "The canals", stops: [["Morning", "sense"], ["Then", "noordermarkt"], ["Before lunch", "heren"], ["Lunch", "madras"], ["Afternoon", "begijnhof", "dry"], ["Afternoon", "tusch", "rain"], ["Early evening", "smalle"], ["Night", "paradiso"]] },
  { ride: "south", title: "A museum, then a blanket", stops: [["Morning", "black"], ["Before lunch", "rijks"], ["Lunch on the grass", "vondel", "dry"], ["Lunch", "otemba", "rain"], ["Afternoon", "loman"], ["Still hungry", "cuyp"], ["Evening", "dilet"]] },
  { ride: "east", title: "East, past a windmill", stops: [["Morning", "five"], ["Lunch", "tigris"], ["Afternoon", "gooyer"], ["Sit on a roof", "nemo", "dry"], ["Hide in a cinema", "kriterion", "rain"], ["Dinner", "sham"], ["After dark", "magere"]] },
];

// Each stop: [when, place, "rain" or "dry" if it only belongs to that weather]. Only places I love.
const canals = { ride: "canals", title: "The canals", stops: [["Morning", "sense"], ["Then", "noordermarkt"], ["Before lunch", "heren"], ["Lunch", "madras"], ["Afternoon", "laurier", "dry"], ["Afternoon", "tusch", "rain"], ["Early evening", "smalle"], ["Night", "paradiso"]] };
const south = { ride: "south", title: "A museum, then a blanket", stops: [["Morning", "black"], ["Before lunch", "rijks"], ["Lunch on the grass", "vondel", "dry"], ["Lunch", "otemba", "rain"], ["Afternoon", "gogh"], ["Then", "loman"], ["Still hungry", "cuyp"]] };
const east = { ride: "east", title: "East, past a windmill", stops: [["Morning", "five"], ["Lunch", "sham"], ["Afternoon", "gooyer"], ["Sit on a roof", "nemo", "dry"], ["Hide in a cinema", "kriterion", "rain"], ["A film", "kriterion", "dry"], ["On the way home", "wildeman"]] };
export const PLANS = [
  { id: "one", name: "One day", line: "You have a flight. Stay near the water and don’t try to see everything.", days: [canals] },
  { id: "weekend", name: "A weekend", line: "Enough time to get lost once and enjoy it.", days: [canals, south] },
  { id: "four", name: "Four days", line: "By the last day you will be ringing your bell at tourists.", days: [canals, south, east, { title: "Out of town", out: true }] },
];

export const STAY = [
  ["Jordaan", "jordaan", "Small streets, small canals and most of my places. You will hear bells, bicycles and people saying how nice it is."],
  ["West", "west", "Ten minutes from the canals, with more normal people in it. Morgan & Mees is here, and so is the ramen."],
  ["De Pijp", "south", "Wine, cafés and stairs. Pack a bag you can carry up a ladder."],
  ["East", "east", "Where I send people who come to eat. It is a little further out, and you have a bike now."],
];

export const OUT = [
  { scene: "tulips", name: "The tulip fields", when: "spring", line: "Near Lisse and Hillegom, southwest of the city. I have one field saved on my map, with the note “Tulip fields”. The fields themselves are free to look at. Stay on the path, because somebody is growing those." },
  { scene: "lakes", name: "Lakes, by bike", when: "summer", line: "My idea of a good weekend: take the bikes, ride from lake to lake, swim, and end up with friends in a house with a big table. Look at the Loosdrechtse Plassen and the river Vecht. Vinkeveen is the same idea a little further south." },
  { scene: "ferry", name: "Waterland", when: "autumn", line: "Put your bike on the free ferry behind Centraal and keep going north. In half an hour there are cows, dikes and very small villages, and no reason to turn round." },
  { scene: "meer", name: "The Nieuwe Meer", when: "summer", line: "A lake on the edge of the city, and the place where I like to swim. You can get there by bike, which also takes care of drying you." },
  { scene: "amstel", name: "Along the river to Ouderkerk", when: "spring", line: "My bike ride for when there is an hour. Follow the Amstel south until the city gives up, and you end in Ouderkerk aan de Amstel, a village with a church and terraces on the water. Going back counts separately." },
  { scene: "lights", name: "Lights on the canals", when: "winter", line: "No train needed. The Light Festival hangs works over the water in the centre, and you can walk past all of it for nothing. By boat it costs money, and somebody else is steering." },
];

// Festivals. Dates were checked on 31 December 2026 (see `checked`). `end` is the last day of the next one (null if unknown or unannounced);
// once it has passed, the card shows `every` instead of an old date. A card with no `tips` has nothing to open.
export const FESTIVALS = [
  { id: "kings", scene: "kings", tier: "big", season: "spring", name: "King’s Day", when: "27 April 2027, with King’s Night the evening before", end: "2027-04-27", every: "Every year on 27 April", why: "The whole city wears orange, sells its old things on the street and gets on a boat.", tips: [], url: "https://www.iamsterdam.com/en/whats-on/annual-event-calendar", checked: "2026-12-31" },
  { id: "pride", scene: "pride", tier: "big", season: "summer", name: "Pride", when: "Canal Parade on Saturday 7 August 2027, 12:00 to 18:00", end: "2027-08-07", every: "Every August", why: "The parade is on the water, and watching from the quay is free.", tips: [], url: "https://pride.amsterdam/en/event/canal-parade/", checked: "2026-12-31" },
  { id: "ade", scene: "ade", tier: "big", season: "autumn", name: "ADE (Amsterdam Dance Event)", when: "20 to 24 October 2027", end: "2027-10-24", every: "Every October", why: "You don’t go to it so much as live in it: for five days it is what the whole city is doing. Tickets are sold per event.", tips: ["It depends on the artist. Gashouder and the A’DAM Tower are worth going to."], url: "https://www.amsterdam-dance-event.nl/en/ade-festival", checked: "2026-12-31" },
  { id: "sail", scene: "sail", tier: "big", season: "summer", name: "SAIL", when: "21 to 25 August 2030", end: "2030-08-25", every: null, why: "Tall ships on the IJ, once every five years. Plan ahead, a lot.", tips: [], url: "https://www.nhnieuws.nl/nieuws/355561/datum-komende-editie-sail-bekend-marine-doet-weer-mee", checked: "2026-12-31" },
  { id: "museum", scene: "museum", tier: "big", season: "autumn", name: "Museum Night", when: "Likely 6 November 2027, not confirmed", end: "2027-11-06", every: "Every November", why: "One ticket, and the museums stay open late.", tips: [], url: "https://www.iamsterdam.com/en/whats-on/annual-event-calendar", checked: "2026-12-31" },
  { id: "light", scene: "lights", tier: "big", season: "winter", name: "Amsterdam Light Festival", when: "On now, until 17 January 2027. Next winter’s dates are not out yet", end: "2027-01-17", every: "Every winter", why: "Light works hang over the canals and you can walk past all of them for nothing.", tips: [], url: "https://www.iamsterdam.com/en/whats-on/annual-event-calendar", checked: "2026-12-31" },
  { id: "rollende", scene: "rollende", tier: "small", season: "spring", name: "Rollende Keukens", when: "12 to 16 May 2027, may still change", end: "2027-05-16", every: "Every May", why: "Food trucks and live music in Westerpark. Free to walk in.", tips: [], url: "https://www.iamsterdam.com/en/whats-on/calendar/festivals/events/rollende-keukens", checked: "2026-12-31" },
  { id: "gardens", scene: "gardens", tier: "small", season: "summer", name: "Open Garden Days", when: "18 to 20 June 2027, may still change", end: "2027-06-20", every: "Every June", why: "The private gardens behind the canal houses open for one weekend.", tips: [], url: "https://www.iamsterdam.com/en/whats-on/calendar/festivals/events/open-garden-days", checked: "2026-12-31" },
  { id: "grachten", scene: "grachten", tier: "small", season: "summer", name: "Grachtenfestival", when: "August 2027, dates to be confirmed", end: "2027-08-22", every: "Every August", why: "Classical music and jazz along the canals.", tips: [], url: "https://www.iamsterdam.com/uit/evenementen-in-amsterdam-in-2027", checked: "2026-12-31" },
  { id: "idfa", scene: "film", tier: "small", season: "autumn", name: "IDFA", when: "November 2027, dates not announced", end: null, every: "Every November", why: "A big documentary film festival.", tips: [], url: "https://www.inyourpocket.com/Amsterdam/idfa-international-documentary-film-festival_31848e", checked: "2026-12-31" },
  { id: "ice", scene: "ice", tier: "small", season: "winter", name: "The canals freezing over", when: "Nobody knows when", end: null, every: null, why: "It’s rare. If it happens, the city drops everything and skates. Go on the ice only when the locals and the city say it is safe.", tips: [], url: null, checked: "2026-12-31" },
];

// What a festival card says about when. A date that has passed never shows as upcoming: it turns into `every`
// (or nothing, for a one-off). `today` is an ISO date, YYYY-MM-DD, in Amsterdam.
export function festivalWhen(f, today) {
  if (f.end && f.end < today) return f.every || "Has been; no new date yet";
  return f.when;
}

export const SKIP = [
  "The first restaurant next to the thing you came to see. I have written a lot of one-star reviews around the world, and they are mostly this.",
  "Any menu with photographs and a man outside who is pleased to see you.",
  "The Zaanse Schans. Everybody recommends it. I don’t.",
  "Doing the museums, the canals and the windmills in one day. Something has to be left for your next visit, or you won’t have one.",
];

// The guide is one short first page and five pages behind it. [address, name, what is there, picture].
export const PARTS = [
  { id: "places", name: "Places I love", line: `${PLACES.length} of them, and I have been to every one.`, scene: "smalle" },
  { id: "bike", name: "On a bike", line: "Six rules, a bell, and days to ride on the map.", scene: "hands" },
  { id: "before", name: "Before you land", line: "The train, your bank card, and what a hotel really costs.", scene: "train" },
  { id: "festivals", name: "Festivals", line: "Pick your dates around one, or around all of them.", scene: "kings" },
  { id: "out", name: "Boats and day trips", line: "Steer your own boat, or leave town on a bike.", scene: "ferry" },
];

// Before you land. Each card is [name, line, picture, link]. Facts were checked on 31 December 2026; the date is on the page.
export const BEFORE_CHECKED = "31 December 2026";
export const BEFORE = [
  { id: "arrive", name: "From the airport", cards: [
    ["Take the train", "From Schiphol to Centraal in about a quarter of an hour. The platforms are under the arrivals hall, so you don’t even go outside.", "train", "https://www.schiphol.nl/en/page/by-train-from-schiphol/"],
    ["Your bank card is the ticket", "Tap in, tap out, on trains, trams, buses and the metro. Use the same card or phone both times. If you forget to tap out, you pay for a trip you didn’t make.", "tap", "https://www.iamsterdam.com/en/travel-stay/getting-around/public-transport/pay-for-public-transport"],
    ["Pack a raincoat", "Not an umbrella. An umbrella lasts one bridge.", "raincoat"],
  ] },
  { id: "money", name: "Money", cards: [
    ["Bring a debit card", "Some places don’t take cash, and many supermarkets don’t take credit cards. A debit card and one banknote covers everybody.", "card"],
    ["The room costs more than it says", "From 1 January 2027 the city adds 16% tourist tax to the price of the room. See if your booking has already counted it.", "bed", "https://nltimes.nl/2026/11/12/amsterdam-approves-sharp-tourist-tax-increase-despite-objections-businesses"],
    ["Tipping is quiet here", "Round it up if you had a good time. Nobody will follow you down the street if you didn’t.", "coins"],
  ] },
  { id: "book", name: "Book before you fly", cards: [
    ["Van Gogh Museum", "Online only, with a start time. There is nothing to buy at the door except regret.", "gogh", "https://www.vangoghmuseum.nl/en"],
    ["Anne Frank House", "Only on its own website. Tickets come out on Tuesdays at ten, for six weeks later, and they go quickly.", "anne", "https://www.annefrank.org/en/museum/tickets/"],
    ["Rijksmuseum", "Easier, but pick a time online a few days ahead anyway. The bike lane through the middle needs no ticket.", "rijks", "https://www.rijksmuseum.nl/en"],
  ] },
  { id: "phone", name: "On your phone", cards: [
    ["Buienradar", "Ignore the day’s forecast and look at the rain for the next two hours. Most showers last about a coffee.", "radar", "https://www.buienradar.nl/"],
    ["9292", "Door to door by train, tram and bus, delays included.", "route", "https://9292.nl/en"],
    ["TicketSwap", "Sold out rarely means sold out. Look again on the day itself, when plans change.", "ticket", "https://www.ticketswap.com/"],
    ["ClassPass", "New members usually start with a free trial, so you can train while you are here. It renews by itself. Cancel in time.", "weights", "https://classpass.com/"],
  ] },
  { id: "shop", name: "In the supermarket", cards: [
    ["Three safe things", "Roze koek, a cake with very pink icing. Vla, custard you pour. Brokkelkaas, old cheese that falls apart.", "pinkcake"],
    ["Three brave things", "Double-salt liquorice, which means it. Karnemelk, which looks like milk until you drink it. Ontbijtkoek, cake that people here call breakfast.", "drop"],
    ["Read the carton", "Blue is milk, yellow is vla, red is karnemelk. People have learned this at seven in the morning.", "cartons"],
    ["Keep the receipt", "At the self-checkout, the gate wants to see it. It does not care that you paid.", "gate"],
  ] },
  { id: "manners", name: "So that nobody rings at you", cards: [
    ["Red is not a pavement", "It is a bike lane. Look both ways, and then look again, because one of them is silent.", "lane"],
    ["Whisper by the canals", "Those pretty houses have people in them, and at night the water carries everything you say.", "hush"],
    ["No photos of the windows", "In the Red Light District there are people at work. Keep your phone in your pocket.", "nophoto"],
    ["Not on the street", "Smoking weed outside is banned in the old centre, and the fine is 100 euros. The coffeeshops have chairs.", "smoke", "https://iamsterdam.com/en/plan-your-trip/practical-info/rules-and-regulations"],
  ] },
];
