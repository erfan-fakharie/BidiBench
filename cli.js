#!/usr/bin/env node
import { parseArgs } from "node:util";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium, firefox, webkit } from "playwright";
import { testCase, cases, groups } from "./dist/index.js";
import { compare } from "./compare.js";

const { values: v } = parseArgs({
  options: {
    url: { type: "string" },
    selector: { type: "string" },
    engine: { type: "string", default: "chromium" },
    group: { type: "string" },
    case: { type: "string" },
    out: { type: "string", default: "bidibench-results" },
    baseline: { type: "string" },
    strict: { type: "boolean" },
    "list-cases": { type: "boolean" },
    help: { type: "boolean" },
  },
});
if (v.help) {
  console.log(
    "bidibench [--url URL --selector CSS] [--engine chromium|firefox|webkit|all] [--case 20 | --group " +
      groups.join("|") +
      "] [--baseline report.json] [--strict] [--out DIR]\nDefault target is a temporary textarea. Use isolated test fixtures only.\nList scenarios without launching a browser: bidibench --list-cases [--case ID | --group GROUP]",
  );
  process.exit(0);
}
if (Boolean(v.url) !== Boolean(v.selector))
  throw Error("Provide --url and --selector together");
if (v.url && !["http:", "https:", "file:"].includes(new URL(v.url).protocol))
  throw Error("Use an HTTP(S) or file URL");
const engines = Object.entries({ chromium, firefox, webkit }).filter(
  ([k]) => v.engine === "all" || v.engine === k,
);
const selectedCases = cases
  .map(([name, direction], index) => ({
    id: index + 1,
    name,
    direction,
    group: groups[Math.floor(index / 20)],
  }))
  .filter(
    ({ id, group }) =>
      (!v.case || Number(v.case) === id) && (!v.group || v.group === group),
  );
if (!selectedCases.length || !engines.length || (v.case && v.group))
  throw Error("Invalid run selection. See --help");

if (v["list-cases"]) {
  for (const { id, group, direction, name } of selectedCases) {
    console.log(`#${id} [${group}, ${direction}] ${name}`);
  }
  process.exit(0);
}
const previous = v.baseline
  ? JSON.parse(readFileSync(v.baseline, "utf8"))
  : null;
const report = {
  schema: 1,
  platform: process.platform,
  target: v.selector || "built-in textarea",
  versions: {},
  results: [],
};
mkdirSync(v.out, { recursive: true });
for (const [engine, type] of engines) {
  const browser = await type.launch();
  try {
    report.versions[engine] = browser.version();
    const page = await browser.newPage();
    page.setDefaultTimeout(10000);
    const field = page.locator(v.selector || "textarea");
    for (const { id } of selectedCases) {
      const result = await testCase(
        page,
        {
          async reset(page, dir) {
            if (v.url) await page.goto(v.url);
            else await page.setContent("<textarea></textarea>");
            await field.waitFor();
            await field.evaluate((el, dir) => {
              if (!(el instanceof HTMLTextAreaElement || el.isContentEditable))
                throw Error("Expected textarea or contenteditable");
              if ((el.value ?? el.innerText).trim())
                throw Error("Use an empty fixture");
              el.dir = dir;
              el.focus();
              if (document.activeElement !== el) throw Error("Focus failed");
            }, dir);
          },
          read: () => field.evaluate((el) => el.value ?? el.innerText),
        },
        id,
      );
      report.results.push({ ...result, engine });
      if (!result.pass)
        await field.screenshot({
          path: join(v.out, engine + "-" + id + ".png"),
        });
    }
  } finally {
    await browser.close();
  }
}
const delta = compare(previous, report);
const total = report.results.length;
const diff = report.results.filter((x) => !x.pass);
const text = [
  "# BidiBench",
  "",
  total - diff.length + " / " + total + " matched",
  previous
    ? delta.regressions.length +
      " regressions · " +
      delta.fixes.length +
      " fixes · " +
      delta.changed.length +
      " changed differences"
    : "No baseline supplied",
  "",
  "| Engine | Case | Status |",
  "|---|---|---|",
  ...diff.map(
    (r) =>
      "| " +
      r.engine +
      " | #" +
      r.id +
      " " +
      r.name +
      " | " +
      (delta.regressions.includes(r.engine + ":" + r.id)
        ? "Regression"
        : "Difference") +
      " |",
  ),
].join("\n");
writeFileSync(
  join(v.out, "report.json"),
  JSON.stringify({ ...report, delta }, null, 2),
);
writeFileSync(join(v.out, "summary.md"), text + "\n");
console.log(text);
if (delta.regressions.length || (v.strict && diff.length)) process.exitCode = 1;
