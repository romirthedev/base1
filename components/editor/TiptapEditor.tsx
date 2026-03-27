"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import Table from "@tiptap/extension-table";
import TableRow from "@tiptap/extension-table-row";
import TableHeader from "@tiptap/extension-table-header";
import TableCell from "@tiptap/extension-table-cell";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import { Suggestion } from "@tiptap/suggestion";
import { common, createLowlight } from "lowlight";
import { useCallback, useEffect } from "react";
import { EditorToolbar } from "./EditorToolbar";
import { createSlashCommandExtension } from "./SlashCommands";
import type { Json } from "@/lib/supabase/types";

const lowlight = createLowlight(common);

interface TiptapEditorProps {
  content?: Json;
  onUpdate?: (json: Json, text: string) => void;
  editable?: boolean;
  placeholder?: string;
  autofocus?: boolean;
}

export function TiptapEditor({
  content,
  onUpdate,
  editable = true,
  placeholder = "Write something, or type / for commands...",
  autofocus = false,
}: TiptapEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        codeBlock: false, // replaced by CodeBlockLowlight
        heading: { levels: [1, 2, 3] },
      }),
      Placeholder.configure({ placeholder }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: { rel: "noopener noreferrer", target: "_blank" },
      }),
      Image.configure({ allowBase64: true }),
      Underline,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      CodeBlockLowlight.configure({ lowlight }),
    ],
    content: content || "",
    editable,
    autofocus,
    onUpdate({ editor }) {
      if (onUpdate) {
        const json = editor.getJSON();
        const text = editor.getText();
        onUpdate(json as Json, text);
      }
    },
    editorProps: {
      attributes: {
        class: "tiptap-editor min-h-[400px] focus:outline-none px-2 py-4",
      },
    },
  });

  useEffect(() => {
    if (editor && content !== undefined) {
      const currentJson = JSON.stringify(editor.getJSON());
      const newJson = JSON.stringify(content);
      if (currentJson !== newJson) {
        editor.commands.setContent(content || "");
      }
    }
  }, [editor, content]);

  useEffect(() => {
    if (editor) {
      editor.setEditable(editable);
    }
  }, [editor, editable]);

  if (!editor) return null;

  return (
    <div className="flex flex-col w-full">
      {editable && <EditorToolbar editor={editor} />}
      <EditorContent editor={editor} />
    </div>
  );
}
