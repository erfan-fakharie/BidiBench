import { build } from "esbuild";
import { chromium, firefox, webkit } from "playwright";

const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
import {Editor} from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
const editor=new Editor({
 element:document.querySelector("main"),
 extensions:[StarterKit],
 textDirection:"auto",
 content:"<ul><li><p>Hello</p></li><li><p>سلام دنیا</p></li><li><p>۱۲۳ سلام</p></li></ul>"
});
document.querySelector("aside").innerHTML=editor.getHTML();
`,
  },
  write: false,
  bundle: true,
});
for (const engine of [chromium, firefox, webkit]) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage();
    await page.setContent("<main></main><aside></aside>");
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    const directions = await page.evaluate(() =>
      Array.from(document.querySelectorAll("li"), (li) =>
        [
          getComputedStyle(li).direction,
          getComputedStyle(li.querySelector("p")).direction,
        ].join("/"),
      ),
    );
    if (directions.length !== 6) throw Error("Missing list items");
    console.log(engine.name(), browser.version(), {
      live: directions.slice(0, 3),
      exported: directions.slice(3),
    });
  } finally {
    await browser.close();
  }
}
