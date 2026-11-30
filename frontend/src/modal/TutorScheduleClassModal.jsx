import { useEffect, useRef, useState } from 'react'
import DateTimePicker from '../components/DateTimePicker.jsx'
import { getStudents } from '../service/account_api.js'
import { getScheduleErrorMessage } from '../dateFunctionality/dateFunctionality.js'

function getStudentOptions(response) {
  const responseStudents = Array.isArray(response)
    ? response
    : response?.results || response?.students || response?.accounts || []
  const students = Array.isArray(responseStudents) ? responseStudents : []

  return students.flatMap((student, index) => {
    const id = student.account_id || student.id || student.student_id
    if (id === undefined || id === null || id === '') return []

    const name = student.full_name
      || student.name
      || [student.first_name, student.last_name].filter(Boolean).join(' ')
      || student.email
      || `Student ${index + 1}`

    return [{ id: String(id), name }]
  })
}

function formatDuration(minutes) {
  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60
  return `${String(hours).padStart(2, '0')}:${String(remainingMinutes).padStart(2, '0')}:00`
}

function getLocalDateTime(date) {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  return localDate.toISOString().slice(0, 16)
}

function TutorScheduleClassModal({ error, initialDateTime, isSubmitting, onClose, onSchedule }) {
  const dialogRef = useRef(null)
  const [students, setStudents] = useState([])
  const [studentsError, setStudentsError] = useState('')
  const [isLoadingStudents, setIsLoadingStudents] = useState(true)
  const [selectedStudent, setSelectedStudent] = useState('')
  const [dateOf, setDateOf] = useState(initialDateTime)
  const [duration, setDuration] = useState('60')
  const [dateError, setDateError] = useState('')
  const minimumDateTime = getLocalDateTime(new Date())

  useEffect(() => {
    let isActive = true
    const dialog = dialogRef.current
    dialog?.showModal()

    getStudents()
      .then((response) => {
        if (!isActive) return
        const studentOptions = getStudentOptions(response)
        setStudents(studentOptions)
        if (studentOptions.length === 0) setStudentsError('No students are available to select.')
      })
      .catch((fetchError) => {
        if (isActive) setStudentsError(getScheduleErrorMessage(fetchError))
      })
      .finally(() => {
        if (isActive) setIsLoadingStudents(false)
      })

    return () => {
      isActive = false
      if (dialog?.open) dialog.close()
    }
  }, [])

  function handleSchedule(event) {
    event.preventDefault()
    if (!selectedStudent) return

    const scheduledDate = new Date(dateOf)
    if (Number.isNaN(scheduledDate.getTime()) || scheduledDate < new Date()) {
      setDateError('Choose a date and time in the future.')
      return
    }

    setDateError('')
    onSchedule({
      student: selectedStudent,
      date_of: scheduledDate.toISOString(),
      duration: formatDuration(Number(duration)),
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
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-lg border border-[#e4e4f5] bg-white p-0 text-[#292966] shadow-xl backdrop:bg-[#292966]/40"
      aria-labelledby="tutor-schedule-class-title"
    >
      <form onSubmit={handleSchedule}>
        <div className="border-b border-[#e4e4f5] px-6 py-5">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#5c5c99]">New lesson</p>
          <h2 id="tutor-schedule-class-title" className="mt-1 font-serif text-2xl font-semibold">Schedule a class</h2>
        </div>

        <div className="space-y-5 px-6 py-6">
          <div>
            <label htmlFor="tutor-class-student" className="mb-2 block text-sm font-semibold">Student</label>
            <select
              id="tutor-class-student"
              required
              value={selectedStudent}
              onChange={(event) => setSelectedStudent(event.target.value)}
              disabled={isLoadingStudents || students.length === 0}
              className="w-full rounded-md border border-[#dadaed] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#5c5c99] focus:ring-2 focus:ring-[#ccccff]/50 disabled:bg-[#f7f7ff]"
            >
              <option value="">{isLoadingStudents ? 'Loading students...' : 'Select a student'}</option>
              {students.map((student) => (
                <option key={student.id} value={student.id}>{student.name}</option>
              ))}
            </select>
            {studentsError && <p role="alert" className="mt-2 text-sm text-red-700">{studentsError}</p>}
          </div>

          <div>
            <label htmlFor="tutor-class-date" className="mb-2 block text-sm font-semibold">Date and time</label>
            <DateTimePicker
              id="tutor-class-date"
              min={minimumDateTime}
              value={dateOf}
              onChange={(nextDate) => {
                setDateOf(nextDate)
                setDateError('')
              }}
            />
            {dateError && <p role="alert" className="mt-2 text-sm text-red-700">{dateError}</p>}
          </div>

          <div>
            <label htmlFor="tutor-class-duration" className="mb-2 block text-sm font-semibold">Duration</label>
            <select
              id="tutor-class-duration"
              value={duration}
              onChange={(event) => setDuration(event.target.value)}
              className="w-full rounded-md border border-[#dadaed] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#5c5c99] focus:ring-2 focus:ring-[#ccccff]/50"
            >
              {Array.from({ length: 8 }, (_, index) => (index + 1) * 15).map((minutes) => (
                <option key={minutes} value={minutes}>
                  {minutes < 60 ? `${minutes} minutes` : `${minutes / 60} hour${minutes === 60 ? '' : 's'}`}
                </option>
              ))}
            </select>
          </div>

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
            disabled={isSubmitting || isLoadingStudents || students.length === 0}
            className="rounded-md bg-[#292966] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#5c5c99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c5c99] disabled:cursor-wait disabled:opacity-70"
          >
            {isSubmitting ? 'Scheduling...' : 'Schedule class'}
          </button>
        </div>
      </form>
    </dialog>
  )
}

export default TutorScheduleClassModal
