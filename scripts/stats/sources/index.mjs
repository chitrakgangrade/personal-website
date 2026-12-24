// The six sources, in the order they run. Each has a name, an optional `daily` flag and read(ctx), which returns { asOf, values, evidence } or throws.
import garmin from "./garmin.mjs";
import workouts from "./workouts.mjs";
import notionDays from "./notion-days.mjs";
import books from "./books.mjs";
import trips from "./trips.mjs";
import github from "./github.mjs";

export default [garmin, workouts, notionDays, books, trips, github];
