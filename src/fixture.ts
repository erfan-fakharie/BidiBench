import { EditorView, basicSetup } from "codemirror";
import { Editor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import Quill from "quill";
import "quill/dist/quill.core.css";

import {
  createEditor as lexical,
  $getRoot,
  $createParagraphNode,
} from "lexical";
import { registerPlainText } from "@lexical/plain-text";
import { createEmptyHistoryState, registerHistory } from "@lexical/history";
import { createEditor, Node } from "slate";
import { withHistory } from "slate-history";
import { Slate, Editable, withReact, ReactEditor } from "slate-react";
import { createElement as h } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";

export function mount(name: string, dir: string) {
  const box = document.querySelector<HTMLElement>("main")!;
  box.dir = dir;
  if (name === "Lexical") {
    box.contentEditable = "true";
    const editor = lexical({
      namespace: "bench",
      onError(e) {
        throw e;
      },
    });
    registerPlainText(editor);
    registerHistory(editor, createEmptyHistoryState(), 300);
    editor.setRootElement(box);
    editor.update(
      () => {
        $getRoot().clear().append($createParagraphNode()).selectEnd();
      },
      { discrete: true },
    );
    box.focus();
    editor.focus();
    return () =>
      editor.getEditorState().read(() =>
        $getRoot()
          .getChildren()
          .map((n) => n.getTextContent())
          .join("\n"),
      );
  }
  if (name === "Slate") {
    const editor = withReact(withHistory(createEditor()));
    const root = createRoot(box);
    flushSync(() =>
      root.render(
        h(Slate, {
          editor,
          initialValue: [{ children: [{ text: "" }] }],
          children: h(Editable, { dir }),
        }),
      ),
    );
    ReactEditor.focus(editor);
    return () => editor.children.map((n) => Node.string(n)).join("\n");
  }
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
