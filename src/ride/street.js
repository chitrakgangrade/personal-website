// What you hear on the ride. All of it is real: recordings of Dutch streets, markets, cafés and trams from the sound archive
// Geluid van Nederland, cut and levelled. Who made them is in public/site/ride-sounds/credits.txt, which the ride links to.
// The Dutch in `says` was written down by speech recognition and read through, but no Dutch speaker has checked it yet.

// Long sounds that run under the ride, and how many seconds each lasts.
export const BEDS = { city: 24, market: 28, stalls: 25, terrace: 26, cafe: 26, bar: 22, rain: 22 };
// Short ones, heard once in a while. `note` is shown when it is worth knowing what you hear.
export const MOMENTS = {
  gulls: { secs: 28, note: ["Meeuwen", "Fifty gulls, one piece of bread"] },
  gull: { secs: 13 },
  tram: { secs: 18 },
  trambell: { secs: 4.6 },
  light: { secs: 22, note: ["Rateltikker", "A traffic light, for people who can’t see it"] },
  church: { secs: 24, note: ["De Oude Kerk", "The oldest church in the city, telling the time"] },
  cat: { secs: 14, note: ["Een kat", "A cat from the canals. It has no comment"] },
  ferry: { secs: 4.6, note: ["De pont", "The free ferry. That bell means run"] },
};
// People talking. [seconds from the start, Dutch, English]
export const VOICES = {
  plants: { secs: 6.2, who: "A man selling plants, before the euro", says: [[0.6, "Twee voor drie gulden.", "Two for three guilders."], [2.3, "Ik wil naar huis. Ik wil gaan zwemmen.", "I want to go home. I want to go swimming."], [4.1, "Niemand?", "Nobody?"]] },
  watch: { secs: 18.3, who: "A man selling watches, before the euro", says: [[0.4, "Hier hebt u een horloge waar de hele plaat licht geeft.", "Here is a watch with a dial that lights up."], [4.6, "Wanneer u ’s avonds uw krant zit te lezen, draait u het licht uit.", "When you read your paper at night, you turn off the light."], [7.6, "Bij het schijnsel van uw horloge leest u uw krantje.", "You read it by the glow of your watch."], [11.6, "Spaart u elke avond minstens vijf gulden licht.", "Saves you at least five guilders of light a night."], [13.9, "Nou ja, vijf gulden is overdreven.", "Well, five guilders is exaggerated."]] },
  stingy: { secs: 15.8, who: "A man selling watches, the day before Father’s Day", says: [[0.5, "Vanmorgen heb ik meer dameshorloges verkocht dan herenhorloges.", "This morning I sold more ladies’ watches than men’s."], [3.4, "Terwijl het morgen Vaderdag is.", "And tomorrow is Father’s Day."], [5.2, "Met Moederdag was het andersom.", "On Mother’s Day it was the other way round."], [6.5, "Toen hadden we meer horloges dan moeders.", "We had more watches than mothers."], [10.6, "Mannen zijn over het algemeen erg gierig.", "Men are, generally, very stingy."], [13.1, "Kopen niet voor die vrouwen. Voor zichzelf.", "They don’t buy for the women. For themselves."]] },
  auction: { secs: 18, who: "A man selling watches, before the euro", says: [[1.3, "Twintig gulden. Zeventien vijftig.", "Twenty guilders. Seventeen fifty."], [4.2, "Vijftien gulden. Veertien. Dertien.", "Fifteen. Fourteen. Thirteen."], [8.3, "Twaalf. Elf.", "Twelve. Eleven."], [9.4, "Voor één persoon: tien gulden.", "For one person: ten guilders."], [13.9, "Ja, niet allemaal tegelijk!", "All right, not all at once!"]] },
  icecream: { secs: 18, who: "An Amsterdam tram driver and a passenger, arguing about an ice cream", says: [[4.5, "De mensen gaan klagen over mijn optreden.", "People are going to complain about the way I behave."]] },
};

// The tourists in the bike lane. The shouts were made with Chatterbox, an open speech model: no real person says these.
export const SHOUTS = { opzij: { secs: 2.5, nl: "Opzij, opzij, opzij!", en: "Out of the way, out of the way, out of the way!" }, fietspad: { secs: 2.1, nl: "Hé! Dit is een fietspad!", en: "Hey! This is a bike path!" }, doppen: { secs: 3.8, nl: "Hé! Kijk uit je doppen!", en: "Hey! Use your eyes!" }, kant: { secs: 2.1, nl: "Aan de kant! Aan de kant!", en: "Move over! Move over!" }, midden: { secs: 3.5, nl: "Ja hoor, midden op het fietspad!", en: "Oh sure, in the middle of the bike path!" } };
export const TOURISTS = { cheese: { secs: 2.1, says: "One more! Everybody say cheese!" }, omg: { secs: 2.1, says: "Oh my God! Sorry! Sorry!" }, road: { secs: 3, says: "Wait, this is a road?" } };
export const CLICK = "click";

// What belongs to each stop: what runs under it, one moment, and who is talking there.
export const STOPS = {
  sense: { bed: "cafe" }, black: { bed: "cafe" }, five: { bed: "cafe" }, kriterion: { bed: "cafe" },
  noordermarkt: { bed: "market", says: ["plants", "watch"] }, cuyp: { bed: "market", says: ["stingy", "auction"] }, tigris: { bed: "stalls", says: ["auction", "plants"] },
  heren: { bed: "city", moment: "gulls" }, begijnhof: { bed: "city", moment: "cat" }, tusch: { bed: "city", moment: "trambell" }, rijks: { bed: "city", moment: "gull" }, vondel: { bed: "city", moment: "gull" }, loman: { bed: "city" },
  madras: { bed: "city", says: ["icecream"] }, otemba: { bed: "city", says: ["icecream"] }, sham: { bed: "terrace", says: ["icecream"] },
  smalle: { bed: "terrace", moment: "church" }, gooyer: { bed: "terrace", moment: "gulls" }, nemo: { bed: "city", moment: "ferry" }, magere: { bed: "city", moment: "church" },
  paradiso: { bed: "bar" }, dilet: { bed: "bar" },
};
// Between the stops: a tram when there are rails, and the ticking light now and then.
export const onTheWay = ({ rail = 99, water = 99 } = {}) => [...(rail < 45 ? ["tram", "trambell", "light"] : []), ...(water < 30 ? ["gull"] : [])];
// The next voice at a stop that hasn't been heard yet on this visit. When all have been heard, it starts again.
export const nextVoice = (id, heard) => { const l = STOPS[id]?.says ?? []; if (!l.length) return null; const fresh = l.find((v) => !heard.has(v)); if (fresh) return fresh; for (const v of l) heard.delete(v); return l[0]; };
