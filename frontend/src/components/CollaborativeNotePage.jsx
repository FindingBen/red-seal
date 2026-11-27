import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Collaboration from '@tiptap/extension-collaboration'

const FORMAT_BUTTONS = [
  { label: 'Bold', active: 'bold', command: (editor) => editor.chain().focus().toggleBold().run() },
  { label: 'Italic', active: 'italic', command: (editor) => editor.chain().focus().toggleItalic().run() },
  { label: 'Bullet list', active: 'bulletList', command: (editor) => editor.chain().focus().toggleBulletList().run() },
  { label: 'Numbered list', active: 'orderedList', command: (editor) => editor.chain().focus().toggleOrderedList().run() },
  { label: 'Undo', command: (editor) => editor.chain().focus().undo().run() },
  { label: 'Redo', command: (editor) => editor.chain().focus().redo().run() },
]

function CollaborativeNotePage({ document, pageId, pageNumber }) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ undoRedo: false }),
      Collaboration.configure({ document, field: `page-${pageId}` }),
    ],
    immediatelyRender: false,
    editorProps: {
      attributes: {
        'aria-label': `Collaborative class notes page ${pageNumber}`,
        class: 'min-h-56 px-5 py-4 text-sm leading-7 text-[#202124] outline-none',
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
      </div>
      <EditorContent editor={editor} />
    </article>
  )
}

export default CollaborativeNotePage
