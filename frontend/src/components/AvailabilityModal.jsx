import { useEffect, useRef, useState } from 'react'
import { WEEKDAYS } from '../dateFunctionality/dateFunctionality.js'

function getToday() {
  const today = new Date()
  return getDateKey(today)
}

function getDateKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function formatSelectedDate(date) {
  return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}

function getDuration(startTime, endTime) {
  const [startHour, startMinute] = startTime.split(':').map(Number)
  const [endHour, endMinute] = endTime.split(':').map(Number)
  const minutes = endHour * 60 + endMinute - (startHour * 60 + startMinute)
  const hours = String(Math.floor(minutes / 60)).padStart(2, '0')
  const remainingMinutes = String(minutes % 60).padStart(2, '0')
  return `${hours}:${remainingMinutes}:00`
}

function AvailabilityModal({ error, isSubmitting, onClose, onCreate }) {
  const dialogRef = useRef(null)
  const [dates, setDates] = useState(() => [getToday()])
  const [selectedDate, setSelectedDate] = useState(getToday)
  const [timeRanges, setTimeRanges] = useState(() => ({
    [getToday()]: { startTime: '09:00', endTime: '10:00' },
  }))
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const today = new Date()
    return new Date(today.getFullYear(), today.getMonth(), 1)
  })
  const [isAvailable, setIsAvailable] = useState(false)
  const [scheduleName, setScheduleName] = useState('Appointment')
  const today = getToday()
  const selectedTimeRange = timeRanges[selectedDate] || { startTime: '09:00', endTime: '10:00' }
  const hasInvalidTimeRanges = dates.some((date) => {
    const timeRange = timeRanges[date] || { startTime: '09:00', endTime: '10:00' }
    return timeRange.endTime <= timeRange.startTime
  })
  const firstDayOffset = (calendarMonth.getDay() + 6) % 7
  const daysInMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 0).getDate()
  const calendarDays = [
    ...Array(firstDayOffset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, index) => (
      new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), index + 1)
    )),
  ]
  const currentMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)

  useEffect(() => {
    const dialog = dialogRef.current
    dialog?.showModal()
    return () => {
      if (dialog?.open) dialog.close()
    }
  }, [])

  function changeMonth(offset) {
    setCalendarMonth((month) => new Date(month.getFullYear(), month.getMonth() + offset, 1))
  }

  function selectDate(date) {
    const dateKey = getDateKey(date)
    if (dateKey < today) return

    setDates((selectedDates) => (
      selectedDates.includes(dateKey) ? selectedDates : [...selectedDates, dateKey].sort()
    ))
    setSelectedDate(dateKey)
    setTimeRanges((currentRanges) => ({
      ...currentRanges,
      [dateKey]: currentRanges[dateKey] || { startTime: '09:00', endTime: '10:00' },
    }))
  }

  function removeDate(date) {
    const remainingDates = dates.filter((selectedDate) => selectedDate !== date)
    setDates(remainingDates)
    if (selectedDate === date) setSelectedDate(remainingDates[0] || '')
  }

  function updateTimeRange(field, value) {
    setTimeRanges((currentRanges) => ({
      ...currentRanges,
      [selectedDate]: {
        ...(currentRanges[selectedDate] || { startTime: '09:00', endTime: '10:00' }),
        [field]: value,
      },
    }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (dates.length === 0 || hasInvalidTimeRanges || !scheduleName.trim()) return

    const failedDates = await onCreate({
      availabilityEntries: dates.map((date) => {
        const timeRange = timeRanges[date] || { startTime: '09:00', endTime: '10:00' }
        return {
          date,
          startTime: timeRange.startTime,
          duration: getDuration(timeRange.startTime, timeRange.endTime),
        }
      }),
      scheduleName,
      isAvailable,
    })
    setDates(failedDates.map(({ date }) => date))
    if (failedDates.length > 0 && !failedDates.some(({ date }) => date === selectedDate)) {
      setSelectedDate(failedDates[0].date)
    }
    if (failedDates.length === 0) onClose()
  }

  function handleCancel(event) {
    event.preventDefault()
    onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      onCancel={handleCancel}
      className="m-auto w-[calc(100%-2rem)] max-w-3xl rounded-lg border border-[#e4e4f5] bg-white p-0 text-[#292966] shadow-xl backdrop:bg-[#292966]/40"
      aria-labelledby="availability-title"
    >
      <form onSubmit={handleSubmit}>
        <div className="border-b border-[#e4e4f5] px-6 py-5">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#5c5c99]">Tutor schedule</p>
          <h2 id="availability-title" className="mt-1 font-serif text-2xl font-semibold">Create availability</h2>
        </div>

        <div className="space-y-5 px-6 py-6">
          <div className="grid gap-5 md:grid-cols-[1.1fr_0.9fr]">
            <section className="rounded-lg border border-[#e4e4f5] bg-[#fcfcff] p-4" aria-labelledby="availability-calendar-title">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h3 id="availability-calendar-title" className="font-semibold">
                  {calendarMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
                </h3>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => changeMonth(-1)}
                    disabled={calendarMonth <= currentMonth}
                    aria-label="Previous month"
                    className="flex h-8 w-8 items-center justify-center rounded-md border border-[#dadaed] text-[#5c5c99] transition hover:bg-[#eeeeff] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <span aria-hidden="true">‹</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => changeMonth(1)}
                    aria-label="Next month"
                    className="flex h-8 w-8 items-center justify-center rounded-md border border-[#dadaed] text-[#5c5c99] transition hover:bg-[#eeeeff]"
                  >
                    <span aria-hidden="true">›</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 text-center text-xs font-semibold text-[#77779f]" aria-hidden="true">
                {WEEKDAYS.map((day) => <span key={day} className="py-2">{day}</span>)}
              </div>
              <div className="grid grid-cols-7 gap-1" aria-label="Choose availability dates">
                {calendarDays.map((date, index) => {
                  if (!date) return <span key={`empty-${index}`} aria-hidden="true" />

                  const dateKey = getDateKey(date)
                  const isSelected = dates.includes(dateKey)
                  const isActiveDate = dateKey === selectedDate
                  const isPast = dateKey < today
                  const isToday = dateKey === today

                  return (
                    <button
                      key={dateKey}
                      type="button"
                      disabled={isPast}
                      aria-pressed={isSelected}
                      aria-label={date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                      onClick={() => selectDate(date)}
                      className={`flex aspect-square items-center justify-center rounded-lg text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c5c99] disabled:cursor-not-allowed disabled:text-[#c5c5d6] ${
                        isActiveDate
                          ? 'bg-[#292966] text-white hover:bg-[#5c5c99]'
                          : isSelected
                            ? 'bg-[#eeeeff] text-[#292966] hover:bg-[#dadaed]'
                            : isToday
                              ? 'border border-[#5c5c99] text-[#292966] hover:bg-[#eeeeff]'
                              : 'text-[#3f3f70] hover:bg-[#eeeeff]'
                      }`}
                    >
                      {date.getDate()}
                    </button>
                  )
                })}
              </div>
              <p className="mt-4 text-xs leading-5 text-[#77779f]">
                Select dates on the calendar, then choose a separate time range for each one.
              </p>
            </section>

            <section aria-labelledby="availability-hours-title">
              <div className="mb-4">
                <h3 id="availability-hours-title" className="font-semibold">
                  {selectedDate ? `Hours for ${formatSelectedDate(selectedDate)}` : 'Choose hours'}
                </h3>
                <p className="mt-1 text-xs text-[#77779f]">
                  {dates.length === 0
                    ? 'Select a date on the calendar first.'
                    : `${dates.length} ${dates.length === 1 ? 'date' : 'dates'} selected`}
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-1">
                <div>
                  <label htmlFor="availability-start-time" className="mb-2 block text-sm font-semibold">Start time</label>
                  <input
                    id="availability-start-time"
                    type="time"
                    required
                    disabled={!selectedDate}
                    value={selectedTimeRange.startTime}
                    onChange={(event) => updateTimeRange('startTime', event.target.value)}
                    className="w-full rounded-md border border-[#dadaed] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#5c5c99] focus:ring-2 focus:ring-[#ccccff]/50"
                  />
                </div>
                <div>
                  <label htmlFor="availability-end-time" className="mb-2 block text-sm font-semibold">End time</label>
                  <input
                    id="availability-end-time"
                    type="time"
                    required
                    disabled={!selectedDate}
                    value={selectedTimeRange.endTime}
                    onChange={(event) => updateTimeRange('endTime', event.target.value)}
                    className="w-full rounded-md border border-[#dadaed] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#5c5c99] focus:ring-2 focus:ring-[#ccccff]/50"
                  />
                </div>
              </div>
              {dates.length > 0 && (
                <ul className="mt-4 flex flex-wrap gap-2" aria-label="Selected dates">
                  {dates.map((date) => (
                    <li key={date} className="flex items-center overflow-hidden rounded-full bg-[#eeeeff] text-xs font-medium text-[#292966]">
                      <button
                        type="button"
                        onClick={() => {
                          const [year, month, day] = date.split('-').map(Number)
                          selectDate(new Date(year, month - 1, day))
                        }}
                        aria-current={date === selectedDate ? 'date' : undefined}
                        className="px-3 py-1.5 hover:bg-[#dadaed]"
                      >
                        {formatSelectedDate(date)}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeDate(date)}
                        aria-label={`Remove ${formatSelectedDate(date)}`}
                        className="px-2 py-1.5 hover:bg-[#dadaed]"
                      >
                        <span aria-hidden="true">×</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="availability-name" className="mb-2 block text-sm font-semibold">Schedule name</label>
              <input
                id="availability-name"
                type="text"
                required
                maxLength={150}
                value={scheduleName}
                onChange={(event) => setScheduleName(event.target.value)}
                className="w-full rounded-md border border-[#dadaed] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#5c5c99] focus:ring-2 focus:ring-[#ccccff]/50"
              />
            </div>

            <label className="flex items-start gap-3 rounded-md border border-[#e4e4f5] p-3 text-sm">
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(event) => setIsAvailable(event.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#292966]"
              />
              <span>
                <span className="block font-semibold">Mark this time as available</span>
                <span className="mt-1 block text-xs text-[#77779f]">
                  {isAvailable ? 'Tutors can be booked during this time.' : 'This time will be blocked out.'}
                </span>
              </span>
            </label>
          </div>

          {hasInvalidTimeRanges && (
            <p role="alert" className="text-sm text-red-700">
              End time must be after start time for each selected date.
            </p>
          )}
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        </div>

        <div className="flex justify-end gap-3 border-t border-[#e4e4f5] bg-[#fcfcff] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-md border border-[#dadaed] px-4 py-2 text-sm font-semibold text-[#5c5c99] transition hover:bg-[#eeeeff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c5c99] disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting || dates.length === 0 || hasInvalidTimeRanges || !scheduleName.trim()}
            className="rounded-md bg-[#292966] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#5c5c99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c5c99] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSubmitting ? 'Saving...' : 'Save availability'}
          </button>
        </div>
      </form>
    </dialog>
  )
}

export default AvailabilityModal
