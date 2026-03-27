"use client";

import { ReactRenderer } from "@tiptap/react";
import tippy, { type Instance, type Props } from "tippy.js";
import { forwardRef, useEffect, useImperativeHandle, useState } from "react";
import {
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  CheckSquare,
  Quote,
  Code,
  Minus,
  Table,
  Image,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface CommandItem {
  title: string;
  description: string;
  icon: LucideIcon;
  command: (editor: ReturnType<typeof import("@tiptap/react").useEditor>) => void;
}

const COMMANDS: CommandItem[] = [
  {
    title: "Heading 1",
    description: "Large section heading",
    icon: Heading1,
    command: (editor) => editor?.chain().focus().toggleHeading({ level: 1 }).run(),
  },
  {
    title: "Heading 2",
    description: "Medium section heading",
    icon: Heading2,
    command: (editor) => editor?.chain().focus().toggleHeading({ level: 2 }).run(),
  },
  {
    title: "Heading 3",
    description: "Small section heading",
    icon: Heading3,
    command: (editor) => editor?.chain().focus().toggleHeading({ level: 3 }).run(),
  },
  {
    title: "Bullet list",
    description: "Unordered list",
    icon: List,
    command: (editor) => editor?.chain().focus().toggleBulletList().run(),
  },
  {
    title: "Numbered list",
    description: "Ordered list",
    icon: ListOrdered,
    command: (editor) => editor?.chain().focus().toggleOrderedList().run(),
  },
  {
    title: "Task list",
    description: "Checklist with checkboxes",
    icon: CheckSquare,
    command: (editor) => editor?.chain().focus().toggleTaskList().run(),
  },
  {
    title: "Quote",
    description: "Block quotation",
    icon: Quote,
    command: (editor) => editor?.chain().focus().toggleBlockquote().run(),
  },
  {
    title: "Code block",
    description: "Code with syntax highlighting",
    icon: Code,
    command: (editor) => editor?.chain().focus().toggleCodeBlock().run(),
  },
  {
    title: "Divider",
    description: "Horizontal rule",
    icon: Minus,
    command: (editor) => editor?.chain().focus().setHorizontalRule().run(),
  },
  {
    title: "Table",
    description: "Insert a table",
    icon: Table,
    command: (editor) =>
      editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
  },
];

interface CommandListProps {
  items: CommandItem[];
  command: (item: CommandItem) => void;
}

const CommandList = forwardRef<{ onKeyDown: (e: KeyboardEvent) => boolean }, CommandListProps>(
  ({ items, command }, ref) => {
    const [selected, setSelected] = useState(0);

    useImperativeHandle(ref, () => ({
      onKeyDown({ key }: KeyboardEvent) {
        if (key === "ArrowUp") {
          setSelected((s) => (s - 1 + items.length) % items.length);
          return true;
        }
        if (key === "ArrowDown") {
          setSelected((s) => (s + 1) % items.length);
          return true;
        }
        if (key === "Enter") {
          command(items[selected]);
          return true;
        }
        return false;
      },
    }));

    useEffect(() => setSelected(0), [items]);

    return (
      <div className="slash-command-menu w-72 max-h-80 overflow-y-auto p-1.5">
        {items.length === 0 ? (
          <div className="text-sm text-muted-foreground px-3 py-2">No results</div>
        ) : (
          items.map((item, i) => (
            <button
              key={item.title}
              onClick={() => command(item)}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2 rounded-md text-left text-sm transition-colors",
                i === selected ? "bg-accent text-accent-foreground" : "hover:bg-accent/50"
              )}
            >
              <div className="w-8 h-8 rounded-md border border-border bg-background flex items-center justify-center flex-shrink-0">
                <item.icon className="w-4 h-4 text-foreground" />
              </div>
              <div>
                <div className="font-medium text-foreground">{item.title}</div>
                <div className="text-xs text-muted-foreground">{item.description}</div>
              </div>
            </button>
          ))
        )}
      </div>
    );
  }
);
CommandList.displayName = "CommandList";

export function createSlashCommandExtension() {
  return {
    items: ({ query }: { query: string }) =>
      COMMANDS.filter((item) =>
        item.title.toLowerCase().includes(query.toLowerCase())
      ),

    render: () => {
      let component: ReactRenderer<{ onKeyDown: (e: KeyboardEvent) => boolean }>;
      let popup: Instance<Props>[];

      return {
        onStart(props: Record<string, unknown>) {
          component = new ReactRenderer(CommandList, {
            props,
            editor: props.editor,
          });

          if (!props.clientRect) return;

          popup = tippy("body", {
            getReferenceClientRect: props.clientRect as () => DOMRect,
            appendTo: () => document.body,
            content: component.element,
            showOnCreate: true,
            interactive: true,
            trigger: "manual",
            placement: "bottom-start",
          });
        },

        onUpdate(props: Record<string, unknown>) {
          component.updateProps(props);
          if (!props.clientRect) return;
          popup[0]?.setProps({ getReferenceClientRect: props.clientRect as () => DOMRect });
        },

        onKeyDown(props: { event: KeyboardEvent }) {
          if (props.event.key === "Escape") {
            popup[0]?.hide();
            return true;
          }
          return component.ref?.onKeyDown(props.event) ?? false;
        },

        onExit() {
          popup[0]?.destroy();
          component.destroy();
        },
      };
    },
  };
}
