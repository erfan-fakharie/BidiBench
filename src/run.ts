import { build } from "esbuild";
import { chromium } from "playwright";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { cases } from "./cases.ts";

const editors = ["CodeMirror", "Tiptap", "Quill"];
const deps = JSON.parse(readFileSync("package-lock.json", "utf8")).packages;
const versions = ["codemirror", "@tiptap/core", "quill", "playwright"]
  .map((key) => key + " " + deps["node_modules/" + key].version)
  .join(" · ");
await build({
  entryPoints: ["src/fixture.ts"],
  bundle: true,
  globalName: "fixture",
  outdir: "dist",
});
mkdirSync("results", { recursive: true });
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL });
const env = [process.platform, "Chromium " + browser.version(), versions].join(
  " · ",
);
console.log(env);
const results: {
  editor: string;
  id: number;
  name: string;
  dir: string;
  steps: string[];
  expected: string;
  actual: string;
  pass: boolean;
}[] = [];
try {
  for (const editor of editors) {
    const page = await browser.newPage();
    page.setDefaultTimeout(5000);
    for (const [index, [name, dir, steps, expected]] of cases.entries()) {
      // Reset the JS realm, selection and undo history.
      await page.goto("about:blank");
      await page.setContent("<main></main>");
      await page.addStyleTag({ path: "dist/fixture.css" });
      await page.addStyleTag({
        content:
          "[contenteditable=true]{font:20px/2 sans-serif;min-height:120px}",
      });
      await page.addScriptTag({ path: "dist/fixture.js" });
      await page.evaluate(
        ([editor, dir]) => {
          const app = window as any;
          app.read = app.fixture.mount(editor, dir);
          const target = document.activeElement!;
          if (
            !target.matches("[contenteditable=true]") ||
            getComputedStyle(target).direction !== dir
          )
            throw Error("Invalid editor focus or direction: " + editor);
        },
        [editor, dir],
      );
      for (const step of steps) {
        if (step.startsWith("@")) await page.keyboard.press(step.slice(1));
        else await page.keyboard.insertText(step);
        await page.evaluate(
          () =>
            new Promise<void>((resolve) =>
              requestAnimationFrame(() => resolve()),
            ),
        );
      }
      const actual: string = await page.evaluate(() => (window as any).read());
      const pass = expected === actual;
      results.push({
        editor,
        id: index + 1,
        name,
        dir,
        steps,
        expected,
        actual,
        pass,
      });
      if (!pass) {
        console.log(editor, index + 1, name, JSON.stringify(actual));
        await page
          .locator("main")
          .screenshot({
            path: "results/" + editor + "-" + (index + 1) + ".png",
          });
      }
    }
    await page.close();
  }
} finally {
  await browser.close();
}
const score = editors
  .map(
    (e) =>
      e +
      " " +
      results.filter((r) => r.editor === e && r.pass).length +
      "/" +
      cases.length,
  )
  .join(" · ");
console.log(score);
writeFileSync(
  "results/report.json",
  JSON.stringify({ env, score, results }, null, 2),
);
const esc = (s: string) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const rows = cases.map(([name, dir, steps, expected], i) => {
  const cells = results
    .filter((r) => r.id === i + 1)
    .map((r) =>
      r.pass
        ? "<td>Pass</td>"
        : '<td class="diff"><a href="' +
          r.editor +
          "-" +
          r.id +
          '.png">Diff</a><pre dir="' +
          dir +
          '">' +
          esc(r.actual) +
          "</pre></td>",
    );
  return (
    "<tr><th>" +
    (i + 1) +
    ". " +
    esc(name) +
    " · " +
    dir +
    "<details><summary>Steps</summary><bdi>" +
    esc(JSON.stringify(steps)) +
    '</bdi></details></th><td><pre dir="' +
    dir +
    '">' +
    esc(expected) +
    "</pre></td>" +
    cells.join("") +
    "</tr>"
  );
});
writeFileSync(
  "results/index.html",
  `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>BidiBench report</title>
<style>body{margin:5%;font:16px/1.5 system-ui;color:#172541}table{width:100%;border-collapse:collapse}td,th{padding:12px;border-bottom:1px solid #dce5ef;text-align:left}td{color:#00634c}pre{font:17px sans-serif;text-align:start;color:#172541}thead{background:#172541;color:white;position:sticky;top:0}.diff{background:#fff1df}a{color:#903400}summary{cursor:pointer;color:#436287}details{font-size:14px;font-weight:400}</style>
<h1>BidiBench / فارسی + English</h1><p>${esc(env)}</p><h2>${score}</h2>
<p>Diff indicates a deviation from the test policy. Open a Diff for the captured editor.</p>
<table><thead><tr><th>Scenario</th><th>Expected</th>${editors.map((e) => "<th>" + e + "</th>").join("")}</tr></thead><tbody>${rows.join("")}</tbody></table>`,
);
if (process.argv.includes("--strict") && results.some((r) => !r.pass))
  process.exitCode = 1;
