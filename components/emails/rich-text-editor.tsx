"use client";

import { useRef, useState } from "react";
import {
  EditorContent,
  Node,
  mergeAttributes,
  useEditor,
  useEditorState,
  type Editor,
} from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  MousePointerClick,
  Quote,
  Redo2,
  RemoveFormatting,
  Sparkles,
  Strikethrough,
  Underline,
  Undo2,
  Upload,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isSafeEmailImageSrc } from "@/lib/email/to-email-html";
import { cn } from "@/lib/utils";

const BUTTON_CLASS = "btn";
const MAX_INLINE_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
const ALLOWED_INLINE_IMAGE_MIMES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
]);

export const EMAIL_MERGE_VARIABLES = [
  { token: "{{firstName}}", label: "firstName" },
  { token: "{{name}}", label: "name" },
  { token: "{{lastName}}", label: "lastName" },
  { token: "{{email}}", label: "email" },
  { token: "{{userCode}}", label: "userCode" },
  { token: "{{companyName}}", label: "companyName" },
] as const;

/**
 * Lightweight inline image node for TipTap so admins can embed uploaded or
 * hosted images directly inside email bodies without adding extra packages.
 */
const EmailImageNode = Node.create({
  name: "image",
  group: "block",
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      src: { default: null },
      alt: { default: "" },
    };
  },

  parseHTML() {
    return [
      {
        tag: "img[src]",
        getAttrs: (el) => {
          const src = (el as HTMLElement).getAttribute("src");
          return isSafeEmailImageSrc(src) ? null : false;
        },
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    if (!isSafeEmailImageSrc(HTMLAttributes.src as string | undefined)) {
      return ["span", { style: "display:none" }];
    }
    return [
      "img",
      mergeAttributes(HTMLAttributes, {
        style: "max-width:100%;height:auto;border-radius:8px;display:block;",
      }),
    ];
  },
});

function ToolbarButton({
  icon: Icon,
  label,
  active = false,
  disabled = false,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      // Keep the editor's selection while clicking the toolbar.
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(
        "inline-flex h-8 w-8 items-center justify-center rounded-md text-admin-subtle transition-colors hover:bg-muted hover:text-admin-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40",
        active && "bg-admin-tint text-brand-blue",
      )}
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}

function Toolbar({
  editor,
  allowImages,
  imageOpen,
  onLink,
  onImage,
}: {
  editor: Editor;
  allowImages: boolean;
  imageOpen: boolean;
  onLink: () => void;
  onImage: () => void;
}) {
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      strike: e.isActive("strike"),
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      bulletList: e.isActive("bulletList"),
      orderedList: e.isActive("orderedList"),
      blockquote: e.isActive("blockquote"),
      link: e.isActive("link"),
      button: e.isActive("link", { class: BUTTON_CLASS }),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  });

  const chain = () => editor.chain().focus();
  const divider = <span className="mx-1 h-5 w-px bg-border" aria-hidden />;

  return (
    <div
      role="toolbar"
      aria-label="Formatting"
      className="flex flex-wrap items-center gap-0.5 border-b border-border bg-background px-1.5 py-1.5"
    >
      <ToolbarButton icon={Heading2} label="Heading" active={state.h2} onClick={() => chain().toggleHeading({ level: 2 }).run()} />
      <ToolbarButton icon={Heading3} label="Subheading" active={state.h3} onClick={() => chain().toggleHeading({ level: 3 }).run()} />
      {divider}
      <ToolbarButton icon={Bold} label="Bold" active={state.bold} onClick={() => chain().toggleBold().run()} />
      <ToolbarButton icon={Italic} label="Italic" active={state.italic} onClick={() => chain().toggleItalic().run()} />
      <ToolbarButton icon={Underline} label="Underline" active={state.underline} onClick={() => chain().toggleUnderline().run()} />
      <ToolbarButton icon={Strikethrough} label="Strikethrough" active={state.strike} onClick={() => chain().toggleStrike().run()} />
      {divider}
      <ToolbarButton icon={List} label="Bulleted list" active={state.bulletList} onClick={() => chain().toggleBulletList().run()} />
      <ToolbarButton icon={ListOrdered} label="Numbered list" active={state.orderedList} onClick={() => chain().toggleOrderedList().run()} />
      <ToolbarButton icon={Quote} label="Highlighted note" active={state.blockquote} onClick={() => chain().toggleBlockquote().run()} />
      <ToolbarButton icon={Minus} label="Divider line" onClick={() => chain().setHorizontalRule().run()} />
      {divider}
      <ToolbarButton icon={Link2} label="Link" active={state.link && !state.button} onClick={onLink} />
      <ToolbarButton
        icon={MousePointerClick}
        label="Show link as a button"
        active={state.button}
        disabled={!state.link}
        onClick={() =>
          chain()
            .extendMarkRange("link")
            .updateAttributes("link", { class: state.button ? null : BUTTON_CLASS })
            .run()
        }
      />
      {allowImages && (
        <ToolbarButton icon={ImagePlus} label="Insert image" active={imageOpen} onClick={onImage} />
      )}
      <ToolbarButton icon={RemoveFormatting} label="Clear formatting" onClick={() => chain().unsetAllMarks().clearNodes().run()} />
      <span className="ml-auto flex">
        <ToolbarButton icon={Undo2} label="Undo" disabled={!state.canUndo} onClick={() => chain().undo().run()} />
        <ToolbarButton icon={Redo2} label="Redo" disabled={!state.canRedo} onClick={() => chain().redo().run()} />
      </span>
    </div>
  );
}

function MergeVariableBar({ editor }: { editor: Editor }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 border-b border-admin-line-soft bg-card px-2.5 py-2">
      <span className="inline-flex items-center gap-1 text-[11px] font-bold tracking-wide text-admin-muted uppercase">
        <Sparkles className="h-3.5 w-3.5 text-brand-blue" />
        Variables
      </span>
      {EMAIL_MERGE_VARIABLES.map((v) => (
        <button
          key={v.token}
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus().insertContent(v.token).run()}
          className="inline-flex h-6 items-center rounded-full bg-info-bg px-2 font-mono text-[11px] font-semibold text-info-fg transition-colors hover:bg-admin-tint hover:text-brand-blue"
          title={`Insert ${v.token}`}
        >
          {v.token}
        </button>
      ))}
    </div>
  );
}

function LinkBar({ editor, onClose }: { editor: Editor; onClose: () => void }) {
  const [href, setHref] = useState(
    () => (editor.getAttributes("link").href as string | undefined) ?? "https://",
  );

  const apply = () => {
    const url = href.trim();
    const chain = editor.chain().focus().extendMarkRange("link");
    if (!url || url === "https://") chain.unsetLink().run();
    else chain.setLink({ href: url }).run();
    onClose();
  };

  return (
    <div className="flex items-center gap-2 border-b border-admin-line-soft bg-muted/40 px-2.5 py-2">
      <Input
        autoFocus
        aria-label="Link address"
        className="h-8"
        value={href}
        onChange={(e) => setHref(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            apply();
          }
          if (e.key === "Escape") onClose();
        }}
      />
      <Button type="button" size="sm" onClick={apply}>
        Apply
      </Button>
      {editor.isActive("link") && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => {
            editor.chain().focus().extendMarkRange("link").unsetLink().run();
            onClose();
          }}
        >
          Remove
        </Button>
      )}
      <Button type="button" size="sm" variant="ghost" onClick={onClose}>
        Cancel
      </Button>
    </div>
  );
}

function ImageBar({ editor, onClose }: { editor: Editor; onClose: () => void }) {
  const [mode, setMode] = useState<"upload" | "url">("upload");
  const [url, setUrl] = useState("");
  const [alt, setAlt] = useState("");
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const insertSrc = (src: string) => {
    if (!isSafeEmailImageSrc(src)) {
      setError("Only https:// image URLs or PNG, JPG, WebP, or GIF uploads are allowed.");
      return;
    }
    editor
      .chain()
      .focus()
      .insertContent({
        type: "image",
        attrs: { src: src.trim(), alt: alt.trim() },
      })
      .run();
    onClose();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!ALLOWED_INLINE_IMAGE_MIMES.has(file.type.toLowerCase())) {
      setError("Choose a raster image file (PNG, JPG, WebP, or GIF).");
      return;
    }
    if (file.size > MAX_INLINE_IMAGE_BYTES) {
      setError("Inline image must be 2 MB or smaller.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        insertSrc(reader.result);
      }
    };
    reader.onerror = () => setError("Could not read the selected image.");
    reader.readAsDataURL(file);
  };

  const handleInsertUrl = () => {
    setError(null);
    const trimmed = url.trim();
    if (!isSafeEmailImageSrc(trimmed)) {
      setError("Enter a valid https:// image URL.");
      return;
    }
    insertSrc(trimmed);
  };

  return (
    <div className="space-y-2 border-b border-admin-line-soft bg-muted/40 px-2.5 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 rounded-lg bg-muted p-0.5">
          <button
            type="button"
            onClick={() => {
              setMode("upload");
              setError(null);
            }}
            className={cn(
              "rounded-md px-2.5 py-1 text-xs font-semibold transition-colors",
              mode === "upload"
                ? "bg-card text-brand-blue shadow-xs"
                : "text-admin-strong hover:text-admin-ink",
            )}
          >
            Upload image
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("url");
              setError(null);
            }}
            className={cn(
              "rounded-md px-2.5 py-1 text-xs font-semibold transition-colors",
              mode === "url"
                ? "bg-card text-brand-blue shadow-xs"
                : "text-admin-strong hover:text-admin-ink",
            )}
          >
            Image URL
          </button>
        </div>
        <Button type="button" size="sm" variant="ghost" onClick={onClose}>
          Cancel
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Input
          aria-label="Image alt text"
          placeholder="Alt text (optional, describes the image)"
          className="h-8 min-w-[180px] flex-1"
          value={alt}
          onChange={(e) => setAlt(e.target.value)}
        />

        {mode === "upload" ? (
          <>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="hidden"
              onChange={handleFileChange}
            />
            <Button
              type="button"
              size="sm"
              onClick={() => fileRef.current?.click()}
            >
              <Upload className="h-3.5 w-3.5" />
              Choose image (max 2 MB)
            </Button>
          </>
        ) : (
          <>
            <Input
              autoFocus
              aria-label="Image URL"
              placeholder="https://example.com/banner.png"
              className="h-8 min-w-[220px] flex-1"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleInsertUrl();
                }
                if (e.key === "Escape") onClose();
              }}
            />
            <Button type="button" size="sm" onClick={handleInsertUrl}>
              Insert
            </Button>
          </>
        )}
      </div>

      {error && <p className="text-xs font-medium text-danger-fg">{error}</p>}
    </div>
  );
}

/**
 * Rich text editor for email bodies. Reports HTML on every change; the
 * initial content is read once, so remount it (change `key`) to load new
 * content.
 */
export function RichTextEditor({
  id,
  initialContent,
  onChange,
  showVariables = true,
  allowImages = true,
}: {
  id?: string;
  initialContent: string;
  onChange: (html: string, isEmpty: boolean) => void;
  showVariables?: boolean;
  allowImages?: boolean;
}) {
  const [linkOpen, setLinkOpen] = useState(false);
  const [imageOpen, setImageOpen] = useState(false);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        code: false,
        codeBlock: false,
        link: {
          openOnClick: false,
          autolink: true,
          defaultProtocol: "https",
          HTMLAttributes: { rel: "noopener noreferrer", target: "_blank" },
        },
      }),
      ...(allowImages ? [EmailImageNode] : []),
    ],
    content: initialContent,
    editorProps: {
      attributes: {
        ...(id ? { id } : {}),
        class: "mls-editor min-h-60 bg-card px-4 py-3 text-sm text-admin-ink focus:outline-none",
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": "Message",
      },
    },
    onCreate: ({ editor: e }) => onChange(e.getHTML(), e.isEmpty),
    onUpdate: ({ editor: e }) => onChange(e.getHTML(), e.isEmpty),
  });

  return (
    <div className="mls-field overflow-hidden rounded-xl">
      {editor ? (
        <>
          <Toolbar
            editor={editor}
            allowImages={allowImages}
            imageOpen={imageOpen}
            onLink={() => {
              setImageOpen(false);
              setLinkOpen((o) => !o);
            }}
            onImage={() => {
              setLinkOpen(false);
              setImageOpen((o) => !o);
            }}
          />
          {showVariables && <MergeVariableBar editor={editor} />}
          {linkOpen && <LinkBar editor={editor} onClose={() => setLinkOpen(false)} />}
          {allowImages && imageOpen && <ImageBar editor={editor} onClose={() => setImageOpen(false)} />}
        </>
      ) : (
        <div className="h-10 border-b border-border bg-background" />
      )}
      <EditorContent editor={editor} />
    </div>
  );
}
