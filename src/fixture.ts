import { EditorView, basicSetup } from "codemirror";
import { Editor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import Quill from "quill";
import "quill/dist/quill.core.css";

export function mount(name: string, dir: string) {
  const box = document.querySelector<HTMLElement>("main")!;
  box.dir = dir;
  if (name === "CodeMirror") {
    const view = new EditorView({
      parent: box,
      extensions: [basicSetup, EditorView.contentAttributes.of({ dir })],
    });
    view.focus();
    return () => view.state.doc.toString();
  }
  if (name === "Tiptap") {
    const editor = new Editor({
      element: box,
      extensions: [StarterKit],
      editorProps: { attributes: { dir } },
    });
    editor.view.focus();
    return () => editor.getText({ blockSeparator: "\n" });
  }
  if (name !== "Quill") throw new Error(name);
  const editor = new Quill(box, { modules: { toolbar: false } });
  editor.root.dir = dir;
  editor.focus();
  return () => editor.getText().slice(0, -1);
}
