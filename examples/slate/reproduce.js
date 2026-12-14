import { build } from "esbuild";
import { chromium, firefox, webkit } from "playwright";
import { testCase } from "bidibench";
import assert from "node:assert/strict";

const bundle = await build({
  entryPoints: ["editor.jsx"],
  bundle: true,
  write: false,
  define: { "process.env.NODE_ENV": '"production"' },
});
const output = [];
for (const engine of [chromium, firefox, webkit]) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage();
    let nativeText;
    for (const target of ["native", "Slate", "Slate with native ArrowLeft"]) {
      const adapter = {
        async reset(page, dir) {
          await page.goto("about:blank");
          await page.setContent(
            '<main dir="' +
              dir +
              '" style="width:480px;font:24px monospace"></main>',
          );
          await page.evaluate((enabled) => {
            window.nativeLeft = enabled;
          }, target === "Slate with native ArrowLeft");
          if (target !== "native")
            await page.addScriptTag({ content: bundle.outputFiles[0].text });
          else
            await page.evaluate(() => {
              const el = document.querySelector("main");
              el.contentEditable = "true";
              el.focus();
              window.readText = () => el.innerText;
            });
          await page.waitForFunction(
            () => document.activeElement?.isContentEditable,
          );
        },
        read: (page) => page.evaluate(() => window.readText()),
      };
      await adapter.reset(page, "rtl");
      await page.keyboard.type("abc");
      const trace = [];
      for (const key of ["initial", "ArrowRight", "ArrowLeft", "ArrowRight"]) {
        if (key !== "initial") await page.keyboard.press(key);
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(r)));
        assert.equal(await adapter.read(page), "abc");
        trace.push(
          await page.evaluate(() => {
            const selection = getSelection();
            const range = document.createRange();
            range.selectNodeContents(document.querySelector("main"));
            range.setEnd(selection.focusNode, selection.focusOffset);
            return range.toString().length;
          }),
        );
      }
      const mixed = await testCase(page, adapter, 20);
      assert.equal(mixed.actual.replace("|", ""), "ID سلامA");
      assert.ok(mixed.actual.includes("|"));
      if (target === "native") nativeText = mixed.actual;
      else
        assert.equal(
          mixed.actual,
          target === "Slate" ? "ID سلا|مA" : nativeText,
          engine.name() + " " + target,
        );
      output.push({
        engine: engine.name(),
        version: browser.version(),
        target,
        trace,
        marker: mixed.actual.indexOf("|"),
        actual: mixed.actual,
      });
    }
  } finally {
    await browser.close();
  }
}
console.log(JSON.stringify(output, null, 2));
