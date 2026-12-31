// What the people on the street say, in Dutch, with the English under it. Nobody who speaks Dutch has checked these yet.
// The browser's own Dutch voice says them (if it has one). The caption is always shown, so the page also works without sound.
export const LINES = {
  // Somebody is in the bike's way
  warn: [["Pas op!", "Watch out!"], ["Mag ik er even langs?", "May I get past?"], ["Sorry, hoor!", "Sorry!"]],
  // Somebody you pass, by the time of day
  morning: [["Goedemorgen!", "Good morning!"], ["Hoi!", "Hi!"], ["Mooie fiets!", "Nice bike!"]],
  afternoon: [["Goedemiddag!", "Good afternoon!"], ["Hoi!", "Hi!"], ["Mooie fiets!", "Nice bike!"], ["Gezellig!", "Lovely!"]],
  evening: [["Goedenavond!", "Good evening!"], ["Hoi!", "Hi!"], ["Gezellig!", "Lovely!"]],
  night: [["Goedenavond!", "Good evening!"], ["Doei!", "Bye!"]],
  // The weather, when it is worth a word
  sun: [["Lekker weertje, hè?", "Nice weather, eh?"]],
  rain: [["Wat een regen!", "What rain!"]],
  snow: [["Wat koud!", "So cold!"]],
  fog: [["Wat een mist!", "What fog!"]],
};

// Which part of the day a stop's label belongs to ("Early evening", "After dark", "Lunch" ...).
export const partOfDay = (label = "") => /dark|night/i.test(label) ? "night" : /evening|dinner/i.test(label) ? "evening" : /lunch|afternoon|hungry/i.test(label) ? "afternoon" : "morning";

// Pick a line: a warning when somebody is in the way, otherwise a greeting or a word about the weather. `r` is a random number from 0 up to 1.
export const lineFor = ({ warn = false, sky = "sun", label = "" }, r = Math.random) => {
  const pool = warn ? LINES.warn : [...LINES[partOfDay(label)], ...(LINES[sky === "spring" ? "sun" : sky] ?? [])];
  return pool[Math.min(pool.length - 1, Math.floor(r() * pool.length))];
};
