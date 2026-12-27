// Nightly job: rebuilds the numbers in src/data/life.json and src/data/shipped.json from their sources.
// Run: node scripts/stats-update.mjs [--dry-run] [--today 2027-01-01] [--accept-lower garmin,github|all]
//      node scripts/stats-update.mjs --check-files     (stops if anything besides the two data files changed)
// Exit 0: done. Exit 1: written, but a source has been stuck two days or a total went down (the job ends red). Exit 2: a check failed, nothing written.
// The log names sources and pass or fail only, never numbers: this repo's run logs are public.
import { readFile, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { CheckError, format, todayIn } from "./stats/util.mjs";
import { ALLOWED_FILES, checkChangedFiles } from "./stats/checks.mjs";
import { runStats } from "./stats/run.mjs";
import sources from "./stats/sources/index.mjs";

const root = new URL("../", import.meta.url);
const read = async (p) => JSON.parse(await readFile(new URL(p, root), "utf8"));
const arg = (name) => { const i = process.argv.indexOf(name); return i < 0 ? undefined : process.argv[i + 1]; };

async function main() {
  if (process.argv.includes("--check-files")) {
    checkChangedFiles(execFileSync("git", ["status", "--porcelain"], { encoding: "utf8" }).split("\n").filter(Boolean));
    return 0;
  }
  const today = arg("--today") ?? todayIn();
  const [lifeFile, shippedFile] = ALLOWED_FILES;
  const old = { life: await readFile(new URL(lifeFile, root), "utf8"), shipped: await readFile(new URL(shippedFile, root), "utf8") };
  const out = await runStats({
    life: JSON.parse(old.life), shipped: JSON.parse(old.shipped), config: await read("scripts/stats-config.json"), sources,
    env: process.env, fetchFn: fetch, today, acceptLower: (arg("--accept-lower") ?? "").split(",").filter(Boolean), log: console.log,
  });
  const next = { life: format(out.life) + "\n", shipped: format(out.shipped) + "\n" };
  const changed = [["life", lifeFile], ["shipped", shippedFile]].filter(([k]) => next[k] !== old[k]).map(([, f]) => f);
  console.log(changed.length ? `Changed: ${changed.join(", ")}` : "No change.");
  if (!process.argv.includes("--dry-run")) {
    if (next.life !== old.life) await writeFile(new URL(lifeFile, root), next.life);
    if (next.shipped !== old.shipped) await writeFile(new URL(shippedFile, root), next.shipped);
  }
  if (out.held) console.log("A total went down, so that source was held. Run again with accept_lower if I corrected something.");
  if (out.stuck) console.log("A source has not been read for two days.");
  return out.red ? 1 : 0;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().then((c) => process.exit(c), (e) => {
    console.error(e instanceof CheckError ? `Check failed. Nothing written. ${e.message}` : "The run stopped. Nothing written.");
    process.exit(2);
  });
}
