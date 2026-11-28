import { useEffect, useRef, useState } from 'react'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function getDateKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function getDateFromValue(value) {
  const date = value ? new Date(value) : new Date()
  return Number.isNaN(date.getTime()) ? new Date() : date
}

function DateTimePicker({ id, value, onChange, min }) {
  const pickerRef = useRef(null)
  const selectedDate = getDateFromValue(value)
  const selectedDateKey = getDateKey(selectedDate)
  const selectedTime = value?.slice(11, 16) || '09:00'
  const minimumDate = min ? new Date(min) : null
  const minimumDateKey = minimumDate && !Number.isNaN(minimumDate.getTime())
    ? getDateKey(minimumDate)
    : ''
  const minimumTime = minimumDateKey === selectedDateKey ? min.slice(11, 16) : undefined
  const [isOpen, setIsOpen] = useState(false)
  const [calendarMonth, setCalendarMonth] = useState(
    () => new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1),
  )

  useEffect(() => {
    if (!isOpen) return undefined

    function closeOnOutsideClick(event) {
      if (!pickerRef.current?.contains(event.target)) setIsOpen(false)
    }

    function closeOnEscape(event) {
      if (event.key === 'Escape') setIsOpen(false)
    }

    document.addEventListener('pointerdown', closeOnOutsideClick)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [isOpen])

  const firstDayOffset = (calendarMonth.getDay() + 6) % 7
  const daysInMonth = new Date(
    calendarMonth.getFullYear(),
    calendarMonth.getMonth() + 1,
    0,
  ).getDate()
  const calendarDays = [
    ...Array(firstDayOffset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, index) => (
      new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), index + 1)
    )),
  ]
  const todayKey = getDateKey(new Date())
  const minimumMonth = minimumDateKey
    ? new Date(minimumDate.getFullYear(), minimumDate.getMonth(), 1)
    : null
  const canGoToPreviousMonth = !minimumMonth || calendarMonth > minimumMonth
  const formattedDate = selectedDate.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })

  function changeMonth(offset) {
    setCalendarMonth((month) => new Date(month.getFullYear(), month.getMonth() + offset, 1))
  }

  function selectDate(date) {
    const dateKey = getDateKey(date)
    if (minimumDateKey && dateKey < minimumDateKey) return

    const time = minimumDateKey === dateKey && selectedTime < min.slice(11, 16)
      ? min.slice(11, 16)
      : selectedTime
    onChange(`${dateKey}T${time}`)
  }

  function selectTime(time) {
    if (!time) return
    if (minimumTime && time < minimumTime) return
    onChange(`${selectedDateKey}T${time}`)
  }

  return (
    <div ref={pickerRef} className="relative">
      <button
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls={`${id}-popover`}
        onClick={() => setIsOpen((open) => !open)}
        className="flex w-full items-center justify-between gap-3 rounded-lg border border-gray-300 bg-white px-3.5 py-3 text-left text-sm text-gray-900 shadow-sm transition hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c5c99]"
      >
        <span className="flex min-w-0 items-center gap-3">
          <svg className="h-5 w-5 shrink-0 text-[#5c5c99]" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path fillRule="evenodd" d="M5.75 2a.75.75 0 0 1 .75.75V4h7V2.75a.75.75 0 0 1 1.5 0V4h.75A2.25 2.25 0 0 1 18 6.25v9.5A2.25 2.25 0 0 1 15.75 18h-11.5A2.25 2.25 0 0 1 2 15.75v-9.5A2.25 2.25 0 0 1 4.25 4H5V2.75A.75.75 0 0 1 5.75 2ZM3.5 8v7.75c0 .414.336.75.75.75h11.5a.75.75 0 0 0 .75-.75V8h-13Z" clipRule="evenodd" />
          </svg>
          <span className="truncate font-medium">{formattedDate}</span>
        </span>
        <span className="shrink-0 rounded-md bg-gray-100 px-2.5 py-1.5 font-semibold text-gray-700">
          {selectedTime}
        </span>
      </button>

      {isOpen && (
        <div
          id={`${id}-popover`}
          role="dialog"
          aria-label="Choose date and time"
          className="mt-2 w-full max-w-[21rem] rounded-xl border border-gray-200 bg-white p-4 text-gray-900 shadow-lg"
        >
          <div className="mb-4 flex items-center justify-between">
            <button
              type="button"
              onClick={() => changeMonth(-1)}
              disabled={!canGoToPreviousMonth}
              aria-label="Previous month"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-600 transition hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-[#5c5c99] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path fillRule="evenodd" d="M12.78 4.22a.75.75 0 0 1 0 1.06L8.06 10l4.72 4.72a.75.75 0 1 1-1.06 1.06l-5.25-5.25a.75.75 0 0 1 0-1.06l5.25-5.25a.75.75 0 0 1 1.06 0Z" clipRule="evenodd" />
              </svg>
            </button>
            <h3 className="text-sm font-semibold">
              {calendarMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
            </h3>
            <button
              type="button"
              onClick={() => changeMonth(1)}
              aria-label="Next month"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-600 transition hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-[#5c5c99]"
            >
              <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path fillRule="evenodd" d="M7.22 4.22a.75.75 0 0 1 1.06 0l5.25 5.25a.75.75 0 0 1 0 1.06l-5.25 5.25a.75.75 0 1 1-1.06-1.06L11.94 10 7.22 5.28a.75.75 0 0 1 0-1.06Z" clipRule="evenodd" />
              </svg>
            </button>
          </div>

          <div className="mb-1 grid grid-cols-7 text-center text-xs font-medium text-gray-500" aria-hidden="true">
            {WEEKDAYS.map((day) => <span key={day} className="py-2">{day}</span>)}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((date, index) => {
              if (!date) return <span key={`empty-${index}`} aria-hidden="true" />

              const dateKey = getDateKey(date)
              const isSelected = dateKey === selectedDateKey
              const isToday = dateKey === todayKey
              const isBeforeMinimum = Boolean(minimumDateKey && dateKey < minimumDateKey)

              return (
                <button
                  key={dateKey}
                  type="button"
                  disabled={isBeforeMinimum}
                  aria-pressed={isSelected}
                  aria-label={date.toLocaleDateString(undefined, {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                  onClick={() => selectDate(date)}
                  className={`flex h-9 w-9 items-center justify-center justify-self-center rounded-lg text-sm transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#5c5c99] disabled:cursor-not-allowed disabled:text-gray-300 ${
                    isSelected
                      ? 'bg-[#292966] font-semibold text-white hover:bg-[#45458c]'
                      : isToday
                        ? 'border border-[#5c5c99] font-semibold text-[#292966] hover:bg-[#eeeeff]'
                        : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  {date.getDate()}
                </button>
              )
            })}
          </div>

          <div className="mt-4 border-t border-gray-100 pt-4">
            <label htmlFor={`${id}-time`} className="mb-2 block text-xs font-semibold uppercase tracking-wide text-gray-500">
              Time
            </label>
            <input
              id={`${id}-time`}
              type="time"
              required
              min={minimumTime}
              value={selectedTime}
              onChange={(event) => selectTime(event.target.value)}
              className="w-full rounded-lg border border-gray-300 bg-gray-50 px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-[#5c5c99] focus:ring-2 focus:ring-[#ccccff]/50"
            />
          </div>
        </div>
      )}
    </div>
  )
}

export default DateTimePicker
