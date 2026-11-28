import { useEffect, useRef, useState } from 'react'
import DateTimePicker from './DateTimePicker.jsx'
import { parseDurationMinutes } from '../dateFunctionality/dateFunctionality.js'

function toLocalDateTime(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  return localDate.toISOString().slice(0, 16)
}

function formatDuration(minutes) {
  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60
  return `${String(hours).padStart(2, '0')}:${String(remainingMinutes).padStart(2, '0')}:00`
}

function ScheduleEditModal({ schedule, error, isSubmitting, onClose, onSave, onCancelClass }) {
  const dialogRef = useRef(null)
  const isClass = schedule.type === 'class'
  const item = schedule.item
  const [dateTime, setDateTime] = useState(() => toLocalDateTime(item.scheduled_date || item.date_of))
  const [durationMinutes, setDurationMinutes] = useState(() => parseDurationMinutes(item.duration))
  const [scheduleName, setScheduleName] = useState(item.schedule_name || '')
  const [activityType, setActivityType] = useState(item.activity_type || 'available')
  const isValidDateTime = dateTime && !Number.isNaN(new Date(dateTime).getTime())
  const isValidDuration = Number.isInteger(durationMinutes) && durationMinutes >= 1 && durationMinutes <= 1440

  useEffect(() => {
    const dialog = dialogRef.current
    dialog?.showModal()
    return () => {
      if (dialog?.open) dialog.close()
    }
  }, [])

  function handleSubmit(event) {
    event.preventDefault()
    if (!isValidDateTime || (!isClass && (!scheduleName.trim() || !isValidDuration))) return

    const dateOf = new Date(dateTime).toISOString()
    onSave(isClass
      ? { date_of: dateOf }
      : {
        schedule_name: scheduleName.trim(),
        activity_type: activityType,
        date_of: dateOf,
        duration: formatDuration(durationMinutes),
      })
  }

  function handleCancel(event) {
    event.preventDefault()
    onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      onCancel={handleCancel}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-xl border border-[#e4e4f5] bg-white p-0 text-[#292966] shadow-xl backdrop:bg-[#292966]/40"
      aria-labelledby="schedule-edit-title"
    >
      <form onSubmit={handleSubmit}>
        <div className="border-b border-[#e4e4f5] px-5 py-4">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#5c5c99]">Tutor schedule</p>
          <h2 id="schedule-edit-title" className="mt-1 font-serif text-xl font-semibold">
            {isClass ? 'Reschedule class' : 'Edit availability'}
          </h2>
          {isClass && (
            <p className="mt-1 truncate text-sm text-[#77779f]">
              {schedule.label || 'Scheduled class'}
            </p>
          )}
        </div>

        <div className="space-y-4 px-5 py-5">
          <div>
            <label htmlFor="schedule-edit-date" className="mb-1.5 block text-sm font-semibold">
              {isClass ? 'New date and time' : 'Date and time'}
            </label>
            <DateTimePicker
              id="schedule-edit-date"
              value={dateTime}
              onChange={setDateTime}
            />
          </div>

          {!isClass && (
            <>
              <div>
                <label htmlFor="schedule-edit-name" className="mb-1.5 block text-sm font-semibold">
                  Schedule name
                </label>
                <input
                  id="schedule-edit-name"
                  type="text"
                  required
                  maxLength={150}
                  value={scheduleName}
                  onChange={(event) => setScheduleName(event.target.value)}
                  className="w-full rounded-md border border-[#dadaed] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#5c5c99] focus:ring-2 focus:ring-[#ccccff]/50"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="schedule-edit-duration" className="mb-1.5 block text-sm font-semibold">
                    Duration (minutes)
                  </label>
                  <input
                    id="schedule-edit-duration"
                    type="number"
                    min="1"
                    max="1440"
                    step="1"
                    required
                    value={durationMinutes}
                    onChange={(event) => setDurationMinutes(Number(event.target.value))}
                    className="w-full rounded-md border border-[#dadaed] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#5c5c99] focus:ring-2 focus:ring-[#ccccff]/50"
                  />
                </div>
                <div>
                  <label htmlFor="schedule-edit-type" className="mb-1.5 block text-sm font-semibold">
                    Schedule type
                  </label>
                  <select
                    id="schedule-edit-type"
                    value={activityType}
                    onChange={(event) => setActivityType(event.target.value)}
                    className="w-full rounded-md border border-[#dadaed] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#5c5c99] focus:ring-2 focus:ring-[#ccccff]/50"
                  >
                    <option value="available">Available</option>
                    <option value="unavailable">Unavailable</option>
                  </select>
                </div>
              </div>
            </>
          )}

          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        </div>

        <div className="flex flex-wrap justify-end gap-2 border-t border-[#e4e4f5] bg-[#fcfcff] px-5 py-4">
          {isClass && (
            <button
              type="button"
              onClick={onCancelClass}
              disabled={isSubmitting}
              className="mr-auto rounded-md border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-wait disabled:opacity-60"
            >
              {isSubmitting ? 'Updating...' : 'Cancel class'}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-md border border-[#dadaed] px-3 py-2 text-sm font-semibold text-[#5c5c99] transition hover:bg-[#eeeeff] disabled:opacity-60"
          >
            Close
          </button>
          <button
            type="submit"
            disabled={isSubmitting || !isValidDateTime || (!isClass && (!scheduleName.trim() || !isValidDuration))}
            className="rounded-md bg-[#292966] px-3 py-2 text-sm font-semibold text-white transition hover:bg-[#5c5c99] disabled:cursor-wait disabled:opacity-60"
          >
            {isSubmitting ? 'Saving...' : isClass ? 'Reschedule' : 'Save changes'}
          </button>
        </div>
      </form>
    </dialog>
  )
}

export default ScheduleEditModal
