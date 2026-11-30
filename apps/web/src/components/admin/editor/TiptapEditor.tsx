'use client';

import React, { useEffect } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import LinkExtension from '@tiptap/extension-link';
import Underline from '@tiptap/extension-underline';
import CharacterCount from '@tiptap/extension-character-count';
import Placeholder from '@tiptap/extension-placeholder';
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  Heading2,
  Heading3,
  Heading4,
  List,
  ListOrdered,
  Quote,
  Minus,
  Link as LinkIcon,
  Unlink,
  Undo,
  Redo,
} from 'lucide-react';

export interface TiptapEditorProps {
  initialContent?: Record<string, any>;
  onChange?: (json: Record<string, any>, text: string, wordCount: number) => void;
  placeholder?: string;
  editable?: boolean;
}

export function TiptapEditor({
  initialContent,
  onChange,
  placeholder = 'Write the article body here...',
  editable = true,
}: TiptapEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [2, 3, 4],
        },
      }),
      Underline,
      LinkExtension.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: 'text-rose-600 underline font-medium hover:text-rose-700',
          rel: 'noopener noreferrer',
          target: '_blank',
        },
      }),
      CharacterCount,
      Placeholder.configure({
        placeholder,
      }),
    ],
    content: initialContent || { type: 'doc', content: [] },
    editable,
    onUpdate: ({ editor }) => {
      if (onChange) {
        const json = editor.getJSON();
        const text = editor.getText();
        const words = editor.storage.characterCount.words();
        onChange(json, text, words);
      }
    },
    editorProps: {
      attributes: {
        class:
          'prose prose-zinc max-w-none focus:outline-none min-h-[350px] p-4 text-zinc-900 leading-relaxed font-serif text-lg selection:bg-rose-100',
      },
    },
  });

  // Sync content if initialContent changes externally
  useEffect(() => {
    if (editor && initialContent && !editor.isFocused) {
      const currentJson = JSON.stringify(editor.getJSON());
      const newJson = JSON.stringify(initialContent);
      if (currentJson !== newJson) {
        editor.commands.setContent(initialContent);
      }
    }
  }, [editor, initialContent]);

  if (!editor) {
    return (
      <div className="border border-zinc-200 rounded-lg p-6 bg-zinc-50 animate-pulse text-zinc-400 text-sm">
        Loading editorial workspace...
      </div>
    );
  }

  const setLink = () => {
    const previousUrl = editor.getAttributes('link').href;
    const url = window.prompt('Enter destination URL (http:// or https://):', previousUrl);

    if (url === null) return;
    if (url === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }

    if (!/^https?:\/\//i.test(url.trim())) {
      window.alert('Only secure HTTP and HTTPS links are allowed.');
      return;
    }

    editor.chain().focus().extendMarkRange('link').setLink({ href: url.trim() }).run();
  };

  const wordCount = editor.storage.characterCount.words();
  const readTimeMinutes = Math.max(1, Math.ceil(wordCount / 200));

  return (
    <div className="border border-zinc-200 rounded-lg bg-white overflow-hidden shadow-sm transition-shadow focus-within:border-zinc-400">
      {/* Editor Toolbar */}
      {editable && (
        <div className="flex flex-wrap items-center gap-1 p-2 bg-zinc-50 border-b border-zinc-200 text-zinc-700">
          {/* Headings */}
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            className={`p-1.5 rounded text-xs font-bold transition-colors ${
              editor.isActive('heading', { level: 2 })
                ? 'bg-zinc-900 text-white'
                : 'hover:bg-zinc-200 text-zinc-700'
            }`}
            title="Heading 2 (Section Title)"
          >
            <Heading2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
            className={`p-1.5 rounded text-xs font-bold transition-colors ${
              editor.isActive('heading', { level: 3 })
                ? 'bg-zinc-900 text-white'
                : 'hover:bg-zinc-200 text-zinc-700'
            }`}
            title="Heading 3 (Subsection)"
          >
            <Heading3 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleHeading({ level: 4 }).run()}
            className={`p-1.5 rounded text-xs font-bold transition-colors ${
              editor.isActive('heading', { level: 4 })
                ? 'bg-zinc-900 text-white'
                : 'hover:bg-zinc-200 text-zinc-700'
            }`}
            title="Heading 4"
          >
            <Heading4 className="w-4 h-4" />
          </button>

          <span className="w-px h-5 bg-zinc-300 mx-1" />

          {/* Inline Formats */}
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBold().run()}
            className={`p-1.5 rounded transition-colors ${
              editor.isActive('bold') ? 'bg-zinc-900 text-white' : 'hover:bg-zinc-200 text-zinc-700'
            }`}
            title="Bold (Ctrl+B)"
          >
            <Bold className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleItalic().run()}
            className={`p-1.5 rounded transition-colors ${
              editor.isActive('italic')
                ? 'bg-zinc-900 text-white'
                : 'hover:bg-zinc-200 text-zinc-700'
            }`}
            title="Italic (Ctrl+I)"
          >
            <Italic className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleUnderline().run()}
            className={`p-1.5 rounded transition-colors ${
              editor.isActive('underline')
                ? 'bg-zinc-900 text-white'
                : 'hover:bg-zinc-200 text-zinc-700'
            }`}
            title="Underline (Ctrl+U)"
          >
            <UnderlineIcon className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleStrike().run()}
            className={`p-1.5 rounded transition-colors ${
              editor.isActive('strike')
                ? 'bg-zinc-900 text-white'
                : 'hover:bg-zinc-200 text-zinc-700'
            }`}
            title="Strikethrough"
          >
            <Strikethrough className="w-4 h-4" />
          </button>

          <span className="w-px h-5 bg-zinc-300 mx-1" />

          {/* Lists */}
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            className={`p-1.5 rounded transition-colors ${
              editor.isActive('bulletList')
                ? 'bg-zinc-900 text-white'
                : 'hover:bg-zinc-200 text-zinc-700'
            }`}
            title="Bullet List"
          >
            <List className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            className={`p-1.5 rounded transition-colors ${
              editor.isActive('orderedList')
                ? 'bg-zinc-900 text-white'
                : 'hover:bg-zinc-200 text-zinc-700'
            }`}
            title="Ordered List"
          >
            <ListOrdered className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
            className={`p-1.5 rounded transition-colors ${
              editor.isActive('blockquote')
                ? 'bg-zinc-900 text-white'
                : 'hover:bg-zinc-200 text-zinc-700'
            }`}
            title="Blockquote"
          >
            <Quote className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().setHorizontalRule().run()}
            className="p-1.5 rounded hover:bg-zinc-200 text-zinc-700 transition-colors"
            title="Horizontal Divider"
          >
            <Minus className="w-4 h-4" />
          </button>

          <span className="w-px h-5 bg-zinc-300 mx-1" />

          {/* Link */}
          <button
            type="button"
            onClick={setLink}
            className={`p-1.5 rounded transition-colors ${
              editor.isActive('link') ? 'bg-zinc-900 text-white' : 'hover:bg-zinc-200 text-zinc-700'
            }`}
            title="Insert Link"
          >
            <LinkIcon className="w-4 h-4" />
          </button>
          {editor.isActive('link') && (
            <button
              type="button"
              onClick={() => editor.chain().focus().unsetLink().run()}
              className="p-1.5 rounded hover:bg-zinc-200 text-zinc-700 transition-colors"
              title="Remove Link"
            >
              <Unlink className="w-4 h-4" />
            </button>
          )}

          <span className="w-px h-5 bg-zinc-300 mx-1" />

          {/* Undo / Redo */}
          <button
            type="button"
            onClick={() => editor.chain().focus().undo().run()}
            disabled={!editor.can().undo()}
            className="p-1.5 rounded hover:bg-zinc-200 text-zinc-700 disabled:opacity-30 transition-colors"
            title="Undo"
          >
            <Undo className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().redo().run()}
            disabled={!editor.can().redo()}
            className="p-1.5 rounded hover:bg-zinc-200 text-zinc-700 disabled:opacity-30 transition-colors"
            title="Redo"
          >
            <Redo className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Prose Editor Content */}
      <EditorContent editor={editor} />

      {/* Editor Footer Telemetry */}
      <div className="flex items-center justify-between px-4 py-2 bg-zinc-50 border-t border-zinc-200 text-xs text-zinc-500 font-mono">
        <div>
          <span>{wordCount} words</span>
          <span className="mx-2">•</span>
          <span>~{readTimeMinutes} min read</span>
        </div>
        <div className="text-[11px] text-zinc-400">Structured Tiptap JSON</div>
      </div>
    </div>
  );
}
