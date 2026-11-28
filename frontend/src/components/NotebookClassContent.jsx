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
import CollaborativeNotePage from './CollaborativeNotePage.jsx'
import ClassNameEditor from './ClassNameEditor.jsx'
import { createClassHocuspocusProvider } from '../service/hocuspocus.js'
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

function hasSavedContent(notes) {
  return notes.some((note) => {
    const body = new DOMParser().parseFromString(note, 'text/html').body
    return Boolean(
      body.textContent.trim()
      || body.querySelector('img, table, video, audio, iframe'),
    )
  })
}

function NotebookClassContent({ classItem: selectedClass, isTutor, onClassUpdated }) {
  const classId = selectedClass.class_id
  const [classItem, setClassItem] = useState(selectedClass)
  const [notes, setNotes] = useState([])
  const [hasLegacyNotes, setHasLegacyNotes] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [saveConfirmation, setSaveConfirmation] = useState('')
  const [provider, setProvider] = useState(null)
  const [collaborativePages, setCollaborativePages] = useState([])
  const [collaborationStatus, setCollaborationStatus] = useState('connecting')
  const [collaborationError, setCollaborationError] = useState('')
  const [isCollaborationSynced, setIsCollaborationSynced] = useState(false)

  useEffect(() => {
    let isActive = true

    Promise.all([getClassById(classId), getClassContent(classId)])
      .then(([classResponse, contentResponse]) => {
        const savedNotes = getNotesFromResponse(contentResponse)
        if (!isActive) return
        setClassItem(classResponse.class || classResponse)
        setNotes(savedNotes)
        setHasLegacyNotes(hasSavedContent(savedNotes))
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
  }, [classId])

  useEffect(() => {
    if (isLoading || error || hasLegacyNotes) return undefined

    let isActive = true
    let pagesMap
    let collaborationProvider
    const updatePages = () => {
      if (!isActive || !pagesMap) return
      const pages = Array.from(pagesMap.entries())
        .map(([id, page]) => ({
          id,
          order: Number(page?.order) || 0,
        }))
        .sort((first, second) => first.order - second.order || first.id.localeCompare(second.id))
      setCollaborativePages(pages)
    }
    const handleSynced = ({ state }) => {
      if (!isActive || !state || !pagesMap || !collaborationProvider) return
      setIsCollaborationSynced(true)
      setCollaborationStatus('synced')
      if (pagesMap.size === 0) pagesMap.set('page-1', { order: 0 })
      updatePages()
      setProvider(collaborationProvider)
    }

    try {
      collaborationProvider = createClassHocuspocusProvider(classId, {
        onStatus: ({ status }) => {
          if (isActive) setCollaborationStatus(status)
        },
        onSynced: handleSynced,
        onAuthenticated: () => {
          if (isActive) setCollaborationError('')
        },
        onAuthenticationFailed: ({ reason }) => {
          if (!isActive) return
          setCollaborationStatus('error')
          setCollaborationError(
            typeof reason === 'string' ? reason : 'The collaboration server rejected your access token.',
          )
        },
        onDisconnect: () => {
          if (isActive) setCollaborationStatus('disconnected')
        },
      })
      pagesMap = collaborationProvider.document.getMap('notebook_pages')
      pagesMap.observe(updatePages)

      return () => {
        isActive = false
        pagesMap.unobserve(updatePages)
        collaborationProvider.destroy()
      }
    } catch (requestError) {
      collaborationProvider?.destroy()
      const message = requestError.message || 'Could not connect to the collaboration server.'
      Promise.resolve().then(() => {
        if (!isActive) return
        setCollaborationStatus('error')
        setCollaborationError(message)
      })
      return () => {
        isActive = false
      }
    }
  }, [classId, error, hasLegacyNotes, isLoading])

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
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#5f6368]">Class notes</p>
              <div className="mt-2 flex items-center gap-1">
                <h2 className="min-w-0 break-words text-2xl font-semibold text-[#202124]">
                  {classItem.class_name || 'Scheduled class'}
                </h2>
                <ClassNameEditor
                  classItem={classItem}
                  isTutor={isTutor}
                  onUpdated={(updatedClass) => {
                    setClassItem(updatedClass)
                    onClassUpdated(updatedClass)
                  }}
                />
              </div>
            </div>
            {hasLegacyNotes ? (
              <button
                type="button"
                onClick={addPage}
                className="rounded-md border border-[#dadce0] px-3 py-2 text-sm font-medium text-[#3c4043] transition hover:bg-[#f8f9fa]"
              >
                Add a page
              </button>
            ) : (
              <button
                type="button"
                disabled={!provider || !isCollaborationSynced}
                onClick={() => {
                  const pageId = `page-${crypto.randomUUID()}`
                  provider.document.getMap('notebook_pages').set(pageId, { order: Date.now() })
                }}
                className="rounded-md border border-[#dadce0] px-3 py-2 text-sm font-medium text-[#3c4043] transition hover:bg-[#f8f9fa] disabled:cursor-wait disabled:opacity-50"
              >
                Add a page
              </button>
            )}
          </div>

          {hasLegacyNotes ? (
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
                    <p className="text-xs text-[#77779f]">Existing saved notes are not live-collaborative.</p>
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
          ) : collaborationError ? (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
              Could not connect to live class notes: {collaborationError}
            </p>
          ) : (
            <div className="space-y-4">
              <p role="status" className="text-sm text-[#5f6368]">
                {isCollaborationSynced && collaborationStatus === 'connected'
                  ? 'Live collaboration connected.'
                  : `Live collaboration ${collaborationStatus}.`}
              </p>
              {!provider || collaborativePages.length === 0 ? (
                <p role="status" className="rounded-lg border border-dashed border-[#dadce0] px-5 py-8 text-center text-sm text-[#5f6368]">
                  Preparing the first shared page…
                </p>
              ) : (
                collaborativePages.map((page, index) => (
                  <CollaborativeNotePage
                    key={page.id}
                    document={provider.document}
                    pageId={page.id}
                    pageNumber={index + 1}
                  />
                ))
              )}
            </div>
          )}
        </>
      )}
    </section>
  )
}

export default NotebookClassContent
