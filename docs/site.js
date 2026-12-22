const $ = (id) => document.getElementById(id);
function add(parent, tag, text) {
  const el = document.createElement(tag);
  el.textContent = text;
  parent.append(el);
  return el;
}
const all = runs.flatMap((r) => r.results);
const unique = (key) => [...new Set(all.map((r) => r[key]))];
const filters = ["editor", "engine", "group"];
const labels = {
  editor: "All editors",
  engine: "All browsers",
  group: "All groups",
  fa: "Persian",
  ar: "Arabic",
  he: "Hebrew",
  "fa-en": "Original 20",
  mixed: "Mixed scripts",
};
for (const key of filters) {
  $(key).add(new Option(labels[key], ""));
  for (const val of unique(key))
    $(key).add(new Option(labels[val] || val, val));
}
$("environment").textContent =
  runs[0].platform.toUpperCase() +
  " / " +
  all.length.toLocaleString("en-US") +
  " OBSERVATIONS";
const demo = all.filter((r) => r.id === 20);
for (const v of new Set(demo.map((x) => x.actual))) {
  const box = add($("variants"), "div", "");
  add(box, "span", "Offset " + v.indexOf("|"));
  const text = add(box, "bdi", v);
  text.dir = "ltr";
  add(box, "span", demo.filter((r) => r.actual === v).length + " runs");
}
const matches = all.filter((r) => r.pass).length;
for (const [value, label] of [
  [unique("id").length, "scenarios"],
  [matches, "matches"],
  [all.length - matches, "differences"],
  [unique("engine").length, "engines"],
]) {
  const item = add($("stats"), "div", "");
  add(item, "strong", value.toLocaleString("en-US"));
  add(item, "span", label);
}
const header = $("scores").insertRow();
add(header, "th", "Editor");
for (const r of runs) {
  add(add(header, "th", r.engine), "small", r.version);
  add($("downloads"), "a", r.engine).href = r.engine + ".json";
}
$("versions").textContent = Object.entries(runs[0].versions)
  .map(([k, v]) => k + " " + v)
  .join(" · ");
for (const editor of unique("editor")) {
  const tr = $("scores").insertRow();
  add(tr, "th", editor);
  for (const run of runs) {
    const items = run.results.filter((x) => x.editor === editor);
    const n = items.filter((x) => x.pass).length;
    const b = add(tr.insertCell(), "button", n + " / " + items.length);
    if (items.filter((x) => x.expected && !x.actual).length > 20) {
      b.textContent = "Inconclusive";
      b.style.background = "#ffe6cb";
    } else b.style.setProperty("--score", (100 * n) / items.length + "%");
    b.setAttribute(
      "aria-label",
      editor + " " + run.engine + " " + n + " matches, view differences",
    );
    b.onclick = () => {
      clearFilters();
      $("engine").value = run.engine;
      $("editor").value = editor;
      $("match").value = "diff";
      render();
      $("cases").scrollIntoView();
    };
  }
}
function clearFilters() {
  for (const f of document.querySelectorAll(".filters input,.filters select"))
    f.value = "";
}
let limit = 25;
const fields = [...filters, "match", "search"];
const query = new URLSearchParams(location.search);
for (const key of fields) {
  const value = query.get(key);
  if (value) $(key).value = value;
}
$("share").onclick = async () => {
  const url = new URL(location.href);
  url.hash = "cases";
  url.search = "";
  for (const key of fields)
    if ($(key).value) url.searchParams.set(key, $(key).value);
  try {
    await navigator.clipboard.writeText(url.href);
    $("share").textContent = "Copied";
    setTimeout(() => ($("share").textContent = "Copy link"), 1800);
  } catch {
    window.prompt("Copy this view", url.href);
  }
};
function render() {
  const q = $("search").value.toLowerCase().trim();
  const list = all.filter(
    (r) =>
      filters.every((k) => !$(k).value || $(k).value === r[k]) &&
      (!$("match").value || $("match").value === (r.pass ? "pass" : "diff")) &&
      [String(r.id).padStart(3, "0"), r.name, r.actual, r.expected, ...r.steps]
        .join(" ")
        .toLowerCase()
        .includes(q),
  );
  $("count").textContent =
    list.length +
    " observations · " +
    list.filter((r) => !r.pass).length +
    " differences";
  $("rows").replaceChildren();
  for (const r of list.slice(0, limit)) {
    const d = add($("rows"), "details", "");
    d.className = r.pass ? "pass" : "diff";
    const s = add(
      d,
      "summary",
      "#" +
        String(r.id).padStart(3, "0") +
        " · " +
        r.name +
        " / " +
        r.editor +
        " / " +
        r.engine,
    );
    add(s, "b", r.pass ? "Match" : "Difference");
    add(d, "a", "Try case " + r.id + " in the keyboard lab").href =
      "?case=" + r.id + "#lab";
    add(
      d,
      "p",
      labels[r.group] + " · " + r.dir.toUpperCase() + " requested · Steps",
    );
    add(d, "pre", JSON.stringify(r.steps)).dir = "ltr";
    for (const key of ["expected", "actual"]) {
      add(d, "strong", key);
      add(d, "pre", r[key] || "∅").dir = r.dir;
      add(
        d,
        "small",
        Array.from(
          r[key],
          (c) =>
            "U+" + c.codePointAt(0).toString(16).toUpperCase().padStart(4, "0"),
        ).join(" "),
      );
    }
  }
  $("more").hidden = list.length <= limit;
}
for (const f of document.querySelectorAll(".filters input,.filters select"))
  f.oninput = () => {
    limit = 25;
    render();
  };
$("reset").onclick = () => {
  clearFilters();
  limit = 25;
  render();
};
$("more").onclick = () => {
  limit += 25;
  render();
};
render();
