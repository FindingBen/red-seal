import { useEffect, useState } from 'react'
import {
  HtmlEditor,
  Image,
  Inject,
  Link,
  QuickToolbar,
  RichTextEditorComponent,
  Table,
  Toolbar,
} from '@syncfusion/ej2-react-richtexteditor'
import '@syncfusion/ej2-material-theme/styles/rich-text-editor/index.css'
import {
  getClassById,
  getClassContent,
  removeBlockedClassContent,
  updateClassContent,
} from '../service/class_api.js'
import { getScheduleErrorMessage } from '../dateFunctionality/dateFunctionality.js'

const TOOLBAR_SETTINGS = {
  items: [
    'Undo', 'Redo', '|',
    'Bold', 'Italic', 'Underline', 'StrikeThrough', '|',
    'Formats', 'FontSize', '|',
    'FontColor', 'BackgroundColor', '|',
    'OrderedList', 'UnorderedList', '|',
    'Alignments', 'Outdent', 'Indent', '|',
    'CreateLink', 'CreateTable', '|',
    'ClearFormat',
  ],
}

function getNotesFromResponse(response) {
  const notes = response?.class_content?.notes
  if (notes === undefined || notes === null) return []
  if (!Array.isArray(notes) || !notes.every((note) => typeof note === 'string')) {
    throw new Error('The saved class notes have an unexpected format.')
  }
  return notes.map(removeBlockedClassContent)
}

function NotebookClassContent({ classItem: selectedClass }) {
  const classId = selectedClass.class_id
  const [classItem, setClassItem] = useState(selectedClass)
  const [notes, setNotes] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [saveConfirmation, setSaveConfirmation] = useState('')

  useEffect(() => {
    let isActive = true
    setClassItem(selectedClass)
    setIsLoading(true)
    setError('')
    setSaveError('')
    setSaveConfirmation('')

    Promise.all([getClassById(classId), getClassContent(classId)])
      .then(([classResponse, contentResponse]) => {
        const savedNotes = getNotesFromResponse(contentResponse)
        if (!isActive) return
        setClassItem(classResponse.class || classResponse)
        setNotes(savedNotes)
      })
      .catch((requestError) => {
        if (isActive) setError(getScheduleErrorMessage(requestError))
      })
      .finally(() => {
        if (isActive) setIsLoading(false)
      })

    return () => {
      isActive = false
    }
  }, [classId, selectedClass])

  function updateNote(index, value) {
    setNotes((currentNotes) => currentNotes.map((note, noteIndex) => (
      noteIndex === index ? value : note
    )))
    setSaveError('')
    setSaveConfirmation('')
  }

  function addPage() {
    setNotes((currentNotes) => [...currentNotes, ''])
    setSaveError('')
    setSaveConfirmation('')
  }

  async function saveNotes(event) {
    event.preventDefault()
    setIsSaving(true)
    setSaveError('')
    setSaveConfirmation('')
    try {
      const response = await updateClassContent(classId, notes)
      setNotes(getNotesFromResponse(response))
      setSaveConfirmation('Your class notes have been saved.')
    } catch (requestError) {
      setSaveError(getScheduleErrorMessage(requestError))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <section className="min-h-[min(70vh,900px)] min-w-0 flex-1 border border-[#dadce0] bg-white px-6 py-8 shadow-[0_1px_3px_rgba(60,64,67,0.2)] sm:px-10 sm:py-12">
      {isLoading ? (
        <p role="status" className="text-sm text-[#5f6368]">Loading class...</p>
      ) : error ? (
        <p role="alert" className="text-sm text-red-700">Could not load this class: {error}</p>
      ) : (
        <>
          <div className="mb-6 flex flex-wrap items-start justify-between gap-4 border-b border-[#e8eaed] pb-5">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#5f6368]">Class notes</p>
              <h2 className="mt-2 text-2xl font-semibold text-[#202124]">
                {classItem.class_name || 'Scheduled class'}
              </h2>
            </div>
            <button
              type="button"
              onClick={addPage}
              className="rounded-md border border-[#dadce0] px-3 py-2 text-sm font-medium text-[#3c4043] transition hover:bg-[#f8f9fa]"
            >
              Add a page
            </button>
          </div>

          <form onSubmit={saveNotes}>
            {notes.length === 0 ? (
              <button
                type="button"
                onClick={addPage}
                className="flex min-h-56 w-full flex-col items-center justify-center rounded-lg border-2 border-dashed border-[#dadce0] px-6 py-10 text-center transition hover:border-[#a8c7fa] hover:bg-[#f8faff]"
              >
                <span className="font-semibold text-[#3c4043]">Create the first page</span>
                <span className="mt-1 text-sm text-[#80868b]">Start writing notes for this class.</span>
              </button>
            ) : (
              <div className="space-y-5">
                {notes.map((note, index) => (
                  <article key={index} className="overflow-hidden rounded-lg border border-[#dadce0]">
                    <h3 className="border-b border-[#e8eaed] px-5 py-3 text-sm font-medium text-[#5f6368]">
                      Page {index + 1}
                    </h3>
                    <RichTextEditorComponent
                      aria-label={`Class notes page ${index + 1}`}
                      value={note}
                      enableHtmlSanitizer
                      toolbarSettings={TOOLBAR_SETTINGS}
                      change={(event) => updateNote(index, event.value)}
                      className="notebook-rich-text-editor"
                    >
                      <Inject services={[Toolbar, Link, Image, HtmlEditor, Table, QuickToolbar]} />
                    </RichTextEditorComponent>
                  </article>
                ))}
              </div>
            )}

            {notes.length > 0 && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <div aria-live="polite">
                  {saveConfirmation && <p role="status" className="text-sm text-[#137333]">{saveConfirmation}</p>}
                  {saveError && <p role="alert" className="text-sm text-red-700">Could not save class pages: {saveError}</p>}
                </div>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-lg bg-[#1a73e8] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1765cc] disabled:cursor-wait disabled:opacity-60"
                >
                  {isSaving ? 'Saving...' : 'Save pages'}
                </button>
              </div>
            )}
          </form>
        </>
      )}
    </section>
  )
}

export default NotebookClassContent
