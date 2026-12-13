import { test } from "node:test";
import assert from "node:assert/strict";
import { compare } from "../compare.js";
const row = {
  id: 1,
  engine: "firefox",
  expected: "سلام",
  actual: "سلام",
  pass: true,
  steps: ["سلام"],
  dir: "rtl",
};
const run = (actual = "سلام") => ({
  schema: 1,
  target: "#editor",
  platform: "linux",
  results: [{ ...row, actual, pass: actual === row.expected }],
});
test("new mismatches fail the regression gate", () =>
  assert.deepEqual(compare(run(), run("x")).regressions, ["firefox:1"]));
test("fixes are counted separately", () =>
  assert.equal(compare(run("x"), run()).fixes.length, 1));
test("changed mismatch is distinct from a regression", () =>
  assert.deepEqual(compare(run("x"), run("y")).changed, ["firefox:1"]));
test("same results are stable", () =>
  assert.deepEqual(compare(run(), run()), {
    regressions: [],
    fixes: [],
    changed: [],
  }));
test("reject different suites", () =>
  assert.throws(() => compare(run(), { ...run(), results: [] })));
test("reject inconsistent flags", () => {
  const r = run();
  r.results[0].pass = false;
  assert.throws(() => compare(r, run()));
});
