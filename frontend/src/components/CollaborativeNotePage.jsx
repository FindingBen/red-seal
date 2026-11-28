import { useState } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Collaboration from '@tiptap/extension-collaboration'
import Color from '@tiptap/extension-color'
import Highlight from '@tiptap/extension-highlight'
import { TableKit } from '@tiptap/extension-table'
import { TextStyle } from '@tiptap/extension-text-style'
import Underline from '@tiptap/extension-underline'

const FORMAT_BUTTONS = [
  { label: 'Bold', active: 'bold', command: (editor) => editor.chain().focus().toggleBold().run() },
  { label: 'Italic', active: 'italic', command: (editor) => editor.chain().focus().toggleItalic().run() },
  { label: 'Bullet list', active: 'bulletList', command: (editor) => editor.chain().focus().toggleBulletList().run() },
  { label: 'Numbered list', active: 'orderedList', command: (editor) => editor.chain().focus().toggleOrderedList().run() },
  { label: 'Undo', command: (editor) => editor.chain().focus().undo().run() },
  { label: 'Redo', command: (editor) => editor.chain().focus().redo().run() },
]

function CollaborativeNotePage({ document, pageId, pageNumber }) {
  const [textColor, setTextColor] = useState('#292966')
  const [highlightColor, setHighlightColor] = useState('#fff2a8')
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ undoRedo: false }),
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      Underline,
      TableKit.configure({
        table: {
          resizable: true,
          renderWrapper: true,
          cellMinWidth: 120,
        },
      }),
      Collaboration.configure({ document, field: `page-${pageId}` }),
    ],
    immediatelyRender: false,
    editorProps: {
      attributes: {
        'aria-label': `Collaborative class notes page ${pageNumber}`,
        class: 'collaborative-note-content min-h-56 px-5 py-4 text-sm leading-7 text-[#202124] outline-none',
      },
    },
  })

  return (
    <article className="overflow-hidden rounded-lg border border-[#dadce0]">
      <h3 className="border-b border-[#e8eaed] px-5 py-3 text-sm font-medium text-[#5f6368]">
        Page {pageNumber}
      </h3>
      <div className="flex flex-wrap gap-1 border-b border-[#e8eaed] bg-[#fcfcff] px-3 py-2">
        {FORMAT_BUTTONS.map(({ label, active, command }) => (
          <button
            key={label}
            type="button"
            disabled={!editor || (label === 'Undo' && !editor.can().undo()) || (label === 'Redo' && !editor.can().redo())}
            aria-label={label}
            aria-pressed={active ? editor?.isActive(active) : undefined}
            onClick={() => command(editor)}
            className={`rounded px-2.5 py-1 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
              active && editor?.isActive(active)
                ? 'bg-[#eeeeff] text-[#292966]'
                : 'text-[#5c5c99] hover:bg-[#eeeeff]'
            }`}
          >
            {label}
          </button>
        ))}
        {[1, 2, 3].map((level) => (
          <button
            key={`heading-${level}`}
            type="button"
            disabled={!editor}
            aria-label={`Heading ${level}`}
            aria-pressed={editor?.isActive('heading', { level })}
            onClick={() => editor.chain().focus().toggleHeading({ level }).run()}
            className={`rounded px-2.5 py-1 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
              editor?.isActive('heading', { level })
                ? 'bg-[#eeeeff] text-[#292966]'
                : 'text-[#5c5c99] hover:bg-[#eeeeff]'
            }`}
          >
            Heading {level}
          </button>
        ))}
        <button
          type="button"
          disabled={!editor}
          aria-label="Underline"
          aria-pressed={editor?.isActive('underline')}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          className={`rounded px-2.5 py-1 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
            editor?.isActive('underline')
              ? 'bg-[#eeeeff] text-[#292966]'
              : 'text-[#5c5c99] hover:bg-[#eeeeff]'
          }`}
        >
          Underline
        </button>
        <label className="flex items-center gap-1 rounded px-2 text-xs font-semibold text-[#5c5c99] hover:bg-[#eeeeff]">
          Text color
          <input
            type="color"
            aria-label="Text color"
            value={textColor}
            disabled={!editor}
            onChange={(event) => {
              setTextColor(event.target.value)
              editor.chain().focus().setColor(event.target.value).run()
            }}
            className="h-6 w-6 cursor-pointer border-0 bg-transparent p-0 disabled:cursor-not-allowed"
          />
        </label>
        <button
          type="button"
          disabled={!editor}
          aria-label="Toggle text highlight"
          aria-pressed={editor?.isActive('highlight')}
          onClick={() => editor.chain().focus().toggleHighlight({ color: highlightColor }).run()}
          className={`rounded px-2.5 py-1 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
            editor?.isActive('highlight')
              ? 'bg-[#eeeeff] text-[#292966]'
              : 'text-[#5c5c99] hover:bg-[#eeeeff]'
          }`}
        >
          Highlight
        </button>
        <label className="flex items-center gap-1 rounded px-2 text-xs font-semibold text-[#5c5c99] hover:bg-[#eeeeff]">
          Highlight color
          <input
            type="color"
            aria-label="Highlight color"
            value={highlightColor}
            disabled={!editor}
            onChange={(event) => {
              setHighlightColor(event.target.value)
              editor.chain().focus().setHighlight({ color: event.target.value }).run()
            }}
            className="h-6 w-6 cursor-pointer border-0 bg-transparent p-0 disabled:cursor-not-allowed"
          />
        </label>
        <button
          type="button"
          disabled={!editor?.isActive('highlight')}
          aria-label="Remove text highlight"
          onClick={() => editor.chain().focus().unsetHighlight().run()}
          className="rounded px-2.5 py-1 text-xs font-semibold text-[#5c5c99] transition hover:bg-[#eeeeff] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Clear highlight
        </button>
        <span className="mx-1 self-center border-l border-[#dadce0]" aria-hidden="true" />
        <button
          type="button"
          disabled={!editor}
          aria-label="Insert table"
          onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
          className="rounded px-2.5 py-1 text-xs font-semibold text-[#5c5c99] transition hover:bg-[#eeeeff] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Insert table
        </button>
        <button
          type="button"
          disabled={!editor?.can().addRowAfter()}
          aria-label="Add table row"
          onClick={() => editor.chain().focus().addRowAfter().run()}
          className="rounded px-2.5 py-1 text-xs font-semibold text-[#5c5c99] transition hover:bg-[#eeeeff] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Add row
        </button>
        <button
          type="button"
          disabled={!editor?.can().addColumnAfter()}
          aria-label="Add table column"
          onClick={() => editor.chain().focus().addColumnAfter().run()}
          className="rounded px-2.5 py-1 text-xs font-semibold text-[#5c5c99] transition hover:bg-[#eeeeff] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Add column
        </button>
        <button
          type="button"
          disabled={!editor?.can().deleteTable()}
          aria-label="Delete table"
          onClick={() => editor.chain().focus().deleteTable().run()}
          className="rounded px-2.5 py-1 text-xs font-semibold text-[#5c5c99] transition hover:bg-[#eeeeff] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Delete table
        </button>
      </div>
      <EditorContent editor={editor} />
    </article>
  )
}

export default CollaborativeNotePage
