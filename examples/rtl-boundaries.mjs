// From the repo root after npm ci and Playwright browser installation:
// npm install --no-save --package-lock=false ckeditor5@49.3.2
// node examples/rtl-boundaries.mjs
import { chromium, firefox, webkit } from "playwright";
import { resolve } from "node:path";

async function arabicSpace(page) {
  const traces = [];
  for (const dir of ["ltr", "rtl", "auto"]) {
    await page.setContent(
      `<div contenteditable dir="${dir}" style="white-space:pre-wrap;width:400px;font:24px Arial"></div>`,
    );
    await page.locator("div").focus();
    await page.keyboard.insertText("ما هو لوريم ايبسوم");
    const positions = [];
    for (const step of ["initial", "space", "letter"]) {
      if (step === "space") await page.keyboard.press("Space");
      if (step === "letter") await page.keyboard.insertText("ب");
      positions.push(
        await page.evaluate(() => {
          const range = getSelection().getRangeAt(0);
          const rect = range.getClientRects()[0];
          return [range.startOffset, rect ? Math.round(rect.left) : null];
        }),
      );
    }
    traces.push({ dir, positions });
  }
  return traces;
}

async function newline(page) {
  await page.setContent('<textarea dir="ltr"></textarea>');
  const field = page.locator("textarea");
  const results = [];
  for (const value of ["abc\ndef", "abc\nשלום"]) {
    await field.fill(value);
    for (const key of ["Control+ArrowLeft", "Control+Shift+ArrowLeft"]) {
      await field.evaluate((el) => el.setSelectionRange(4, 4));
      await page.keyboard.press(key);
      results.push([
        value,
        key,
        await field.evaluate((el) => [
          el.selectionStart,
          el.selectionEnd,
          el.selectionDirection,
        ]),
      ]);
    }
  }
  return results;
}

async function quillList(page) {
  await page.setContent('<div id="editor"></div>');
  await page.addStyleTag({ path: "node_modules/quill/dist/quill.snow.css" });
  await page.addScriptTag({ path: "node_modules/quill/dist/quill.js" });
  return page.evaluate(() => {
    const editor = new Quill("#editor", {
      theme: "snow",
      modules: { toolbar: false },
    });
    editor.setText("مرحبا\nسلام\n");
    editor.formatLine(0, 1, "list", "ordered");
    editor.formatLine(6, 1, "list", "bullet");
    editor.formatLine(0, editor.getLength(), {
      direction: "rtl",
      align: "right",
    });
    return [...editor.root.querySelectorAll("li")].map((li) => {
      const measure = () => {
        const style = getComputedStyle(li);
        const marker = getComputedStyle(li.querySelector(".ql-ui"), "::before");
        return [
          style.direction,
          style.paddingInlineStart,
          marker.marginLeft,
          marker.marginRight,
        ];
      };
      const classes = measure();
      li.classList.remove("ql-direction-rtl");
      li.style.direction = "rtl";
      return { type: li.dataset.list, classes, inline: measure() };
    });
  });
}

async function softBreak(page) {
  const dir = resolve(process.argv[2] || "node_modules/ckeditor5/dist/browser");
  await page.setContent('<div id="editor"></div>');
  await page.addStyleTag({ path: resolve(dir, "ckeditor5.css") });
  await page.addScriptTag({ path: resolve(dir, "ckeditor5.umd.js") });
  await page.evaluate(async () => {
    const { ClassicEditor, Essentials, Paragraph, Bold, List } = CKEDITOR;
    window.editor = await ClassicEditor.create(
      document.querySelector("#editor"),
      {
        licenseKey: "GPL",
        plugins: [Essentials, Paragraph, Bold, List],
        language: { content: "ar" },
        toolbar: [],
      },
    );
  });
  const result = [];
  for (const bold of [false, true]) {
    const key = "ArrowRight";
    const data = await page.evaluate((bold) => {
      const editor = window.editor;
      editor.setData(
        bold
          ? "<ul><li>قبل<br><strong>بعد</strong></li></ul>"
          : "<ul><li>قبل<br>بعد</li></ul>",
      );
      editor.editing.view.focus();
      const block = editor.model.document.getRoot().getChild(0);
      editor.model.change((writer) => writer.setSelection(block, "end"));
      return editor.getData();
    }, bold);
    if (!data.includes("<br") || bold !== data.includes("<strong>"))
      throw Error(data);
    const settle = () =>
      page.evaluate(
        () =>
          new Promise((done) =>
            requestAnimationFrame(() => requestAnimationFrame(() => done())),
          ),
      );
    await settle();
    const offsets = [
      await page.evaluate(
        () => window.editor.model.document.selection.focus.offset,
      ),
    ];
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press(key);
      await settle();
      offsets.push(
        await page.evaluate(
          () => window.editor.model.document.selection.focus.offset,
        ),
      );
    }
    result.push([bold ? "bold" : "plain", key, offsets]);
  }
  return result;
}

for (const engine of [chromium, firefox, webkit]) {
  const browser = await engine.launch();
  try {
    for (const test of [arabicSpace, newline, quillList, softBreak]) {
      const page = await browser.newPage();
      try {
        console.log(
          JSON.stringify([
            engine.name(),
            browser.version(),
            test.name,
            await test(page),
          ]),
        );
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
}
