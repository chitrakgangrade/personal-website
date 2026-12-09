// Dates in frontmatter are plain days, so always read them as UTC. Otherwise
// a build machine west of Greenwich publishes everything a day early.
const format = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" });
  return (date: Date) => formatter.format(date);
};

export const formatDate = format({ day: "numeric", month: "long", year: "numeric" });
export const formatMonth = format({ month: "long", year: "numeric" });
