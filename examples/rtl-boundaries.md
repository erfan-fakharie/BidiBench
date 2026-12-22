# RTL boundary checks

Run from a clean checkout with Node 24. The extra CKEditor dependency is only for this example. The local CKEditor fixture uses the GPL build option.

```sh
npm ci
npm install --no-save --package-lock=false ckeditor5@49.3.2
npx playwright install chromium firefox webkit
node examples/rtl-boundaries.mjs
```

[Source](rtl-boundaries.mjs) · [Recorded output on Windows, Playwright 1.66.0](rtl-boundaries.jsonl)

Each line contains the engine, version, probe and observations. Compare traces with the same OS, engine and keyboard settings. These are diagnostic examples. The runner exits on execution errors and leaves interpretation of browser differences to the reader.

- **arabicSpace** records [text offset, collapsed Range x in CSS pixels] after inserting Arabic, pressing Space and inserting another letter. Null means no client rect. This is a plain contenteditable control for Simplenote. Range geometry is a proxy for caret position.
- **newline** records [selection start, end, direction] after each shortcut from offset 4 in a fresh textarea selection. Control shortcuts are platform dependent. This complements the W3C Editing discussion about crossing paragraph boundaries.
- **quillList** compares the default Quill 2.0.2 Snow direction class with an inline direction on the same list item. Each array contains direction, padding-inline-start, and the marker's left and right margins.
- **softBreak** uses CKEditor 49.3.2 with Arabic content. Each row gives the format, key, initial model offset and six subsequent offsets. Two animation frames separate key presses. Only bold formatting changes between runs.
