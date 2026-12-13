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
$("example").value = "20";
restart();
for (const k of ["input", "select", "keyup", "click"])
  field.addEventListener(k, update);
$("restart").onclick = $("example").onchange = () => {
  restart();
  field.focus();
};
