import { chromium, firefox, webkit } from "playwright";
import { testCase, cases } from "./index.ts";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
const deps = JSON.parse(readFileSync("package-lock.json", "utf8")).packages;
const versions = Object.fromEntries(
  [
    "codemirror",
    "@tiptap/core",
    "quill",
    "lexical",
    "slate",
    "slate-react",
    "monaco-editor",
    "playwright",
  ].map((k) => [k, deps["node_modules/" + k].version]),
);
const engines = { chromium, firefox, webkit };
const editors = ["CodeMirror", "Tiptap", "Quill", "Lexical", "Slate", "Monaco"];
const smoke = process.argv.includes("--smoke");
const out = smoke ? "results/smoke" : "results";
mkdirSync(out, { recursive: true });
const runs = [];
for (const [engine, browserType] of Object.entries(engines)) {
  if (process.env.ENGINE && process.env.ENGINE !== engine) continue;
  // Keep the Firefox textarea input bridge independent from other focused pages.
  const isolated =
    engine === "firefox" ? await browserType.launch() : undefined;
  const browser = await browserType.launch();
  try {
    const results = await Promise.all(
      editors.map(async (editor) => {
        const page = await (
          editor === "Monaco" && isolated ? isolated : browser
        ).newPage();
        page.setDefaultTimeout(20000);
        const url = new URL(
          "../dist/" + (editor === "Monaco" ? "monaco" : "fixture") + ".html",
          import.meta.url,
        ).href;
        const rows = [];
        let fault = "";
        page.on("pageerror", (err) => {
          fault = err.message;
        });
        for (const id of smoke ? [1, 2, 11, 20] : cases.map((_, i) => i + 1)) {
          fault = "";
          const row = await testCase(
            page,
            {
              async reset(page, dir) {
                await page.goto(url);
                await page.evaluate(
                  ([editor, dir]) => {
                    const app = window as any;
                    app.read = app.fixture.mount(editor, dir);
                  },
                  [editor, dir],
                );
                const input = page
                  .locator(
                    editor === "Monaco"
                      ? "textarea.inputarea"
                      : "[contenteditable=true]",
                  )
                  .first();
                await input.focus();
                await page.waitForFunction(() =>
                  document.activeElement?.matches(
                    "textarea,[contenteditable=true]",
                  ),
                );
                await page.evaluate(
                  () =>
                    new Promise<void>((r) => requestAnimationFrame(() => r())),
                );
              },
              read: (page) => page.evaluate(() => (window as any).read()),
            },
            id,
          ).catch((err) => {
            throw Error([editor, engine, id, err].join(" "));
          });
          if (fault) throw Error(editor + " " + id + " " + fault);
          rows.push({ ...row, editor, engine });
          if (!row.pass && rows.filter((x) => !x.pass).length <= 2)
            await page.locator("main").screenshot({
              path: out + "/" + engine + "-" + editor + "-" + id + ".png",
            });
        }
        await page.close();
        console.log(
          engine,
          editor,
          rows.filter((x) => x.pass).length,
          smoke ? rows.map((x) => x.actual) : "",
        );
        return rows;
      }),
    );
    const run = {
      engine,
      version: browser.version(),
      platform: process.platform,
      versions,
      results: results.flat(),
    };
    runs.push(run);
    writeFileSync(out + "/" + engine + ".json", JSON.stringify(run));
  } finally {
    await Promise.all([browser.close(), isolated?.close()]);
  }
}
if (!runs.length) throw Error("Unknown ENGINE");
if (
  process.argv.includes("--strict") &&
  runs.some((r) => r.results.some((x) => !x.pass))
)
  process.exitCode = 1;
