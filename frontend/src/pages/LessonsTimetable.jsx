import { useEffect, useState } from 'react'
import AvailabilityModal from '../components/AvailabilityModal.jsx'
import ScheduleEditModal from '../components/ScheduleEditModal.jsx'
import ScheduleClassModal from '../modal/ScheduleClassModal.jsx'
import TutorScheduleClassModal from '../modal/TutorScheduleClassModal.jsx'
import { getMe, getWallet } from '../service/account_api.js'
import { getClasses } from '../service/class_api.js'
import {
  createSchedule,
  createTutorBooking,
  createAvailability,
  getAvailability,
  getBookedSessions,
  updateSchedule,
} from '../service/schedule_api.js'
import { tokenService } from '../service/token/tokenService.js'
import {
  formatDate,
  formatTime,
  getDateKey,
  getScheduleErrorMessage,
  getStartOfWeek,
  getWeekDays,
  GRID_END_MINUTES,
  GRID_START_MINUTES,
  normalizeAvailability,
  normalizeBookedSessions,
  normalizeClasses,
  parseDurationMinutes,
  SLOT_HEIGHT,
  TIME_SLOTS,
  WEEKDAYS,
} from '../dateFunctionality/dateFunctionality.js'

function getProfileName(profile) {
  if (!profile) return ''

  const name = profile.full_name
    || profile.name
    || [profile.first_name, profile.last_name].filter(Boolean).join(' ')

  return typeof name === 'string' ? name.trim() : ''
}

function getClassNameForUser(account, tokenUser) {
  return getProfileName(account)
    || getProfileName(tokenUser)
    || account?.email?.trim()
    || tokenUser?.email?.trim()
    || ''
}

function hasSameAccountId(firstId, secondId) {
  return firstId !== undefined
    && firstId !== null
    && secondId !== undefined
    && secondId !== null
    && String(firstId) === String(secondId)
}

function getClassOwnerId(classItem) {
  return classItem.student_account_id
    ?? classItem.account_id
    ?? classItem.student?.account_id
}

function getScheduleId(item) {
  return item?.schedule_id ?? item?.availability_id
}

function isCancelled(item) {
  return typeof item.status === 'string' && item.status.toLowerCase() === 'cancelled'
}

function toLocalDateTimeInput(date) {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  return localDate.toISOString().slice(0, 16)
}

function EditIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-3.5 w-3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11.5 4.5 15.5 8.5M3.5 16.5l3.8-.8L16 7a2.1 2.1 0 0 0-3-3l-8.7 8.7-.8 3.8Z" />
    </svg>
  )
}

function LessonsTimetable({ onBuyClasses, isStartingCheckout }) {
  const [classes, setClasses] = useState([])
  const [classesError, setClassesError] = useState('')
  const [bookedSessions, setBookedSessions] = useState([])
  const [bookedSessionsError, setBookedSessionsError] = useState('')
  const [currentAccountId, setCurrentAccountId] = useState(null)
  const [currentAccount, setCurrentAccount] = useState(null)
  const [accountError, setAccountError] = useState('')
  const [isLoadingAccount, setIsLoadingAccount] = useState(true)
  const [availableClassCredits, setAvailableClassCredits] = useState(null)
  const [classCreditsError, setClassCreditsError] = useState('')
  const [isLoadingClassCredits, setIsLoadingClassCredits] = useState(true)
  const [availability, setAvailability] = useState([])
  const [availabilityLoadError, setAvailabilityLoadError] = useState('')
  const [weekStart, setWeekStart] = useState(() => getStartOfWeek(new Date()))
  const [selectedDate, setSelectedDate] = useState(() => new Date())
  const [confirmation, setConfirmation] = useState('')
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false)
  const [isTutorScheduleModalOpen, setIsTutorScheduleModalOpen] = useState(false)
  const [tutorScheduleDateTime, setTutorScheduleDateTime] = useState('')
  const [isScheduling, setIsScheduling] = useState(false)
  const [scheduleError, setScheduleError] = useState('')
  const [isAvailabilityModalOpen, setIsAvailabilityModalOpen] = useState(false)
  const [isCreatingAvailability, setIsCreatingAvailability] = useState(false)
  const [availabilityError, setAvailabilityError] = useState('')
  const [editingSchedule, setEditingSchedule] = useState(null)
  const [scheduleUpdateError, setScheduleUpdateError] = useState('')
  const [isUpdatingSchedule, setIsUpdatingSchedule] = useState(false)
  const weekDays = getWeekDays(weekStart)
  const selectedDateKey = getDateKey(selectedDate)

  const user = tokenService.getUser()
  const isTutor = user?.user_type === 'tutor'

  useEffect(() => {
    let isActive = true

    getMe()
      .then((account) => {
        if (isActive) {
          setCurrentAccount(account)
          setCurrentAccountId(account.id)
        }
      })
      .catch((error) => {
        if (isActive) setAccountError(getScheduleErrorMessage(error))
      })
      .finally(() => {
        if (isActive) setIsLoadingAccount(false)
      })

    if (!isTutor) {
      getWallet()
        .then((wallet) => {
          if (wallet?.available === undefined || wallet.available === null || wallet.available === '') {
            throw new Error('The wallet response is missing the available balance.')
          }

          const available = Number(wallet.available)
          if (!Number.isFinite(available) || available < 0) {
            throw new Error('The wallet response has an invalid available balance.')
          }

          if (isActive) setAvailableClassCredits(available)
        })
        .catch((error) => {
          if (isActive) {
            setClassCreditsError(
              error.response?.data?.detail
                || error.response?.data?.message
                || error.message
                || 'Could not load your class balance.',
            )
          }
        })
        .finally(() => {
          if (isActive) setIsLoadingClassCredits(false)
        })
    } else {
      setIsLoadingClassCredits(false)
    }

    getClasses()
      .then((response) => {
        if (isActive) setClasses(normalizeClasses(response))
      })
      .catch((error) => {
        if (isActive) setClassesError(getScheduleErrorMessage(error))
      })

    getAvailability()
      .then((response) => {
        if (isActive) {
          setAvailability(normalizeAvailability(response))
          setAvailabilityLoadError('')
        }
      })
      .catch((error) => {
        if (isActive) setAvailabilityLoadError(getScheduleErrorMessage(error))
      })

    getBookedSessions()
      .then((response) => {
        if (isActive) {
          setBookedSessions(normalizeBookedSessions(response))
          setBookedSessionsError('')
        }
      })
      .catch((error) => {
        if (isActive) setBookedSessionsError(getScheduleErrorMessage(error))
      })

    return () => {
      isActive = false
    }
  }, [])

  function changeWeek(offset) {
    const nextWeek = new Date(weekStart)
    nextWeek.setDate(nextWeek.getDate() + offset * 7)
    setWeekStart(nextWeek)
    setSelectedDate(nextWeek)
    setConfirmation('')
  }

  function goToThisWeek() {
    const currentDate = new Date()
    setWeekStart(getStartOfWeek(currentDate))
    setSelectedDate(currentDate)
    setConfirmation('')
  }

  function selectDate(date) {
    setSelectedDate(date)
    setConfirmation('')
  }

  function getClassScheduleId(classId, ...records) {
    if (classId === undefined || classId === null || classId === '') return undefined

    const recordScheduleId = records
      .map((record) => record?.schedule_id)
      .find((scheduleId) => scheduleId !== undefined && scheduleId !== null && scheduleId !== '')
    if (recordScheduleId !== undefined) return recordScheduleId

    const matchingSchedule = availability.find((item) => hasSameAccountId(item.class_id, classId))
    return getScheduleId(matchingSchedule)
  }

  function openScheduleEditor(schedule) {
    setScheduleUpdateError('')
    setEditingSchedule(schedule)
  }

  async function refreshCalendarData() {
    const [classesResult, availabilityResult, bookingsResult] = await Promise.allSettled([
      getClasses(),
      getAvailability(),
      getBookedSessions(),
    ])

    if (classesResult.status === 'fulfilled') {
      setClasses(normalizeClasses(classesResult.value))
      setClassesError('')
    } else {
      setClassesError(getScheduleErrorMessage(classesResult.reason))
    }

    if (availabilityResult.status === 'fulfilled') {
      setAvailability(normalizeAvailability(availabilityResult.value))
      setAvailabilityLoadError('')
    } else {
      setAvailabilityLoadError(getScheduleErrorMessage(availabilityResult.reason))
    }

    if (bookingsResult.status === 'fulfilled') {
      setBookedSessions(normalizeBookedSessions(bookingsResult.value))
      setBookedSessionsError('')
    } else {
      setBookedSessionsError(getScheduleErrorMessage(bookingsResult.reason))
    }
  }

  async function saveScheduleEdit(data) {
    if (!editingSchedule) return

    setScheduleUpdateError('')
    setIsUpdatingSchedule(true)
    const payload = editingSchedule.type === 'class'
      ? { class_id: editingSchedule.classId, ...data }
      : data

    try {
      await updateSchedule(editingSchedule.scheduleId, payload)
      setEditingSchedule(null)
      setConfirmation(editingSchedule.type === 'class' ? 'Class rescheduled successfully.' : 'Availability updated.')
      await refreshCalendarData()
    } catch (error) {
      setScheduleUpdateError(getScheduleErrorMessage(error))
    } finally {
      setIsUpdatingSchedule(false)
    }
  }

  async function cancelScheduledClass() {
    if (!editingSchedule || editingSchedule.type !== 'class') return

    setScheduleUpdateError('')
    setIsUpdatingSchedule(true)
    try {
      await updateSchedule(editingSchedule.scheduleId, {
        class_id: editingSchedule.classId,
        status: 'cancelled',
      })
      setEditingSchedule(null)
      setConfirmation('Class cancelled.')
      await refreshCalendarData()
    } catch (error) {
      setScheduleUpdateError(getScheduleErrorMessage(error))
    } finally {
      setIsUpdatingSchedule(false)
    }
  }

  async function scheduleClassForStudent(data) {
    setScheduleError('')
    setIsScheduling(true)

    try {
      await createTutorBooking({
        student: data.student,
        date_of: data.date_of,
        duration: data.duration,
      })
      setIsTutorScheduleModalOpen(false)
      setConfirmation('Class scheduled successfully.')
      await refreshCalendarData()
    } catch (error) {
      setScheduleError(getScheduleErrorMessage(error))
    } finally {
      setIsScheduling(false)
    }
  }

  function openTutorSchedule(date, time) {
    const start = new Date(date)
    const [hour] = time.split(':').map(Number)
    start.setHours(hour, 0, 0, 0)
    setTutorScheduleDateTime(toLocalDateTimeInput(start))
    setScheduleError('')
    setSelectedDate(date)
    setIsTutorScheduleModalOpen(true)
  }

  async function scheduleClass(data) {
    setScheduleError('')
    if (isLoadingClassCredits || classCreditsError || availableClassCredits === null || availableClassCredits <= 0) {
      setScheduleError(
        classCreditsError
          ? 'Your class balance could not be verified. Please try again before booking.'
          : 'You have no class credits. Please buy classes before booking.',
      )
      return
    }

    const className = getClassNameForUser(currentAccount, user)
    if (!className) {
      setScheduleError('Your name or email could not be determined, so the class was not scheduled.')
      return
    }

    setIsScheduling(true)

    try {
      await createSchedule({
        ...data,
        class_name: className,
        account_id: user?.account_id ?? currentAccountId,
      })
      setIsScheduleModalOpen(false)
      setConfirmation('Class scheduled successfully.')
      try {
        setClasses(normalizeClasses(await getClasses()))
        setClassesError('')
      } catch (error) {
        setClassesError(getScheduleErrorMessage(error))
      }
      try {
        setBookedSessions(normalizeBookedSessions(await getBookedSessions()))
        setBookedSessionsError('')
      } catch (error) {
        setBookedSessionsError(getScheduleErrorMessage(error))
      }
    } catch (error) {
      setScheduleError(getScheduleErrorMessage(error))
    } finally {
      setIsScheduling(false)
    }
  }

  async function saveAvailability({ availabilityEntries, scheduleName, isAvailable }) {
    setAvailabilityError('')
    setIsCreatingAvailability(true)

    const failedDates = []

    try {
      for (const { date, startTime, duration } of availabilityEntries) {
        try {
          await createAvailability({
            schedule_name: scheduleName.trim(),
            activity_type: isAvailable ? 'available' : 'unavailable',
            date_of: new Date(`${date}T${startTime}`).toISOString(),
            duration,
          })
        } catch (error) {
          failedDates.push({ date, message: getScheduleErrorMessage(error) })
        }
      }

      const savedCount = availabilityEntries.length - failedDates.length
      if (savedCount > 0) {
        const status = isAvailable ? 'available' : 'unavailable'
        setConfirmation(`${savedCount} ${status} date${savedCount === 1 ? '' : 's'} saved.`)
        try {
          setAvailability(normalizeAvailability(await getAvailability()))
          setAvailabilityLoadError('')
        } catch (error) {
          setAvailabilityLoadError(getScheduleErrorMessage(error))
        }
      }
      if (failedDates.length > 0) {
        setAvailabilityError(failedDates.map(({ date, message }) => `${date}: ${message}`).join(' '))
      }
      return failedDates
    } finally {
      setIsCreatingAvailability(false)
    }
  }

  const weekLabel = `${formatDate(weekDays[0], { month: 'long', day: 'numeric' })} – ${formatDate(weekDays[6], { month: 'long', day: 'numeric', year: 'numeric' })}`

  return (
    <section className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-12">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#5c5c99]">Plan your next class</p>
          <h1 className="mt-2 font-serif text-4xl font-semibold text-[#292966]">Lessons</h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-[#77779f]">View scheduled classes alongside teacher availability.</p>
        </div>
        {isTutor ? (
          <button
            type="button"
            onClick={() => {
              setAvailabilityError('')
              setIsAvailabilityModalOpen(true)
            }}
            className="rounded-md bg-[#292966] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#5c5c99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c5c99]"
          >
            Create availability
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              setScheduleError('')
              setIsScheduleModalOpen(true)
            }}
            disabled={isLoadingClassCredits || Boolean(classCreditsError) || availableClassCredits === null || availableClassCredits <= 0}
            className="rounded-md bg-[#292966] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#5c5c99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c5c99] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Schedule class
          </button>
        )}
      </div>

      {!isTutor && availableClassCredits === 0 && !classCreditsError && (
        <p role="alert" className="mb-5 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
          You have no class credits. Please{' '}
          <button
            type="button"
            onClick={onBuyClasses}
            disabled={isStartingCheckout}
            className="font-bold underline underline-offset-2 hover:text-red-950 disabled:cursor-wait disabled:opacity-70"
          >
            {isStartingCheckout ? 'Preparing checkout…' : 'buy classes'}
          </button>{' '}
          before booking a lesson.
        </p>
      )}
      {!isTutor && classCreditsError && (
        <p role="alert" className="mb-5 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
          Your class balance could not be checked, so booking is disabled. Please try again later.
        </p>
      )}

      <div className="overflow-hidden rounded-lg border border-[#e4e4f5] bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e4e4f5] px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => changeWeek(-1)}
              aria-label="Previous week"
              className="flex h-9 w-9 items-center justify-center rounded-md border border-[#e4e4f5] text-lg text-[#5c5c99] transition hover:bg-[#f7f7ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c5c99]"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() => changeWeek(1)}
              aria-label="Next week"
              className="flex h-9 w-9 items-center justify-center rounded-md border border-[#e4e4f5] text-lg text-[#5c5c99] transition hover:bg-[#f7f7ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c5c99]"
            >
              ›
            </button>
            <h2 className="ml-2 text-base font-semibold text-[#292966] sm:text-lg">{weekLabel}</h2>
          </div>
          <button
            type="button"
            onClick={goToThisWeek}
            className="rounded-md border border-[#dadaed] px-3 py-2 text-sm font-semibold text-[#5c5c99] transition hover:bg-[#eeeeff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c5c99]"
          >
            This week
          </button>
        </div>

        <div className="overflow-x-auto" aria-label="Weekly class timetable">
          <div className="min-w-[920px]">
            <div className="grid grid-cols-[68px_repeat(7,minmax(112px,1fr))] border-b border-[#e4e4f5] bg-white">
              <div className="sticky left-0 z-20 flex items-end justify-center border-r border-[#e4e4f5] bg-white pb-3 text-[10px] font-semibold uppercase tracking-wide text-[#a3a3cc]">Time</div>
              {weekDays.map((date, index) => {
                const isSelected = getDateKey(date) === selectedDateKey
                return (
                  <button
                    key={getDateKey(date)}
                    type="button"
                    onClick={() => selectDate(date)}
                    aria-pressed={isSelected}
                    className={`flex min-h-[68px] flex-col items-center justify-center border-r border-[#eeeeF8] text-sm transition last:border-r-0 focus-visible:z-20 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#5c5c99] ${isSelected ? 'bg-[#f1f1ff] text-[#292966]' : 'text-[#77779f] hover:bg-[#fafaff]'}`}
                  >
                    <span className="text-xs font-medium uppercase tracking-wide">{WEEKDAYS[index]}</span>
                    <span className={`mt-1 flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold ${isSelected ? 'text-[#292966]' : 'text-[#5c5c99]'}`}>
                      {date.getDate()}
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="grid grid-cols-[68px_repeat(7,minmax(112px,1fr))]">
              <div className="sticky left-0 z-10 grid border-r border-[#e4e4f5] bg-white" style={{ gridTemplateRows: `repeat(${TIME_SLOTS.length}, ${SLOT_HEIGHT}px)` }}>
                {TIME_SLOTS.map((time) => (
                  <div key={time} className="relative border-b border-[#eeeeF8] pr-2 text-right text-[11px] text-[#a3a3cc]">
                    <span className="absolute right-2 top-0 -translate-y-1/2 bg-white px-0.5">{formatTime(time)}</span>
                  </div>
                ))}
              </div>

              {weekDays.map((date) => {
                const dateKey = getDateKey(date)
                const isSelectedDay = dateKey === selectedDateKey
                const dayClasses = classes.filter((classItem) => {
                  const scheduledDate = new Date(classItem.scheduled_date)
                  return !isCancelled(classItem)
                    && !Number.isNaN(scheduledDate.getTime())
                    && getDateKey(scheduledDate) === dateKey
                })
                const dayBookedSessions = bookedSessions.filter((session) => {
                  const bookedDate = new Date(session.scheduled_date || session.date_of)
                  return !isCancelled(session)
                    && !Number.isNaN(bookedDate.getTime())
                    && getDateKey(bookedDate) === dateKey
                })
                const dayAvailability = availability.filter((item) => {
                  if (item.activity_type !== 'available' && item.activity_type !== 'unavailable') return false
                  const date = new Date(item.date_of)
                  return !Number.isNaN(date.getTime()) && getDateKey(date) === dateKey
                })

                return (
                  <div
                    key={dateKey}
                    className={`relative grid border-r border-[#eeeeF8] last:border-r-0 ${isSelectedDay ? 'bg-[#fcfcff]' : 'bg-white'}`}
                    style={{ gridTemplateRows: `repeat(${TIME_SLOTS.length}, ${SLOT_HEIGHT}px)` }}
                    onClick={() => selectDate(date)}
                  >
                    {TIME_SLOTS.map((time, index) => (
                      <button
                        key={time}
                        type="button"
                        aria-label={`${isTutor ? 'Schedule a class' : 'Select'} ${WEEKDAYS[(date.getDay() + 6) % 7]} at ${formatTime(time)}`}
                        onClick={(event) => {
                          event.stopPropagation()
                          if (isTutor) openTutorSchedule(date, time)
                          else selectDate(date)
                        }}
                        className={`w-full border-b border-[#eeeeF8] text-left ${isTutor ? 'cursor-pointer transition-colors hover:bg-[#f1f1ff]/70 focus-visible:bg-[#f1f1ff]' : 'cursor-default'}`}
                        style={{ gridRow: index + 1 }}
                      />
                    ))}

                    {dayAvailability.map((item) => {
                      const availabilityStart = new Date(item.date_of)
                      const startMinutes = availabilityStart.getHours() * 60 + availabilityStart.getMinutes()
                      const durationMinutes = parseDurationMinutes(item.duration)
                      const visibleStart = Math.max(startMinutes, GRID_START_MINUTES)
                      const visibleEnd = Math.min(startMinutes + durationMinutes, GRID_END_MINUTES)
                      if (visibleEnd <= visibleStart) return null

                      const top = ((visibleStart - GRID_START_MINUTES) / 60) * SLOT_HEIGHT
                      const height = ((visibleEnd - visibleStart) / 60) * SLOT_HEIGHT
                      const endTime = new Date(availabilityStart.getTime() + durationMinutes * 60000)
                      const isUnavailable = item.activity_type === 'unavailable'
                      const scheduleName = item.schedule_name || (isUnavailable ? 'Unavailable' : 'Tutor available')
                      const key = item.schedule_id || item.id || item.availability_id || `${item.date_of}-${scheduleName}`
                      const scheduleId = getScheduleId(item)
                      const canEdit = isTutor && scheduleId !== undefined && scheduleId !== null && scheduleId !== ''

                      return (
                        <div
                          key={key}
                          title={`${isUnavailable ? 'Unavailable' : 'Available'}: ${scheduleName}: ${formatTime(`${String(availabilityStart.getHours()).padStart(2, '0')}:${String(availabilityStart.getMinutes()).padStart(2, '0')}`)} – ${formatTime(`${String(endTime.getHours()).padStart(2, '0')}:${String(endTime.getMinutes()).padStart(2, '0')}`)}`}
                          className={`${canEdit ? 'pointer-events-auto' : 'pointer-events-none'} absolute left-1 right-1 z-10 overflow-hidden rounded-md border px-1.5 py-0.5 text-[10px] leading-3 ${isUnavailable ? 'border-[#b91c1c] bg-[#fecaca] text-[#7f1d1d]' : 'border-[#91a8d8] bg-[#eef2fb] text-[#344a78]'}`}
                          style={{ top, height }}
                        >
                          <span className={`block truncate font-bold ${canEdit ? 'pr-4' : ''}`}>{isUnavailable ? `Unavailable: ${scheduleName}` : scheduleName}</span>
                          {height >= 30 && (
                            <span className="block truncate">
                              {formatTime(`${String(availabilityStart.getHours()).padStart(2, '0')}:${String(availabilityStart.getMinutes()).padStart(2, '0')}`)} – {formatTime(`${String(endTime.getHours()).padStart(2, '0')}:${String(endTime.getMinutes()).padStart(2, '0')}`)}
                            </span>
                          )}
                          {canEdit && (
                            <button
                              type="button"
                              aria-label={`Edit ${scheduleName} availability`}
                              title="Edit availability"
                              onClick={(event) => {
                                event.stopPropagation()
                                openScheduleEditor({ type: 'availability', scheduleId, item })
                              }}
                              className="absolute right-0.5 top-0.5 flex h-4 w-4 items-center justify-center rounded bg-white/80 text-[#292966] hover:bg-white focus-visible:outline-2 focus-visible:outline-[#292966]"
                            >
                              <EditIcon />
                            </button>
                          )}
                        </div>
                      )
                    })}

                    {dayBookedSessions.map((session) => {
                      const bookedStart = new Date(session.scheduled_date || session.date_of)
                      const startMinutes = bookedStart.getHours() * 60 + bookedStart.getMinutes()
                      const durationMinutes = parseDurationMinutes(session.duration)
                      const visibleStart = Math.max(startMinutes, GRID_START_MINUTES)
                      const visibleEnd = Math.min(startMinutes + durationMinutes, GRID_END_MINUTES)
                      if (visibleEnd <= visibleStart) return null

                      const top = ((visibleStart - GRID_START_MINUTES) / 60) * SLOT_HEIGHT
                      const height = ((visibleEnd - visibleStart) / 60) * SLOT_HEIGHT
                      const endTime = new Date(bookedStart.getTime() + durationMinutes * 60000)
                      const sessionKey = session.session_id || session.booking_id || session.id || `${bookedStart.toISOString()}-${session.duration}`
                      const startLabel = `${String(bookedStart.getHours()).padStart(2, '0')}:${String(bookedStart.getMinutes()).padStart(2, '0')}`
                      const endLabel = `${String(endTime.getHours()).padStart(2, '0')}:${String(endTime.getMinutes()).padStart(2, '0')}`
                      const isOwnBooking = hasSameAccountId(session.student_account_id, currentAccountId)
                      const relatedClass = classes.find((classItem) => (
                        session.class_id
                        && classItem.class_id
                        && hasSameAccountId(classItem.class_id, session.class_id)
                      )) || classes.find((classItem) => (
                          new Date(classItem.scheduled_date).getTime() === bookedStart.getTime()
                          && parseDurationMinutes(classItem.duration) === durationMinutes
                        ))
                      const classId = session.class_id ?? relatedClass?.class_id
                      const scheduleId = getClassScheduleId(classId, session, relatedClass)
                      const canEdit = isTutor
                        && classId !== undefined
                        && classId !== null
                        && scheduleId !== undefined
                        && scheduleId !== null
                        && scheduleId !== ''
                      const bookingLabel = isTutor || isOwnBooking
                        ? session.class_name || relatedClass?.class_name || 'Scheduled class'
                        : 'Booked'
                      const bookingColor = isLoadingAccount
                        ? 'border-[#dadaed] bg-[#f7f7ff] text-[#5c5c99]'
                        : isOwnBooking
                          ? 'border-[#8bb9a7] bg-[#eef6f3] text-[#245343]'
                          : 'border-[#dca4a4] bg-[#fbefef] text-[#803d3d]'

                      return (
                        <div
                          key={sessionKey}
                          title={`${bookingLabel}: ${formatTime(startLabel)} – ${formatTime(endLabel)}`}
                          aria-label={`${bookingLabel}, ${formatTime(startLabel)} to ${formatTime(endLabel)}`}
                          className={`${canEdit ? 'pointer-events-auto' : 'pointer-events-none'} absolute left-1 right-1 z-30 overflow-hidden rounded-md border px-1.5 py-0.5 text-[10px] leading-3 ${bookingColor}`}
                          style={{ top, height }}
                        >
                          <span className={`block truncate font-bold ${canEdit ? 'pr-4' : ''}`}>{bookingLabel}</span>
                          {height >= 30 && (
                            <span className="block truncate">{formatTime(startLabel)} – {formatTime(endLabel)}</span>
                          )}
                          {canEdit && (
                            <button
                              type="button"
                              aria-label={`Edit ${bookingLabel}`}
                              title="Edit booked class"
                              onClick={(event) => {
                                event.stopPropagation()
                                openScheduleEditor({
                                  type: 'class',
                                  scheduleId,
                                  classId,
                                  item: {
                                    ...session,
                                    scheduled_date: session.scheduled_date || session.date_of,
                                    class_name: bookingLabel,
                                  },
                                  label: bookingLabel,
                                })
                              }}
                              className="absolute right-0.5 top-0.5 flex h-4 w-4 items-center justify-center rounded bg-white/80 text-[#292966] hover:bg-white focus-visible:outline-2 focus-visible:outline-[#292966]"
                            >
                              <EditIcon />
                            </button>
                          )}
                        </div>
                      )
                    })}

                    {dayClasses.map((classItem) => {
                      const classStart = new Date(classItem.scheduled_date)
                      const startMinutes = classStart.getHours() * 60 + classStart.getMinutes()
                      const durationMinutes = parseDurationMinutes(classItem.duration)
                      const visibleStart = Math.max(startMinutes, GRID_START_MINUTES)
                      const visibleEnd = Math.min(startMinutes + durationMinutes, GRID_END_MINUTES)
                      if (visibleEnd <= visibleStart) return null

                      const top = ((visibleStart - GRID_START_MINUTES) / 60) * SLOT_HEIGHT
                      const height = ((visibleEnd - visibleStart) / 60) * SLOT_HEIGHT
                      const endTime = new Date(classStart.getTime() + durationMinutes * 60000)
                      const classKey = classItem.class_id || `${classItem.scheduled_date}-${classItem.class_name}`
                      const classLabel = isTutor || hasSameAccountId(getClassOwnerId(classItem), currentAccountId)
                        ? classItem.class_name || 'Scheduled class'
                        : 'Booked'
                      const classTimeLabel = `${formatTime(`${String(classStart.getHours()).padStart(2, '0')}:${String(classStart.getMinutes()).padStart(2, '0')}`)} – ${formatTime(`${String(endTime.getHours()).padStart(2, '0')}:${String(endTime.getMinutes()).padStart(2, '0')}`)}`
                      const hasBookedSession = dayBookedSessions.some((session) => {
                        if (session.class_id && classItem.class_id) {
                          return hasSameAccountId(session.class_id, classItem.class_id)
                        }

                        const sessionStart = new Date(session.scheduled_date || session.date_of)
                        return sessionStart.getTime() === classStart.getTime()
                          && parseDurationMinutes(session.duration) === durationMinutes
                      })
                      const scheduleId = getClassScheduleId(classItem.class_id, classItem)
                      const canEdit = isTutor && !hasBookedSession
                        && classItem.class_id !== undefined
                        && classItem.class_id !== null
                        && scheduleId !== undefined
                        && scheduleId !== null
                        && scheduleId !== ''

                      return (
                        <div
                          key={classKey}
                          title={`${classLabel}: ${classTimeLabel}`}
                          aria-label={`${classLabel}, ${classTimeLabel}`}
                          className={`${canEdit ? 'pointer-events-auto' : 'pointer-events-none'} absolute left-1 right-1 z-20 overflow-hidden rounded-md border border-[#8bb9a7] bg-[#eef6f3] px-1.5 py-0.5 text-[10px] leading-3 text-[#245343]`}
                          style={{ top, height }}
                        >
                          <span className={`block truncate font-bold ${canEdit ? 'pr-4' : ''}`}>{classLabel}</span>
                          {height >= 30 && (
                            <span className="block truncate">
                              {formatTime(`${String(classStart.getHours()).padStart(2, '0')}:${String(classStart.getMinutes()).padStart(2, '0')}`)} – {formatTime(`${String(endTime.getHours()).padStart(2, '0')}:${String(endTime.getMinutes()).padStart(2, '0')}`)}
                            </span>
                          )}
                          {canEdit && (
                            <button
                              type="button"
                              aria-label={`Edit ${classLabel}`}
                              title="Edit booked class"
                              onClick={(event) => {
                                event.stopPropagation()
                                openScheduleEditor({
                                  type: 'class',
                                  scheduleId,
                                  classId: classItem.class_id,
                                  item: classItem,
                                  label: classLabel,
                                })
                              }}
                              className="absolute right-0.5 top-0.5 flex h-4 w-4 items-center justify-center rounded bg-white/80 text-[#292966] hover:bg-white focus-visible:outline-2 focus-visible:outline-[#292966]"
                            >
                              <EditIcon />
                            </button>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-[#e4e4f5] px-4 py-3 text-xs text-[#5c5c99] sm:px-6" aria-label="Calendar legend">
          <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-sm border border-[#b91c1c] bg-[#fecaca]" aria-hidden="true" />Tutor unavailable</span>
          <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-sm border border-[#91a8d8] bg-[#eef2fb]" aria-hidden="true" />Tutor available</span>
          <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-sm border border-[#8bb9a7] bg-[#eef6f3]" aria-hidden="true" />Scheduled class</span>
          <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-sm border border-[#dca4a4] bg-[#fbefef]" aria-hidden="true" />Booked session</span>
        </div>

        {confirmation && (
          <div className="border-t border-[#e4e4f5] bg-[#fcfcff] px-4 py-4 sm:px-6" aria-live="polite">
            <p role="status" className="text-sm font-medium text-[#292966]">{confirmation}</p>
          </div>
        )}
      </div>
      {classesError && <p role="alert" className="mt-4 text-sm text-red-700">Could not load scheduled classes: {classesError}</p>}
      {bookedSessionsError && <p role="alert" className="mt-4 text-sm text-red-700">Could not load booked sessions: {bookedSessionsError}</p>}
      {accountError && <p role="alert" className="mt-4 text-sm text-red-700">Could not identify your bookings: {accountError}</p>}
      {availabilityLoadError && <p role="alert" className="mt-4 text-sm text-red-700">Could not load tutor availability: {availabilityLoadError}</p>}
      {isScheduleModalOpen && (
        <ScheduleClassModal
          error={scheduleError}
          isSubmitting={isScheduling}
          onClose={() => setIsScheduleModalOpen(false)}
          onSchedule={scheduleClass}
        />
      )}
      {isTutorScheduleModalOpen && (
        <TutorScheduleClassModal
          error={scheduleError}
          initialDateTime={tutorScheduleDateTime}
          isSubmitting={isScheduling}
          onClose={() => setIsTutorScheduleModalOpen(false)}
          onSchedule={scheduleClassForStudent}
        />
      )}
      {isAvailabilityModalOpen && (
        <AvailabilityModal
          error={availabilityError}
          isSubmitting={isCreatingAvailability}
          onClose={() => setIsAvailabilityModalOpen(false)}
          onCreate={saveAvailability}
        />
      )}
      {editingSchedule && (
        <ScheduleEditModal
          key={`${editingSchedule.type}-${editingSchedule.scheduleId}`}
          schedule={editingSchedule}
          error={scheduleUpdateError}
          isSubmitting={isUpdatingSchedule}
          onClose={() => setEditingSchedule(null)}
          onSave={saveScheduleEdit}
          onCancelClass={cancelScheduledClass}
        />
      )}
    </section>
  )
}

export default LessonsTimetable