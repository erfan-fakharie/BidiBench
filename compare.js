export function compare(before, after) {
  const delta = { regressions: [], fixes: [], changed: [] };
  if (!before) return delta;
  const key = (r) => r.engine + ":" + r.id;
  const rows = new Map(before.results.map((r) => [key(r), r]));
  if (
    before.schema !== after.schema ||
    before.platform !== after.platform ||
    before.target !== after.target ||
    rows.size !== after.results.length ||
    rows.size !== before.results.length
  )
    throw Error(
      "Incompatible baseline: check target, operating system and case selection",
    );
  for (const r of after.results) {
    const k = key(r),
      old = rows.get(k);
    if (
      !old ||
      old.dir !== r.dir ||
      old.expected !== r.expected ||
      JSON.stringify(old.steps) !== JSON.stringify(r.steps) ||
      typeof old.actual !== "string" ||
      old.pass !== (old.actual === old.expected)
    )
      throw Error("Invalid baseline for " + k);
    if (old.pass && !r.pass) delta.regressions.push(k);
    else if (!old.pass && r.pass) delta.fixes.push(k);
    else if (old.actual !== r.actual) delta.changed.push(k);
  }
  return delta;
}
