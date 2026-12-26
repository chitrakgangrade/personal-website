// Everything the Amsterdam guide says. Change words here, not in the page.
// Places come from my own Google Maps: "been" means I reviewed it or starred it as a favourite, "list" means I saved it and haven't tried it.
// Only add a place I have really been to or saved. The dates in SEASONS were checked on 26 December 2026.

export const KINDS = { coffee: "Coffee", eat: "Eat", drink: "Drink", see: "See", sleep: "Sleep" };

// [id, name, kind, where, line, picture]. Stars are the ones I gave on Google Maps; a favourite has none.
export const BEEN = [
  ["sense", "a Sense of Place", "coffee", "Jordaan", "A relaxed room, a great barista and an incredible espresso. They also take the records seriously.", 5],
  ["company", "Coffee Company, Berenstraat", "coffee", "The Nine Streets", "I gave it five stars in 2019 and have not reopened the case.", 5],
  ["black", "Back to Black", "coffee", "Near the Rijksmuseum", "One of my favourites. Go before the museum, so that you can say you were on your way.", 0],
  ["five", "Five Ways", "coffee", "East", "They roast it themselves. I have not asked what the five ways are.", 0],
  ["madras", "The Madras Diaries", "eat", "Leidseplein", "South Indian food. I am strict about South Indian food.", 5],
  ["otemba", "Otemba Ramen", "eat", "Kinkerstraat", "Ramen, and five stars. Do not wear white.", 5],
  ["sherpa", "Sherpa", "eat", "Leidseplein", "Nepali food, four stars. The fifth one is at Everest Base Camp.", 4],
  ["sham", "Sham", "eat", "East, by the water", "Syrian. A favourite, and a good reason to cycle all the way east.", 0],
  ["tigris", "Tigris & Eufraat", "eat", "Javastraat, East", "Middle Eastern, on a street where every second door smells of lunch.", 0],
  ["smalle", "Café ’t Smalle", "drink", "Jordaan", "An old café with a terrace on the canal. Get there before everybody else has the same idea, which is about now.", 0],
  ["laurier", "De Laurierboom", "drink", "Jordaan", "A pub where people play chess. You can lose without leaving your chair.", 0],
  ["dilet", "La Dilettante", "drink", "De Pijp", "Natural wine. Some of it is cloudy, and this is explained to you.", 0],
  ["heren", "Herengracht", "see", "The canals", "Walk along it. It is completely flat, which I have forgiven.", 5],
  ["loman", "Lomanstraat", "see", "Oud-Zuid", "My note on the map says “street with amazing trees”. They lean over until they meet. I have nothing to add.", 0],
  ["tusch", "Tuschinski", "see", "Near Rembrandtplein", "A cinema that is often better looking than the film.", 5],
  ["paradiso", "Paradiso", "see", "Leidseplein", "It used to be a church. I go for the concerts.", 5],
  ["morgan", "Morgan & Mees", "sleep", "West, next to the Jordaan", "I live here, so I have never needed a hotel. This is the one I starred anyway. It also has a restaurant.", 0],
].map(([id, name, kind, where, line, stars]) => ({ id, name, kind, where, line, stars, been: true, scene: id }));

export const LIST = [
  ["toscanini", "Toscanini", "eat", "Jordaan", "Italian. Has been on my list so long that it feels like a memory."],
  ["kafenion", "Kafenion", "coffee", "Bloemgracht", "Coffee on one of the prettier canals. Saved, not tried."],
  ["fockink", "Wynand Fockink", "drink", "Behind Dam square", "A tasting room for jenever. You bow to the glass for the first sip, so stretch first."],
  ["wildeman", "In de Wildeman", "drink", "Centre", "A beer tasting room. If you go first, take notes while you can."],
  ["cavia", "Filmhuis Cavia", "see", "West", "A very small cinema up a flight of stairs."],
  ["kriterion", "Kriterion", "see", "Near Artis", "A cinema run by students, which explains the opening hours."],
  ["skate", "Skatecafe", "drink", "Noord", "Across the water. A bar with a skate ramp in it, so choose your order."],
].map(([id, name, kind, where, line]) => ({ id, name, kind, where, line, stars: 0, been: false, scene: "list" }));

export const PLACES = [...BEEN, ...LIST];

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

export const BIKE = [
  ["Getting one", "Hire it from a shop with a counter. I own mine, so I have no shop to swear by. Never buy one from a man on a bridge."],
  ["Two locks", "One through the frame and one through something that belongs to the city. The second lock is not a suggestion."],
  ["Red tarmac", "It is for bikes. If you are on foot and the ground is red, you are the problem."],
  ["Tram tracks", "Cross them at an angle. Your wheel fits in the groove exactly, which somebody must have measured."],
  ["Hands", "Keep right, and stick your arm out before you turn. Your phone stays in your pocket. There is a fine, and also a canal."],
  ["Lights", "On when it gets dark. There is a fine for that too. The Dutch are relaxed about most things that are not bicycles."],
];

// Each stop: [when, place]. The rain stop only joins when it rains.
const canals = { title: "The canals", stops: [["Morning", "sense"], ["Before lunch", "heren"], ["Lunch", "madras"], ["If it rains", "tusch", "rain"], ["Early evening", "smalle"], ["Night", "paradiso"]] };
const south = { title: "Trees, then noodles", stops: [["Morning", "black"], ["Before lunch", "loman"], ["Lunch", "otemba"], ["Afternoon", "laurier"], ["Evening", "dilet"]] };
const east = { title: "East, mostly to eat", stops: [["Morning", "five"], ["Lunch", "tigris"], ["If it rains", "kriterion", "rain"], ["Dinner", "sham"]] };
export const PLANS = [
  { id: "one", name: "One day", line: "You have a flight. Stay near the water and don’t try to see everything.", days: [canals] },
  { id: "weekend", name: "A weekend", line: "Enough time to get lost once and enjoy it.", days: [canals, south] },
  { id: "four", name: "Four days", line: "By the last day you will be ringing your bell at tourists.", days: [canals, south, east, { title: "Out of town", out: true }] },
];

export const STAY = [
  ["Jordaan", "smalle", "Small streets, small canals and most of my pins. You will hear bells, bicycles and people saying how nice it is."],
  ["West", "morgan", "Ten minutes from the canals, with more normal people in it. Morgan & Mees is here, and so is the ramen."],
  ["De Pijp", "dilet", "Wine, cafés and stairs. Pack a bag you can carry up a ladder."],
  ["East", "tigris", "Where I send people who come to eat. It is a little further out, and you have a bike now."],
];

export const OUT = [
  { scene: "tulips", name: "The tulip fields", when: "spring", line: "Near Lisse and Hillegom, southwest of the city. I have one field saved on my map, with the note “Tulip fields”. The fields themselves are free to look at. Stay on the path, because somebody is growing those." },
  { scene: "lakes", name: "Lakes, by bike", when: "summer", line: "My idea of a good weekend: take the bikes, ride from lake to lake, swim, and end up with friends in a house with a big table. Look at the Loosdrechtse Plassen and the river Vecht. Vinkeveen is the same idea a little further south." },
  { scene: "ferry", name: "Waterland", when: "autumn", line: "Put your bike on the free ferry behind Centraal and keep going north. In half an hour there are cows, dikes and very small villages, and no reason to turn round." },
  { scene: "swim", name: "A swim in town", when: "summer", line: "Sloterparkbad is an actual swimming pool, and I gave it four stars. If you prefer a lake, the Nieuwe Meer and the Ouderkerkerplas are on my list." },
  { scene: "lights", name: "Lights on the canals", when: "winter", line: "No train needed. The Light Festival hangs works over the water in the centre, and you can walk past all of it for nothing. By boat it costs money, and somebody else is steering." },
];

export const SKIP = [
  "The first restaurant next to the thing you came to see. I have written a lot of one-star reviews around the world, and they are mostly this.",
  "Any menu with photographs and a man outside who is pleased to see you.",
  "Doing the museums, the canals and the windmills in one day. Something has to be left for your next visit, or you won’t have one.",
];
