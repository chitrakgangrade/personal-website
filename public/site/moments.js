// What I am probably doing, guessed from the clock in Amsterdam and nothing else.
// {time} becomes 02:10 and {day} becomes Tuesday. Every line stays under about 90 characters so the page does not jump.
const MOMENTS = {
  sleep: { face: "read", lines: [
    "It’s {time} in Amsterdam, so I’m probably asleep. If I’m not, one of my programs is broken.",
    "It’s {time} in Amsterdam. I’m asleep, and the to-do list is waiting politely.",
    "It’s {time} in Amsterdam, so I’m probably asleep. Please leave a message after the dream.",
    "It’s {time} in Amsterdam. I’m asleep. Whatever you’re about to email me can wait.",
    "It’s {time} in Amsterdam, so I’m probably asleep and dreaming of an empty inbox.",
  ] },
  lying: { face: "read", lines: [
    "It’s {time} in Amsterdam. I’m asleep, or lying very still and redesigning this website.",
    "It’s {time} in Amsterdam, so I’m probably asleep. Or composing a reply to something from 2019.",
    "It’s {time} in Amsterdam. I’m either asleep or negotiating with a pillow.",
    "It’s {time} in Amsterdam, so I’m probably asleep, with one eye on the alarm.",
  ] },
  dawn: { face: "read", lines: [
    "It’s {time} in Amsterdam. I’m awake in the legal sense.",
    "It’s {time} in Amsterdam, so I’m probably daydreaming about coffee. Or the second coffee.",
    "It’s {time} in Amsterdam. The body is up. The rest is still loading.",
    "It’s {time} in Amsterdam, so I’m probably staring at the kettle, as if that helps.",
    "It’s {time} in Amsterdam. I’m daydreaming in the shower, which is where my best ideas die.",
  ] },
  morning: { face: "work", lines: [
    "It’s {day} morning in Amsterdam, so I’m probably in a meeting about whether something is one thing or four.",
    "It’s {day} morning in Amsterdam, so I’m probably saying “let’s take that offline”.",
    "It’s {day} morning in Amsterdam, so I’m probably moving a box on a roadmap one square to the right.",
    "It’s {day} morning in Amsterdam, so I’m probably nodding at a slide with a lot of arrows.",
    "It’s {day} morning in Amsterdam, so I’m probably replying “makes sense” to something that didn’t.",
  ] },
  lunch: { face: "work", lines: [
    "It’s lunchtime in Amsterdam. The Dutch are having a sandwich. I’m looking for something with a sauce.",
    "It’s lunchtime in Amsterdam, so I’m probably choosing between a sandwich and a different sandwich.",
    "It’s lunchtime in Amsterdam. I’m probably eating at my desk and calling it a break.",
    "It’s lunchtime in Amsterdam, so I’m probably asking what everyone else is having.",
  ] },
  after: { face: "work", lines: [
    "It’s {time} in Amsterdam, so I’m probably looking out of the window. It counts as strategy.",
    "It’s {time} in Amsterdam, so I’m probably on my third call that could have been a note.",
    "It’s {time} in Amsterdam, so I’m probably fighting the after-lunch slump with a stretch and a sigh.",
    "It’s {time} in Amsterdam, so I’m probably typing “quick question” and meaning a long one.",
    "It’s {day} afternoon in Amsterdam, so I’m probably refreshing my inbox for no reason.",
  ] },
  evening: { face: "make", lines: [
    "It’s {day} evening in Amsterdam, so I’m probably building something, or asking an AI why it broke.",
    "It’s {day} evening in Amsterdam, so I’m probably working on a side project. There are a few.",
    "It’s {day} evening in Amsterdam, so I’m probably automating something I do twice a year.",
    "It’s {day} evening in Amsterdam, so I’m probably fixing a small thing and breaking a bigger one.",
    "It’s {day} evening in Amsterdam, so I’m probably tinkering with a side project, as one does.",
  ] },
  weekend: { face: "walk", lines: [
    "It’s {day} in Amsterdam, so I’m probably out for a walk, looking for a hill. There isn’t one.",
    "It’s {day} in Amsterdam, so I’m probably out for a walk and pretending it’s a plan.",
    "It’s {day} in Amsterdam, so I’m probably out for a walk, with a podcast I’ll half remember.",
    "It’s {day} in Amsterdam, so I’m probably out for a walk, avoiding a cyclist.",
    "It’s {day} in Amsterdam, so I’m probably out for a walk. The canals aren’t going to look at themselves.",
  ] },
  weekendNight: { face: "walk", lines: [
    "It’s {day} evening in Amsterdam, so I’m probably out for a walk, then a snack, then a nap.",
    "It’s {day} evening in Amsterdam, so I’m probably back from a walk and deciding about dinner.",
    "It’s {day} evening in Amsterdam, so I’m probably on the sofa, pretending to choose a film.",
    "It’s {day} evening in Amsterdam, so I’m probably out for a walk, slower than this morning.",
  ] },
  night: { face: "read", lines: [
    "It’s late in Amsterdam, so I’m probably reading. Same page, third attempt.",
    "It’s late in Amsterdam, so I’m probably reading. Just one more chapter, again.",
    "It’s late in Amsterdam, so I’m probably reading, and buying another book I’ll read later.",
    "It’s late in Amsterdam, so I’m probably reading with a bookmark that fell out an hour ago.",
    "It’s late in Amsterdam, so I’m probably reading. The to-read pile is winning.",
  ] },
  // Rare ones, picked over the ordinary moment.
  friday: { face: "work", lines: [
    "It’s Friday, {time} in Amsterdam. I’m probably writing “let’s pick this up on Monday”.",
    "It’s Friday, {time} in Amsterdam. I’m probably closing sixteen tabs, and keeping one.",
    "It’s Friday, {time} in Amsterdam. I’m probably calling it a week, with some optimism.",
  ] },
  sunday: { face: "walk", lines: [
    "It’s Sunday evening in Amsterdam. I’m probably planning a relaxed week in some detail.",
    "It’s Sunday evening in Amsterdam. I’m probably looking at Monday from a safe distance.",
    "It’s Sunday evening in Amsterdam. I’m probably ironing a shirt and my expectations.",
  ] },
  newYear: { face: "walk", lines: [
    "It’s 1 January in Amsterdam, so I’m probably recovering. Resolutions start tomorrow.",
    "It’s 1 January in Amsterdam. I’m probably out for a walk, to digest the year and the oliebollen.",
    "It’s 1 January in Amsterdam, so I’m probably making a list I’ll read in February.",
  ] },
  clocks: { face: "read", lines: [
    "It’s {time} in Amsterdam, and the clocks are changing tonight. I’m probably asleep, or an hour confused.",
    "It’s {time} in Amsterdam, on the night the clocks change. I’m probably asleep and still on time.",
    "It’s {time} in Amsterdam, the night the clocks change. I’m probably asleep, and wrong by an hour.",
  ] },
};

// p is the Amsterdam wall clock: { y, mo, d, h, m, dow } with dow 0 for Sunday.
const momentOf = (p) => {
  const { h, dow, mo, d } = p, weekend = dow === 0 || dow === 6;
  const lastSunday = dow === 0 && (mo === 3 || mo === 10) && d + 7 > 31; // clocks change on the last Sunday of March and October
  if (mo === 1 && d === 1 && h >= 8 && h < 22) return "newYear"; // the small hours stay asleep, whatever the date
  if (lastSunday && h < 6) return "clocks";
  if (dow === 6 && (mo === 3 || mo === 10) && d + 8 > 31 && h >= 22) return "clocks"; // Saturday night, the night before
  if (h < 4) return "sleep";
  if (h < 6) return "lying";
  if (h < 8) return "dawn";
  if (h >= 22) return "night";
  if (weekend) return dow === 0 && h >= 18 ? "sunday" : h >= 18 ? "weekendNight" : "weekend";
  if (dow === 5 && h === 17) return "friday";
  if (h < 12) return "morning";
  if (h < 14) return "lunch";
  if (h < 18) return "after";
  return "evening";
};

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const momentLine = (p, i) => {
  const lines = MOMENTS[momentOf(p)].lines, two = (n) => String(n).padStart(2, "0");
  return lines[i % lines.length].replace("{time}", `${two(p.h)}:${two(p.m)}`).replace("{day}", DAY_NAMES[p.dow]);
};
