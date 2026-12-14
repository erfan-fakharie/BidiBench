# Mixed-script caret movement in Slate

Following [Pablo-aps's suggestion](https://github.com/ianstormtaylor/slate/discussions/6404#discussioncomment-20384932), the test now includes a third configuration. Returning true for ArrowLeft lets the browser handle that key. The test asserts offset 6 for stock Slate and compares the override against the same engine's native text. On Windows the override produced offsets 6, 4 and 4 in Chromium, Firefox and WebKit respectively. These expectations apply to the pinned versions and this specific input.

In Firefox and WebKit, two left arrows from the end of `ID سلامA` put the next character at offset 6 in Slate and offset 4 in native contenteditable. Chromium placed it at 6 in both. Which behavior should an editor preserve across browsers?

This standalone BidiBench example uses the published npm package and stock Slate components. It was created by the BidiBench maintainer. The upstream project has not reviewed these results.

## Reproduce

From this directory with Node 24, install the locked dependencies and browser engines once.

```sh
npm ci
npx playwright install chromium firefox webkit
npm test
```

The runner opens local, empty editors and prints JSON. It uses two independent checks.

1. Revisit the steps from [Slate #4711](https://github.com/ianstormtaylor/slate/issues/4711). Type abc in an RTL wrapper, then press Right, Left, Right. The trace records the logical DOM selection offset after typing and after each key. Current Slate consistently produced 3, 3, 2, 3. The historical jumping behavior did not reproduce here.
2. Run [BidiBench](https://www.npmjs.com/package/bidibench) case 20 in an LTR wrapper. Commit the mixed text, press Left twice and insert a vertical bar. Read its zero-based UTF-16 offset from the resulting string. Offset 4 follows س in logical order. Offset 6 follows ا.

## Two matching runs on Windows

| Engine | Native trace | Slate trace | Native marker | Slate marker |
|---|---|---|---:|---:|
| Chromium 160.0.8195.19 | 3 2 3 2 | 3 3 2 3 | 6 | 6 |
| Firefox 162.0 | 3 3 2 3 | 3 3 2 3 | 4 | 6 |
| WebKit 27.2 | 3 1 3 1 | 3 3 2 3 | 4 | 6 |

Slate 0.147.8, slate-react 0.147.9, Playwright 1.66.0 and BidiBench 1.0.0. The comparison includes each editor's own DOM structure and direction handling. It measures logical offsets, which can differ from visual caret geometry. Treat the observed differences as a question about navigation policy.
