import { readFileSync, writeFileSync, copyFileSync, mkdirSync } from "node:fs";
const root = process.argv[2] || "results";
const out = process.argv[3] || "results";
mkdirSync(out, { recursive: true });
const runs = ["chromium", "firefox", "webkit"].map((engine) => {
  const file = engine + ".json";
  const run = JSON.parse(readFileSync(root + "/" + file));
  if (
    run.engine !== engine ||
    run.results.length !== 600 ||
    new Set(run.results.map((x) => x.editor + "-" + x.id)).size !== 600 ||
    run.results.some((x) => x.pass !== (x.expected === x.actual))
  )
    throw Error("Invalid " + file);
  if (root !== out) copyFileSync(root + "/" + file, out + "/" + file);
  console.log(
    engine,
    run.results.filter((x) => x.pass).length,
    run.results.filter((x) => x.actual === "").length,
  );
  return run;
});
if (out !== "docs")
  for (const file of [
    "index.html",
    "site.css",
    "site.js",
    "lab.js",
    "mark.svg",
  ])
    copyFileSync("docs/" + file, out + "/" + file);
writeFileSync(out + "/data.js", "const runs=" + JSON.stringify(runs) + ";");
