import React from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { createEditor, Node } from "slate";
import { Slate, Editable, withReact, ReactEditor } from "slate-react";

const editor = withReact(createEditor());
const root = createRoot(document.querySelector("main"));
flushSync(() =>
  root.render(
    <Slate editor={editor} initialValue={[{ children: [{ text: "" }] }]}>
      <Editable
        onKeyDown={(event) =>
          window.nativeLeft && event.key === "ArrowLeft" ? true : undefined
        }
      />
    </Slate>,
  ),
);
ReactEditor.focus(editor);
window.readText = () => editor.children.map((n) => Node.string(n)).join("\n");
