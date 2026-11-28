import { useEffect, useRef, useState } from 'react'
import { updateClassName } from '../service/class_api.js'
import { getScheduleErrorMessage } from '../dateFunctionality/dateFunctionality.js'

function ClassNameEditor({ classItem, isTutor, onUpdated }) {
  const dialogRef = useRef(null)
  const titleId = `edit-class-name-title-${classItem.class_id}`
  const inputId = `edit-class-name-${classItem.class_id}`
  const [isOpen, setIsOpen] = useState(false)
  const [className, setClassName] = useState(classItem.class_name || '')
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (isOpen && dialog && !dialog.open) dialog.showModal()
    if (!isOpen && dialog?.open) dialog.close()

    return () => {
      if (dialog?.open) dialog.close()
    }
  }, [isOpen])

  if (!isTutor) return null

  function openEditor() {
    setClassName(classItem.class_name || '')
    setError('')
    setIsOpen(true)
  }

  function closeEditor(event) {
    event?.preventDefault()
    if (isSaving) return
    setIsOpen(false)
  }

  async function saveClassName(event) {
    event.preventDefault()
    const trimmedName = className.trim()
    if (!trimmedName) {
      setError('Enter a class name.')
      return
    }

    setIsSaving(true)
    setError('')
    try {
      const response = await updateClassName(classItem.class_id, trimmedName)
      const returnedClass = response?.class && typeof response.class === 'object'
        ? response.class
        : response
      const updatedClass = {
        ...classItem,
        ...(returnedClass && typeof returnedClass === 'object' ? returnedClass : {}),
        class_name: typeof returnedClass?.class_name === 'string'
          ? returnedClass.class_name
          : trimmedName,
      }
      onUpdated(updatedClass)
      setIsOpen(false)
    } catch (requestError) {
      setError(getScheduleErrorMessage(requestError))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={openEditor}
        aria-label={`Edit class name: ${classItem.class_name || 'Scheduled class'}`}
        title="Edit class name"
        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#5c5c99] transition hover:bg-[#eeeeff] hover:text-[#292966] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c5c99]"
      >
        <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden="true">
          <path d="M13.586 3.586a2 2 0 0 1 2.828 2.828l-8.5 8.5a2 2 0 0 1-.878.513l-3.1.886a.75.75 0 0 1-.927-.927l.886-3.1a2 2 0 0 1 .513-.878l8.5-8.5ZM12.525 5.707l1.768 1.768 1.06-1.06a.5.5 0 0 0-.707-.708l-2.121 2.121Z" />
          <path d="M4.5 16.25h11a.75.75 0 0 1 0 1.5h-11a.75.75 0 0 1 0-1.5Z" />
        </svg>
      </button>

      {isOpen && (
        <dialog
          ref={dialogRef}
          onCancel={closeEditor}
          className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-[#e4e4f5] bg-white p-0 text-[#292966] shadow-xl backdrop:bg-[#292966]/40"
          aria-labelledby={titleId}
        >
          <form onSubmit={saveClassName}>
            <div className="border-b border-[#e4e4f5] px-5 py-4">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#5c5c99]">Class settings</p>
              <h2 id={titleId} className="mt-1 font-serif text-xl font-semibold">Rename class</h2>
            </div>
            <div className="space-y-2 px-5 py-5">
              <label htmlFor={inputId} className="block text-sm font-semibold">Class name</label>
              <input
                id={inputId}
                type="text"
                autoFocus
                required
                value={className}
                onChange={(event) => setClassName(event.target.value)}
                className="w-full rounded-md border border-[#dadaed] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#5c5c99] focus:ring-2 focus:ring-[#ccccff]/50"
              />
              {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            </div>
            <div className="flex justify-end gap-2 border-t border-[#e4e4f5] bg-[#fcfcff] px-5 py-4">
              <button
                type="button"
                onClick={closeEditor}
                disabled={isSaving}
                className="rounded-md border border-[#dadaed] px-3 py-2 text-sm font-semibold text-[#5c5c99] transition hover:bg-[#eeeeff] disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving || !className.trim()}
                className="rounded-md bg-[#292966] px-3 py-2 text-sm font-semibold text-white transition hover:bg-[#5c5c99] disabled:cursor-wait disabled:opacity-60"
              >
                {isSaving ? 'Saving...' : 'Save name'}
              </button>
            </div>
          </form>
        </dialog>
      )}
    </>
  )
}

export default ClassNameEditor
