const examples = runs[0].results.slice(0, 100);
const field = $("sandbox");
for (const x of examples)
  $("example").add(
    new Option(x.id + " · " + x.name + " (" + x.group + ")", x.id),
  );
function update() {
  const x = examples[$("example").selectedIndex];
  $("feedback").textContent =
    (field.value === x.expected ? "Matches expected text" : "Text differs") +
    " · UTF-16 selection " +
    field.selectionStart +
    "–" +
    field.selectionEnd;
  $("points").textContent =
    "Your text: " +
    Array.from(
      field.value,
      (c) =>
        "U+" + c.codePointAt(0).toString(16).toUpperCase().padStart(4, "0"),
    ).join(" ");
}
function restart() {
  const x = examples[$("example").selectedIndex];
  $("copyCase").textContent = "Copy case link";
  const issue = new URL("https://github.com/erfan-fakharie/BidiBench/issues/new");
  issue.searchParams.set("title", "Lab case " + x.id + " · " + x.name);
  issue.searchParams.set("body", [
    "Reproduce: " + caseLink(),
    "Steps: " + JSON.stringify(x.steps),
    "Expected text: " + JSON.stringify(x.expected),
    "",
    "Browser, version and OS: ",
    "Actual text (use only the public sample): ",
    "Does it repeat after Restart? ",
  ].join("\n"));
  $("reportCase").href = issue.href;
  field.dir = x.dir;
  const manual = x.steps.includes("@Control+z");
  field.value = manual ? "" : x.steps[0];
  field.setSelectionRange(field.value.length, field.value.length);
  $("instructions").textContent =
    "Next: " +
    x.steps
      .slice(manual ? 0 : 1)
      .map((s) => (s.startsWith("@") ? s : JSON.stringify(s)))
      .join(" → ");
  $("expectedText").dir = x.dir;
  $("expectedText").textContent = x.expected || "∅";
  update();
}
function caseLink() {
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set("case", $("example").value);
  url.hash = "lab";
  return url.href;
}

$("copyCase").onclick = async () => {
  const link = caseLink();
  try {
    await navigator.clipboard.writeText(link);
    if (link === caseLink()) $("copyCase").textContent = "Link copied";
  } catch {
    window.prompt("Copy the case link", link);
  }
};

const requested = query.get("case");
$("example").value = examples.some((x) => String(x.id) === requested)
  ? requested
  : "20";
restart();
for (const k of ["input", "select", "keyup", "click"])
  field.addEventListener(k, update);
$("restart").onclick = $("example").onchange = () => {
  restart();
  field.focus();
};
