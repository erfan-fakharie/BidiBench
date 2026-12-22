// Run from the repository root with node examples/rtl-controls.mjs.
// Native controls only. Use these traces alongside an editor run on the same OS.
import { chromium, firefox, webkit } from "playwright";

async function selectionTrace(page, offset, keys) {
  await page.evaluate((start) => {
    const field = document.querySelector("[contenteditable]");
    field.focus();
    getSelection().collapse(field.firstChild, start);
  }, offset);
  const trace = [];
  for (const key of keys) {
    await page.keyboard.press("Shift+Arrow" + key);
    trace.push(await page.evaluate(() => {
      const selection = getSelection();
      return {
        anchor: selection.anchorOffset,
        focus: selection.focusOffset,
        text: selection.toString(),
      };
    }));
  }
  return trace;
}

async function directionTrace(page) {
  const field = page.locator("textarea");
  await field.focus();
  const trace = [];
  for (const fragment of ["123 ", "ש", "לום", null, "123 ", "A"]) {
    if (fragment === null) {
      await field.selectText();
      await page.keyboard.press("Backspace");
    } else {
      await page.keyboard.insertText(fragment);
    }
    trace.push(await field.evaluate((el) => ({
      value: el.value,
      direction: getComputedStyle(el).direction,
      offset: el.selectionStart,
    })));
  }
  return trace;
}

for (const engine of [chromium, firefox, webkit]) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(
      '<div contenteditable="true" dir="rtl">שלום</div><textarea dir="auto"></textarea>',
    );
    const traces = [];
    for (const offset of [1, 3]) {
      for (const keys of [["Left", "Right"], ["Right", "Left"]]) {
        traces.push({offset, keys, steps: await selectionTrace(page, offset, keys)});
      }
    }
    console.log(JSON.stringify({
      engine: engine.name(),
      version: browser.version(),
      platform: process.platform,
      traces,
      typing: await directionTrace(page),
    }));
  } finally {
    await browser.close();
  }
}
