<img src="docs/mark.svg" width="64" alt="BidiBench logo">

# BidiBench

[![npm version](https://img.shields.io/npm/v/bidibench)](https://www.npmjs.com/package/bidibench)
[![Public interface](https://github.com/erfan-fakharie/BidiBench/actions/workflows/cli.yml/badge.svg)](https://github.com/erfan-fakharie/BidiBench/actions/workflows/cli.yml)
[![GitHub Marketplace](https://img.shields.io/badge/Marketplace-BidiBench-086650)](https://github.com/marketplace/actions/bidibench-regression-check)

Run 100 bidirectional editing scenarios against your web editor and catch regressions in CI.

What happens when you press **← twice** at the end of `ID سلامA`?

Compare Persian, Arabic, Hebrew and English editing across CodeMirror, Tiptap, Quill, Lexical, Slate and Monaco. Inspect the logical text stored after each sequence.

[Interactive results](https://erfan-fakharie.github.io/BidiBench/) · [فارسی](README.fa.md) · [Test cases](src/cases.ts) · [CI](https://github.com/erfan-fakharie/BidiBench/actions)

## Try one case in a minute

[Open case 20 without installing anything](https://erfan-fakharie.github.io/BidiBench/?case=20#lab). Click after the final A, press Left twice, then type a vertical bar (|). Expand **Expected text and Unicode** to compare the result. Use **Copy case link** to share a fresh sample or **Report a difference** to draft a GitHub issue. The lab uses a native textarea. The recorded editor results are separate.

To run the same case from the command line:

```sh
npm install -D bidibench playwright
npx playwright install chromium
npx bidibench --case 20
```

Open `bidibench-results/report.json` to see the inserted marker. Across 18 combinations of editors and browser engines, the marker landed at three different offsets. [Inspect case 20](https://erfan-fakharie.github.io/BidiBench/?search=020#cases) or [try it in your browser](https://erfan-fakharie.github.io/BidiBench/#lab).

| Example | What it checks |
| --- | --- |
| [Slate](examples/slate) | Compare native arrow movement with Slate's own handler |
| [Tiptap](examples/tiptap.mjs) | Compare list and paragraph direction in the editor and exported HTML |

## Compare native RTL controls

[Run four boundary checks](examples/rtl-boundaries.md) for Arabic whitespace, word movement across newlines, Quill list spacing and CKEditor soft breaks. The example includes recorded results from three engines.

After installing the reference suite dependencies and browsers below, run [the native controls](examples/rtl-controls.mjs) with `node examples/rtl-controls.mjs`. Each JSON line records a browser version, Shift+Arrow selection offsets in a Hebrew contenteditable, and how a textarea with automatic direction handles a numeric prefix, Hebrew, clearing and English. Compare these with your editor on the same platform. The traces capture logical offsets and direction only. Check visual anchoring separately.

## Run the reference suite

Use Node.js 24 on Windows or Linux.

```sh
npm ci
npx playwright install --with-deps chromium firefox webkit
npm run check
npm test
node report.mjs
```

Open `results/index.html`. The report works offline. Each browser writes a separate JSON file and up to two sample screenshots per editor. Set the environment variable `ENGINE` to chromium, firefox or webkit for a single run. Building the combined report needs all three files. For a quick check run `npm run build` then `node src/bench.ts --smoke`. Comparison exits successfully on differences unless you pass `npm test -- --strict`. Infrastructure errors always fail.

## Test your own editor

Install the ESM package from npm and download Chromium for Playwright.

```sh
npm install -D bidibench playwright
npx playwright install chromium
```

```js
import { chromium } from 'playwright'
import { testCase } from 'bidibench'
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  const result = await testCase(page, {
    async reset(page, dir) {
      await page.setContent(`<textarea dir="${dir}"></textarea>`)
      await page.locator('textarea').focus()
    },
    read: page => page.locator('textarea').inputValue()
  }, 20)
  console.log(result)
} finally {
  await browser.close()
}
```

## Check for regressions

Use the case catalog to find an ID before running a browser. Each row shows the ID, language group, base direction, and scenario name.

```sh
npm install -D https://github.com/erfan-fakharie/BidiBench/releases/download/v1.0.2/bidibench-1.0.2.tgz
npx bidibench --list-cases
npx bidibench --list-cases --group fa
```

The CLI works with an empty textarea or contenteditable element. Each case reloads the URL, focuses the field and edits its contents. Use a disposable local test page with no autosave or network side effects. Leave out both URL and selector to try a built-in textarea.

```sh
npx bidibench --case 20
npx bidibench --url http://localhost:3000/test --selector "#editor" --group fa --out reference
npx bidibench --url http://localhost:3000/test --selector "#editor" --group fa --baseline reference/report.json --out candidate
```

- Pick one of `fa-en`, `fa`, `ar`, `he`, `mixed` or a case ID from 1 to 100. Omit both flags to run all cases.
- Use `--engine all` for Chromium, Firefox and WebKit after installing them. Default is Chromium.
- Read `report.json`, `summary.md` and mismatch screenshots in the output directory. Use a fresh directory per run. Reports may contain text from the fixture.
- Baseline mode returns exit code 1 on newly failing cases. Existing differences, changed mismatches and fixes are reported separately. `--strict` fails on any mismatch. Review browser versions when comparing reports. The baseline checks platform, selector and case definitions, but permits browser upgrades and different URLs.
- The CLI reads value or innerText. Use the adapter API above for editors with custom models, virtualization or shadow DOM.

## GitHub Action

[Copy the single-file workflow](examples/bidibench.yml) into `.github/workflows/bidibench.yml` on your default branch. Open **Actions → Check Persian editing → Run workflow**. The first run tests 20 Persian cases on a temporary textarea in Chromium. Open the run summary and download the `bidibench-chromium-fa` artifact for the full report.

To test your own editor, replace the fixture step with your test server startup and set `url` and `selector` to an empty test field. Run twice before choosing a baseline. A green first run means the checks completed. Inspect differences in the summary.

On an Ubuntu runner with your test server running and repo checked out, add this step. Leave out baseline on the first run, inspect the artifact and commit a reviewed reference JSON. Generate it on the same OS with the same options.

```yaml
- uses: erfan-fakharie/BidiBench@v1.0.1
  with:
    url: http://localhost:3000/test
    selector: "#editor"
    engine: chromium
    group: he
    baseline: tests/reference.json
```

The action attaches a summary and uploads results. Use only a trusted, isolated test fixture. See the [integration workflow](.github/workflows/cli.yml).

## Method

The 100 unique input sequences comprise the original 20 Persian–English cases, 20 operations repeated with Persian, Arabic and Hebrew examples (60 cases), and 20 mixed or script-specific cases. Each run starts with an empty editor. The requested direction is applied where supported. Monaco uses its own layout and Lexical may infer paragraph direction. Slate and Lexical use plain paragraphs. The final string comes from the editor model. CRLF in Monaco is normalized to LF and Quill's required terminal newline is removed.

Text is committed via Playwright insertText, with real keyboard commands for editing. This tests logical text, not visual shaping, IME composition, mouse selection or accessibility. Movement cases use a visual policy. Undo grouping, default shortcuts, emoji deletion and word direction can differ by platform. Every mismatch is a candidate for review, not a confirmed bug. Perfect agreement here does not imply full RTL support.

The site ships a recorded Linux snapshot. CI artifacts contain newer individual runs. The 0.1.0 Windows results in evidence/ use a smaller corpus and different versions. Compare like environments.

## Contribute

[Try a keyboard case](https://erfan-fakharie.github.io/BidiBench/?case=20#lab) or [propose a missing language example](https://github.com/erfan-fakharie/BidiBench/issues/new?template=language-example.md). A small reproducible example is enough.

Include a minimal input sequence, requested direction, expected Unicode string, platform and browser versions. Explain direction assumptions and avoid private data. Run the suite twice before reporting differences upstream.

MIT licensed.
