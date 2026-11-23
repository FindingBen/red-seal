import { useEffect, useRef } from 'react'

function StudentActivationModal({ studentName, error, isActivating, onClose, onConfirm }) {
  const dialogRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    dialog?.showModal()

    return () => {
      if (dialog?.open) dialog.close()
    }
  }, [])

  return (
    <dialog
      ref={dialogRef}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-xl border border-[#e4e4f5] bg-white p-0 text-[#292966] shadow-xl backdrop:bg-[#292966]/40"
      aria-labelledby="student-activation-title"
      aria-describedby="student-activation-description"
    >
      <div className="p-6">
        <h2 id="student-activation-title" className="font-serif text-xl font-semibold">Activate student?</h2>
        <p id="student-activation-description" className="mt-2 text-sm leading-6 text-[#77779f]">
          Do you want to activate {studentName}’s account?
        </p>
        {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            disabled={isActivating}
            onClick={onClose}
            className="rounded-md border border-[#dadaed] px-4 py-2 text-sm font-semibold text-[#5c5c99] transition hover:bg-[#eeeeff] disabled:opacity-60"
          >
            No
          </button>
          <button
            type="button"
            disabled={isActivating}
            onClick={onConfirm}
            autoFocus
            className="rounded-md bg-[#292966] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#5c5c99] disabled:cursor-wait disabled:opacity-60"
          >
            {isActivating ? 'Activating...' : 'Yes, activate'}
          </button>
        </div>
      </div>
    </dialog>
  )
}

export default StudentActivationModal
