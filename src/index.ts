import type { Page } from "playwright";
import { cases, groups } from "./cases.ts";
export { cases, groups };
export type Adapter = {
  reset: (page: Page, direction: "ltr" | "rtl") => Promise<void>;
  read: (page: Page) => Promise<string>;
};
export async function testCase(page: Page, adapter: Adapter, id: number) {
  const item = cases[id - 1];
  if (!item) throw RangeError("Choose an integer from 1 to 100");
  const [name, dir, steps, expected] = item;
  await adapter.reset(page, dir);
  for (const step of steps) {
    if (step.startsWith("@")) await page.keyboard.press(step.slice(1));
    else await page.keyboard.insertText(step);
    await page.evaluate(
      () =>
        new Promise<void>((resolve) => requestAnimationFrame(() => resolve())),
    );
  }
  const actual = await adapter.read(page);
  return {
    id,
    name,
    group: groups[Math.floor((id - 1) / 20)],
    dir,
    steps,
    expected,
    actual,
    pass: actual === expected,
  };
}
