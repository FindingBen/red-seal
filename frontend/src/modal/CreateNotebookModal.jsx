import { useEffect, useRef, useState } from 'react'
import { createNotebook } from '../service/class_api.js'

function getErrorMessage(error) {
  return error.response?.data?.detail
    || error.response?.data?.error
    || error.response?.data?.message
    || error.message
    || 'Could not create the notebook.'
}

function CreateNotebookModal({ student, studentId, tutorId, onClose, onCreated }) {
  const dialogRef = useRef(null)
  const [error, setError] = useState('')
  const [isCreating, setIsCreating] = useState(false)

  useEffect(() => {
    const dialog = dialogRef.current
    dialog?.showModal()
    return () => {
      if (dialog?.open) dialog.close()
    }
  }, [])

  async function handleCreate() {
    if (!studentId || !tutorId) {
      setError('The student or tutor account ID is missing, so the notebook cannot be created.')
      return
    }

    setError('')
    setIsCreating(true)
    try {
      const notebook = await createNotebook({ student: studentId, tutor: tutorId })
      onCreated(notebook || { student: studentId, tutor: tutorId })
      onClose()
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setIsCreating(false)
    }
  }

  function handleCancel(event) {
    event.preventDefault()
    if (!isCreating) onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      onCancel={handleCancel}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-xl border border-[#e4e4f5] bg-white p-0 text-[#292966] shadow-xl backdrop:bg-[#292966]/40"
      aria-labelledby="create-notebook-title"
    >
      <div className="border-b border-[#e4e4f5] px-6 py-5">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#5c5c99]">Student workspace</p>
        <h2 id="create-notebook-title" className="mt-1 font-serif text-2xl font-semibold">Create a notebook?</h2>
      </div>

      <div className="space-y-4 px-6 py-6">
        <p className="text-sm leading-6 text-[#5c5c99]">
          Are you sure you want to create a notebook for <span className="font-semibold text-[#292966]">{student.name}</span>?
          The notebook will be available to you and your student.
        </p>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      </div>

      <div className="flex justify-end gap-3 border-t border-[#e4e4f5] bg-[#fcfcff] px-6 py-4">
        <button
          type="button"
          onClick={onClose}
          disabled={isCreating}
          className="rounded-lg border border-[#dadaed] px-4 py-2.5 text-sm font-semibold text-[#5c5c99] transition hover:bg-[#eeeeff] disabled:opacity-60"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleCreate}
          disabled={isCreating}
          className="rounded-lg bg-[#292966] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#5c5c99] disabled:cursor-wait disabled:opacity-70"
        >
          {isCreating ? 'Creating...' : 'Create notebook'}
        </button>
      </div>
    </dialog>
  )
}

export default CreateNotebookModal
