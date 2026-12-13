import { editor } from "monaco-editor/editor/editor.api.js";
export function mount() {
  const box = document.querySelector("main")!;
  box.style.height = "240px";
  const view = editor.create(box, {
    minimap: { enabled: false },
    language: "plaintext",
    editContext: false,
    accessibilitySupport: "on",
    fontSize: 18,
  });
  view.focus();
  return () => view.getValue().replaceAll("\r\n", "\n");
}
