# BidiBench

What happens when you press **← twice** at the end of `ID سلامA`?

BidiBench replays 20 Persian–English editing scenarios in three web editors. It reads each editor's document model after the last operation, so a misplaced insertion can be reproduced without guessing the caret position from a screenshot.

[فارسی](README.fa.md) · [Test cases](src/cases.ts) · [Recorded results](evidence/windows-chrome/report.json)

## Windows baseline

Chrome 158.0.8127.108 on Windows, Playwright 1.66.0. Two consecutive runs produced identical JSON.

| Editor | Matches | Scenario 20 marker offset¹ |
| --- | ---: | ---: |
| [CodeMirror 6.0.2](https://github.com/codemirror/basic-setup) | 20/20 | 4 |
| [Tiptap 3.35.2](https://github.com/ueberdosis/tiptap) | 19/20 | [6](evidence/windows-chrome/Tiptap-20.png) |
| [Quill 2.0.3](https://github.com/slab/quill) | 19/20 | [6](evidence/windows-chrome/Quill-20.png) |

¹ Zero-based UTF-16 offset in the logical string. In an LTR paragraph, insert `ID سلامA`, press ArrowLeft twice and insert a vertical bar. Under the suite's visual movement policy, the first step moves past A and the next past the visually rightmost Persian letter. The marker then follows س in storage order. The other observed result places it before م. Both are recorded as observations. Browser defaults and editor navigation policies can differ.

## Run locally

Use Node.js 24 and npm on Windows or Linux.

```sh
npm ci
npx playwright install chromium --only-shell
npm run check
npm test
```

Open **results/index.html** to inspect steps, expected strings and differences. The JSON file records all outcomes. Only screenshots linked from the current report belong to that run. To use installed Chrome, set the environment variable `BROWSER_CHANNEL=chrome`.

By default a completed comparison exits successfully even with differences. Run `npm test -- --strict` to fail on any difference. Setup and runtime errors always fail.

## Scope

- Every case starts in an empty editor with explicit paragraph direction and a focus check.
- Text uses Playwright insertText. Navigation, deletion, selection and history use keyboard shortcuts. Selection and caret position are inferred through edits.
- The checks cover mixed punctuation, digits, ZWNJ, emoji deletion, paragraphs and editing commands. They do not measure glyph quality, native IME composition, clipboard behavior or accessibility.
- Scores describe these fixtures only. Avoid ranking general RTL support from a single browser or reporting an upstream bug without a minimal reproduction.

## Contribute

Add a small case in [cases.ts](src/cases.ts) with a name, direction, steps and expected logical string. Prefix key commands with @. Explain any visual-order assumption and attach the browser version and actual string. Run the suite twice and include unexpected differences in your PR. Use synthetic text only.

MIT licensed.
