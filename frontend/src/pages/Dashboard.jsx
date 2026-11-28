import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { activateStudent, getMe, getStudents, getWallet, updateStudentPrice } from '../service/account_api.js'
import { createNotebook, getBookedClasses, getClasses, getNotebook } from '../service/class_api.js'
import AccountMenu from '../components/AccountMenu.jsx'
import InvitationModal from '../components/InvitationModal.jsx'
import PaymentResultModal from '../components/PaymentResultModal.jsx'
import StudentActivationModal from '../components/StudentActivationModal.jsx'
import ClassNameEditor from '../components/ClassNameEditor.jsx'
import CreateNotebookModal from '../modal/CreateNotebookModal.jsx'
import { createCheckoutSession, getPackages } from '../service/payment_api.js'
import { tokenService } from '../service/token/tokenService.js'
import { formatTime, getScheduleErrorMessage, normalizeClasses, parseDurationMinutes } from '../dateFunctionality/dateFunctionality.js'
import Lessons from './LessonsTimetable.jsx'

const CLASSES_PER_PAGE = 5

function formatClassDate(dateValue) {
  const date = new Date(dateValue)
  if (Number.isNaN(date.getTime())) return 'Date to be confirmed'

  return `${date.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })} · ${formatTime(`${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`)}`
}

function formatClassDuration(duration) {
  const minutes = parseDurationMinutes(duration)
  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60
  const parts = []

  if (hours > 0) parts.push(`${hours} hr${hours === 1 ? '' : 's'}`)
  if (remainingMinutes > 0) parts.push(`${remainingMinutes} min`)
  return parts.join(' ') || 'Duration not set'
}

function normalizeStudents(response) {
  if (Array.isArray(response)) return response
  if (Array.isArray(response?.results)) return response.results
  if (Array.isArray(response?.students)) return response.students
  if (Array.isArray(response?.accounts)) return response.accounts
  return []
}

function normalizeNotebooks(response) {
  if (Array.isArray(response)) return response
  if (Array.isArray(response?.results)) return response.results
  if (Array.isArray(response?.notebooks)) return response.notebooks
  throw new Error('The notebook response has an unexpected format.')
}

function getNotebookStudentId(notebook) {
  const student = notebook?.student ?? notebook?.student_id
  if (typeof student === 'string') return student
  return student?.account_id || student?.id || student?.student_id
}

function getStudentName(student, index) {
  return student.full_name
    || student.name
    || [student.first_name, student.last_name].filter(Boolean).join(' ')
    || student.email
    || `Student ${index + 1}`
}

function getStudentInitials(name) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

function formatStudentPrice(price) {
  if (price === null || price === undefined || price === '') return 'Price not set'
  const amount = Number(price)
  if (!Number.isFinite(amount)) return 'Price not set'

  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: 'EUR',
  }).format(amount)
}

function getPaginationPages(totalPages, currentPage) {
  if (totalPages <= 5) return Array.from({ length: totalPages }, (_, index) => index + 1)
  if (currentPage <= 3) return [1, 2, 3, 4, 'ellipsis', totalPages]
  if (currentPage >= totalPages - 2) {
    return [1, 'ellipsis', totalPages - 3, totalPages - 2, totalPages - 1, totalPages]
  }
  return [1, 'ellipsis', currentPage - 1, currentPage, currentPage + 1, 'ellipsis', totalPages]
}

function Dashboard() {
  const navigate = useNavigate()
  const location = useLocation()
  const [activePage, setActivePage] = useState('dashboard')
  const [classes, setClasses] = useState([])
  const [currentClassesPage, setCurrentClassesPage] = useState(1)
  const [classesError, setClassesError] = useState('')
  const [isLoadingClasses, setIsLoadingClasses] = useState(true)
  const [students, setStudents] = useState([])
  const [notebooks, setNotebooks] = useState([])
  const [studentsError, setStudentsError] = useState('')
  const [notebooksError, setNotebooksError] = useState('')
  const [studentNotebook, setStudentNotebook] = useState(null)
  const [isLoadingNotebooks, setIsLoadingNotebooks] = useState(true)
  const [currentAccountId, setCurrentAccountId] = useState(null)
  const [isLoadingStudents, setIsLoadingStudents] = useState(true)
  const [selectedNotebookStudent, setSelectedNotebookStudent] = useState(null)
  const [tutorId, setTutorId] = useState(null)
  const [editingStudentKey, setEditingStudentKey] = useState(null)
  const [studentPriceDraft, setStudentPriceDraft] = useState('')
  const [studentPriceError, setStudentPriceError] = useState('')
  const [savingStudentKey, setSavingStudentKey] = useState(null)
  const [studentStatusChange, setStudentStatusChange] = useState(null)
  const [studentStatusError, setStudentStatusError] = useState('')
  const [isUpdatingStudentStatus, setIsUpdatingStudentStatus] = useState(false)
  const [isInvitationModalOpen, setIsInvitationModalOpen] = useState(false)
  const [isTutor, setIsTutor] = useState(false)
  const [availableClasses, setAvailableClasses] = useState(null)
  const [walletError, setWalletError] = useState('')
  const [isLoadingWallet, setIsLoadingWallet] = useState(true)
  const [isStartingCheckout, setIsStartingCheckout] = useState(false)
  const [checkoutError, setCheckoutError] = useState('')

  useEffect(() => {
    let isActive = true

    async function loadDashboardClasses() {
      let account

      try {
        account = await getMe()
      } catch (error) {
        if (isActive) setClassesError(getScheduleErrorMessage(error))
        if (isActive) {
          setIsLoadingClasses(false)
          setIsLoadingStudents(false)
          setIsLoadingNotebooks(false)
        }
        return
      }

      const isCurrentUserTutor = account.user_type === 'tutor'
      const accountId = account.id || account.account_id
      if (isActive) setIsTutor(isCurrentUserTutor)
      if (isActive && isCurrentUserTutor) setTutorId(account.id || account.account_id)
      if (isActive) setCurrentAccountId(accountId)

      const loadClasses = (isCurrentUserTutor ? getBookedClasses() : getClasses())
        .then((response) => {
          if (!isActive) return
          const userClasses = normalizeClasses(response)
          setClasses(isCurrentUserTutor
            ? userClasses
            : userClasses.filter((classItem) => classItem.student === account.id))
        })
        .catch((error) => {
          if (isActive) setClassesError(getScheduleErrorMessage(error))
        })
        .finally(() => {
          if (isActive) setIsLoadingClasses(false)
        })

      const loadStudents = isCurrentUserTutor
        ? getStudents()
          .then((response) => {
            if (isActive) setStudents(normalizeStudents(response))
          })
          .catch((error) => {
            if (isActive) setStudentsError(getScheduleErrorMessage(error))
          })
          .finally(() => {
            if (isActive) setIsLoadingStudents(false)
          })
        : Promise.resolve().then(() => {
          if (isActive) setIsLoadingStudents(false)
        })

      const loadNotebooks = getNotebook()
        .then((response) => {
          const userNotebooks = normalizeNotebooks(response)
          if (!isActive) return
          setNotebooks(userNotebooks)
          if (!isCurrentUserTutor) {
            setStudentNotebook(
              userNotebooks.find((notebook) => getNotebookStudentId(notebook) === accountId) || null,
            )
          }
        })
        .catch((error) => {
          if (isActive) setNotebooksError(getScheduleErrorMessage(error))
        })
        .finally(() => {
          if (isActive) setIsLoadingNotebooks(false)
        })

      await Promise.all([loadClasses, loadStudents, loadNotebooks])
    }

    loadDashboardClasses()
    return () => {
      isActive = false
    }
  }, [])

  useEffect(() => {
    let isActive = true

    async function loadWallet() {
      try {
        const wallet = await getWallet()
        if (wallet?.available === undefined || wallet.available === null || wallet.available === '') {
          throw new Error('The wallet response is missing the available balance.')
        }

        const available = Number(wallet?.available)
        if (!Number.isFinite(available) || available < 0) {
          throw new Error('The wallet response has an invalid available balance.')
        }

        if (isActive) setAvailableClasses(available)
      } catch (error) {
        if (isActive) {
          setWalletError(
            error.response?.data?.detail
              || error.response?.data?.message
              || error.message
              || 'Could not load your class balance.',
          )
        }
      } finally {
        if (isActive) setIsLoadingWallet(false)
      }
    }

    loadWallet()
    return () => {
      isActive = false
    }
  }, [])

  const handleLogout = () => {
    tokenService.clear()
    navigate('/login')
  }

  const closePaymentResult = () => {
    navigate(location.pathname, { replace: true, state: null })
  }

  const closeCheckoutError = () => {
    setCheckoutError('')
  }

  async function handleBuyClasses() {
    setIsStartingCheckout(true)

    try {
      const response = await getPackages()
      const packageList = Array.isArray(response)
        ? response
        : response?.results || response?.packages

      if (!Array.isArray(packageList)) {
        throw new Error('The package response has an unexpected format.')
      }

      const activePackage = packageList.find((packageItem) => packageItem.is_active !== false)
      if (!activePackage) {
        throw new Error('No class packages are available right now.')
      }

      const packageId = activePackage.package_id || activePackage.id
      if (!packageId) {
        throw new Error('This package is missing an ID, so checkout cannot be started.')
      }

      const checkout = await createCheckoutSession(packageId)
      if (!checkout?.url) {
        throw new Error('Checkout could not be started. Please try again.')
      }

      window.location.assign(checkout.url)
    } catch (error) {
      setCheckoutError(
        error.response?.data?.detail
          || error.response?.data?.message
          || error.message
          || 'Checkout could not be started. Please try again.',
      )
    } finally {
      setIsStartingCheckout(false)
    }
  }


  function handleNotebookCreated(notebook, studentId) {
      const createdNotebook = {
        ...(notebook && typeof notebook === 'object' ? notebook : {}),
        student: getNotebookStudentId(notebook) || studentId,
        tutor: notebook?.tutor || tutorId,
      }

      setNotebooks((currentNotebooks) => [
        ...currentNotebooks.filter((item) => getNotebookStudentId(item) !== studentId),
        createdNotebook,
      ])
    }

  async function saveStudentPrice(studentId, studentKey) {
    if (!studentId) {
      setStudentPriceError('This student does not have an account ID, so the price cannot be updated.')
      return
    }

    const price = Number(studentPriceDraft)
    if (!Number.isFinite(price) || price < 0) {
      setStudentPriceError('Enter a valid price of 0 EUR or more.')
      return
    }

    setStudentPriceError('')
    setSavingStudentKey(studentKey)
    try {
      await updateStudentPrice(studentId, price)
      setStudents((currentStudents) => currentStudents.map((student, index) => {
        const key = student.account_id || student.id || student.student_id || student.email || `${getStudentName(student, index)}-${index}`
        return key === studentKey ? { ...student, price_per_class: price } : student
      }))
      setEditingStudentKey(null)
    } catch (error) {
      setStudentPriceError(getScheduleErrorMessage(error))
    } finally {
      setSavingStudentKey(null)
    }
  }

  async function confirmStudentStatusChange() {
    if (!studentStatusChange?.id) {
      setStudentStatusError('This student does not have an account ID, so the account status cannot be updated.')
      return
    }

    const isActive = !studentStatusChange.isActive
    setStudentStatusError('')
    setIsUpdatingStudentStatus(true)
    try {
      await activateStudent(studentStatusChange.id, isActive)
      setStudents((currentStudents) => currentStudents.map((student) => {
        const id = student.account_id || student.id || student.student_id
        return id === studentStatusChange.id ? { ...student, is_active: isActive } : student
      }))
      setStudentStatusChange(null)
    } catch (error) {
      setStudentStatusError(getScheduleErrorMessage(error))
    } finally {
      setIsUpdatingStudentStatus(false)
    }
  }

  const totalClassPages = Math.ceil(classes.length / CLASSES_PER_PAGE)
  const activeClassesPage = Math.min(currentClassesPage, Math.max(totalClassPages, 1))
  const visibleClasses = classes.slice(
    (activeClassesPage - 1) * CLASSES_PER_PAGE,
    activeClassesPage * CLASSES_PER_PAGE,
  )

  return (
    <main className="dashboard-shell min-h-screen">
      <header className="border-b border-[#e4e4f5] bg-white">
        <div className="mx-auto flex min-h-18 w-full max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-3 sm:px-8">
          <button
            type="button"
            onClick={() => setActivePage('dashboard')}
            className="inline-flex items-center gap-3 rounded-md text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5c5c99]"
            aria-label="Lektion ubq dashboard"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#292966] text-lg font-semibold text-white">l</span>
            <span className="text-lg font-semibold tracking-wide text-[#292966]">Lektion ubq</span>
          </button>
          <div className="flex items-center gap-3 sm:gap-6">
            <nav className="flex items-center gap-1" aria-label="Main navigation">
              <button
                type="button"
                onClick={() => setActivePage('dashboard')}
                aria-current={activePage === 'dashboard' ? 'page' : undefined}
                className={`rounded-md px-3 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c5c99] ${activePage === 'dashboard' ? 'bg-[#eeeeff] text-[#292966]' : 'text-[#77779f] hover:bg-[#f7f7ff] hover:text-[#292966]'}`}
              >
                Dashboard
              </button>
              <button
                type="button"
                onClick={() => setActivePage('lessons')}
                aria-current={activePage === 'lessons' ? 'page' : undefined}
                className={`rounded-md px-3 py-2 text-sm cursor-pointer font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c5c99] ${activePage === 'lessons' ? 'bg-[#eeeeff] text-[#292966]' : 'text-[#77779f] hover:bg-[#f7f7ff] hover:text-[#292966]'}`}
              >
                Lessons
              </button>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleBuyClasses}
                  disabled={isStartingCheckout}
                  className="rounded-md px-3 py-2 text-sm font-semibold text-[#77779f] transition hover:bg-[#f7f7ff] hover:text-[#292966] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c5c99] disabled:cursor-wait disabled:opacity-70"
                >
                  {isStartingCheckout ? 'Preparing checkout…' : 'Buy classes'}
                </button>
                <span
                  title={walletError || (availableClasses === null ? undefined : `${availableClasses} classes available for booking`)}
                  aria-label={walletError
                    ? `Class balance unavailable: ${walletError}`
                    : isLoadingWallet
                      ? 'Loading available class balance'
                      : `${availableClasses} classes available for booking`}
                  role={walletError ? 'alert' : undefined}
                  className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
                    walletError
                      ? 'bg-red-50 text-red-700'
                      : 'bg-[#eeeeff] text-[#292966]'
                  }`}
                >
                  {isLoadingWallet
                    ? 'Loading…'
                    : walletError
                      ? 'Balance unavailable'
                      : `${new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(availableClasses)} ${availableClasses === 1 ? 'class' : 'classes'}`}
                </span>
              </div>
            </nav>
            <span className="hidden h-7 w-px bg-[#e4e4f5] sm:block" aria-hidden="true" />
            <AccountMenu onSignOut={handleLogout} />
          </div>
        </div>
      </header>

      {activePage === 'lessons' ? (
        <Lessons onBuyClasses={handleBuyClasses} isStartingCheckout={isStartingCheckout} />
      ) : (
        <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-20">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#5c5c99]">Your learning space</p>
          <h1 className="mt-3 font-serif text-4xl font-semibold text-[#292966] sm:text-5xl">Welcome to your dashboard</h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-[#77779f]">You’re signed in. Your courses, upcoming lessons, and learning progress will live here.</p>
          <div className={`mt-12 grid items-start gap-6 ${isTutor ? 'lg:grid-cols-[minmax(0,3fr)_minmax(16rem,2fr)]' : 'lg:grid-cols-1'}`}>
            <section aria-labelledby="student-classes-heading">
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#5c5c99]">{isTutor ? 'Teaching schedule' : 'Your schedule'}</p>
                  <h2 id="student-classes-heading" className="mt-1 font-serif text-2xl font-semibold text-[#292966]">{isTutor ? 'Booked classes' : 'Your classes'}</h2>
                </div>
                <span className="text-sm text-[#77779f]">{classes.length} {classes.length === 1 ? 'class' : 'classes'}</span>
              </div>

              {isLoadingClasses ? (
                <p className="rounded-lg border border-[#e4e4f5] bg-white px-5 py-6 text-sm text-[#77779f]">Loading your classes...</p>
              ) : classesError ? (
                <p role="alert" className="rounded-lg border border-red-200 bg-white px-5 py-6 text-sm text-red-700">Could not load your classes: {classesError}</p>
              ) : classes.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[#dadaed] bg-white px-5 py-8 text-center">
                  <p className="font-semibold text-[#292966]">{isTutor ? 'No classes booked yet' : 'No classes scheduled yet'}</p>
                  <p className="mt-1 text-sm text-[#77779f]">{isTutor ? 'Classes booked with you will appear here.' : 'When a class is booked for you, it will appear here.'}</p>
                </div>
              ) : (
                <>
                  <ul className="space-y-3">
                    {visibleClasses.map((classItem) => (
                      <li key={classItem.class_id}>
                        <article
                          className="flex items-center gap-4 rounded-xl border border-[#dadce0] bg-white px-4 py-4 shadow-sm sm:px-5"
                        >
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#e8f0fe] text-[#4285f4]" aria-hidden="true">
                            <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" stroke="currentColor" strokeWidth="1.7">
                              <path d="M6 3.75h8l4 4v12.5H6z" strokeLinejoin="round" />
                              <path d="M14 3.75v4h4M9 12h6M9 15.5h6" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1">
                              <h3 className="min-w-0 flex-1 truncate text-sm font-semibold text-[#202124]">{classItem.class_name || 'Scheduled class'}</h3>
                              <ClassNameEditor
                                classItem={classItem}
                                isTutor={isTutor}
                                onUpdated={(updatedClass) => {
                                  setClasses((currentClasses) => currentClasses.map((currentClass) => (
                                    currentClass.class_id === updatedClass.class_id ? updatedClass : currentClass
                                  )))
                                }}
                              />
                            </div>
                            <p className="mt-1 text-sm text-[#5f6368]">{formatClassDate(classItem.scheduled_date)}</p>
                          </div>
                          <span className="shrink-0 rounded-full bg-[#f1f3f4] px-3 py-1 text-xs font-medium text-[#5f6368]">
                            {formatClassDuration(classItem.duration)}
                          </span>
                        </article>
                      </li>
                    ))}
                  </ul>
                  {totalClassPages > 1 && (
                    <nav className="mt-5 flex flex-wrap items-center justify-between gap-3" aria-label="Booked classes pagination">
                      <p className="text-sm text-[#77779f]">
                        Showing {(activeClassesPage - 1) * CLASSES_PER_PAGE + 1}–{Math.min(activeClassesPage * CLASSES_PER_PAGE, classes.length)} of {classes.length}
                      </p>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setCurrentClassesPage(activeClassesPage - 1)}
                          disabled={activeClassesPage === 1}
                          className="rounded-md border border-[#dadaed] px-3 py-2 text-sm font-medium text-[#5c5c99] transition hover:bg-[#eeeeff] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Previous
                        </button>
                        {getPaginationPages(totalClassPages, activeClassesPage).map((page, index) => (
                          page === 'ellipsis' ? (
                            <span key={`ellipsis-${index}`} className="px-1 text-sm text-[#77779f]" aria-hidden="true">…</span>
                          ) : (
                            <button
                              key={page}
                              type="button"
                              onClick={() => setCurrentClassesPage(page)}
                              aria-label={`Page ${page}`}
                              aria-current={page === activeClassesPage ? 'page' : undefined}
                              className={`h-9 min-w-9 rounded-md px-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c5c99] ${page === activeClassesPage ? 'bg-[#292966] text-white' : 'text-[#5c5c99] hover:bg-[#eeeeff]'}`}
                            >
                              {page}
                            </button>
                          )
                        ))}
                        <button
                          type="button"
                          onClick={() => setCurrentClassesPage(activeClassesPage + 1)}
                          disabled={activeClassesPage === totalClassPages}
                          className="rounded-md border border-[#dadaed] px-3 py-2 text-sm font-medium text-[#5c5c99] transition hover:bg-[#eeeeff] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Next
                        </button>
                      </div>
                    </nav>
                  )}
                </>
              )}
            </section>
            {isTutor && (
              <section aria-labelledby="students-heading">
                <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#5c5c99]">Student List</p>
                    <h2 id="students-heading" className="mt-1 font-serif text-2xl font-semibold text-[#292966]">Students</h2>
                  </div>
                  <div className="flex items-center gap-3">
                    {!isLoadingStudents && !studentsError && (
                      <span className="text-sm text-[#77779f]">{students.length} {students.length === 1 ? 'student' : 'students'}</span>
                    )}
                    <button
                      type="button"
                      onClick={() => setIsInvitationModalOpen(true)}
                      aria-label="Create student invitation"
                      title="Invite a student"
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-[#dadaed] bg-white text-xl font-medium text-[#5c5c99] transition hover:border-[#5c5c99] hover:bg-[#eeeeff] hover:text-[#292966] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c5c99]"
                    >
                      <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                        <path d="M10 4v12M4 10h12" />
                      </svg>
                    </button>
                  </div>
                </div>
                {isLoadingStudents ? (
                  <p className="rounded-lg border border-[#e4e4f5] bg-white px-5 py-6 text-sm text-[#77779f]">Loading students...</p>
                ) : studentsError ? (
                  <p role="alert" className="rounded-lg border border-red-200 bg-white px-5 py-6 text-sm text-red-700">Could not load students: {studentsError}</p>
                ) : students.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-[#dadaed] bg-white px-5 py-8 text-center">
                    <p className="font-semibold text-[#292966]">No students yet</p>
                    <p className="mt-1 text-sm text-[#77779f]">Students who book classes with you will appear here.</p>
                  </div>
                ) : (
                  <ul className="max-h-[28rem] space-y-3 overflow-y-auto">
                    {students.map((student, index) => {
                      const name = getStudentName(student, index)
                      const initials = getStudentInitials(name)
                      const studentId = student.account_id || student.id || student.student_id
                      const hasNotebook = notebooks.some((notebook) => getNotebookStudentId(notebook) === studentId)
                      const avatarColors = [
                        'bg-[#e8f0fe] text-[#3159a8]',
                        'bg-[#f3e8ff] text-[#7139a5]',
                        'bg-[#e6f4ea] text-[#27734a]',
                        'bg-[#fff1e0] text-[#a65b16]',
                      ]
                      const key = student.account_id || student.id || student.student_id || student.email || `${name}-${index}`

                      return (
                        <li key={key}>
                          <div className="flex min-w-0 items-center gap-4 rounded-xl border border-[#dadce0] bg-white px-4 py-4 shadow-sm sm:px-5">
                            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold ${avatarColors[index % avatarColors.length]}`} aria-hidden="true">
                              {initials}
                            </span>
                            <div className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-semibold text-[#202124]">{name}</span>
                              {student.email && name !== student.email && (
                                <span className="mt-1 block truncate text-sm text-[#5f6368]">{student.email}</span>
                              )}
                              {editingStudentKey === key ? (
                                <form
                                  className="mt-3"
                                  onSubmit={(event) => {
                                    event.preventDefault()
                                    saveStudentPrice(studentId, key)
                                  }}
                                >
                                  <label htmlFor={`student-price-${key}`} className="mb-1 block text-xs font-semibold text-[#5c5c99]">Price per class (EUR)</label>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <div className="relative min-w-0 flex-1">
                                      <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-[#77779f]">€</span>
                                      <input
                                        id={`student-price-${key}`}
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        required
                                        value={studentPriceDraft}
                                        onChange={(event) => {
                                          setStudentPriceDraft(event.target.value)
                                          setStudentPriceError('')
                                        }}
                                        className="w-full rounded-md border border-[#dadaed] py-2 pl-7 pr-3 text-sm text-[#292966] outline-none focus:border-[#5c5c99] focus:ring-2 focus:ring-[#ccccff]/50"
                                      />
                                    </div>
                                    <button
                                      type="submit"
                                      disabled={savingStudentKey === key}
                                      className="rounded-md bg-[#292966] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#5c5c99] disabled:cursor-wait disabled:opacity-60"
                                    >
                                      {savingStudentKey === key ? 'Saving...' : 'Save'}
                                    </button>
                                    <button
                                      type="button"
                                      disabled={savingStudentKey === key}
                                      onClick={() => {
                                        setEditingStudentKey(null)
                                        setStudentPriceError('')
                                      }}
                                      className="rounded-md border border-[#dadaed] px-3 py-2 text-xs font-semibold text-[#5c5c99] transition hover:bg-[#eeeeff] disabled:opacity-60"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                  {studentPriceError && (
                                    <p role="alert" className="mt-2 text-xs text-red-700">{studentPriceError}</p>
                                  )}
                                </form>
                              ) : (
                                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                                  <span className="text-sm font-medium text-[#5f6368]">{formatStudentPrice(student.price_per_class)} per class</span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingStudentKey(key)
                                      setStudentPriceDraft(student.price_per_class ?? '')
                                      setStudentPriceError('')
                                    }}
                                    aria-label={`Edit price for ${name}`}
                                    className="text-xs font-semibold text-[#5c5c99] underline decoration-[#dadaed] underline-offset-2 transition hover:text-[#292966]"
                                  >
                                    Edit price
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setStudentStatusError('')
                                      setStudentStatusChange({ id: studentId, name, isActive: student.is_active === true })
                                    }}
                                    aria-label={`${student.is_active === true ? 'Deactivate' : 'Activate'} ${name}`}
                                    className="text-xs font-semibold text-[#5c5c99] underline decoration-[#dadaed] underline-offset-2 transition hover:text-[#292966]"
                                  >
                                    {student.is_active === true ? 'Deactivate' : 'Activate'}
                                  </button>
                                </div>
                              )}
                            </div>
                            {hasNotebook ? (
                              <Link
                                to={`/students/${encodeURIComponent(studentId)}/notebook`}
                                aria-label={`Open notebook for ${name}`}
                                title="Open notebook"
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#b8dec5] bg-[#eff8f1] text-[#27734a] transition hover:bg-[#e1f1e5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c5c99]"
                              >
                                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M5 4.75A1.75 1.75 0 0 1 6.75 3H20v17H6.75A1.75 1.75 0 0 0 5 21.75z" />
                                  <path d="M5 4.75v17M9 7h7M9 11h7" />
                                </svg>
                              </Link>
                            ) : (
                              <button
                                type="button"
                                disabled={!studentId || !tutorId}
                                onClick={() => setSelectedNotebookStudent({ id: studentId, name })}
                                aria-label={`Create notebook for ${name}`}
                                title="Create notebook"
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#dadaed] bg-white text-[#5c5c99] transition hover:border-[#5c5c99] hover:bg-[#eeeeff] hover:text-[#292966] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c5c99] disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M5 4.75A1.75 1.75 0 0 1 6.75 3H20v17H6.75A1.75 1.75 0 0 0 5 21.75z" />
                                  <path d="M5 4.75v17M9 7h7M9 11h7" />
                                </svg>
                              </button>
                            )}
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                )}
                {notebooksError && (
                  <p role="alert" className="mt-3 text-sm text-red-700">Could not load notebooks: {notebooksError}</p>
                )}
              </section>
            )}
          </div>
          {!isTutor && (
            <section className="mt-10" aria-labelledby="student-notebook-heading">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#5c5c99]">Your learning space</p>
              <h2 id="student-notebook-heading" className="mt-1 font-serif text-2xl font-semibold text-[#292966]">Notebook</h2>
              {isLoadingNotebooks ? (
                <p role="status" className="mt-4 text-sm text-[#77779f]">Loading your notebook...</p>
              ) : notebooksError ? (
                <p role="alert" className="mt-4 text-sm text-red-700">Could not load your notebook: {notebooksError}</p>
              ) : studentNotebook && currentAccountId ? (
                <Link
                  to={`/students/${encodeURIComponent(currentAccountId)}/notebook`}
                  aria-label="Open your notebook"
                  className="group mt-4 flex aspect-square w-52 flex-col rounded-xl border border-[#dadce0] bg-white p-5 text-left shadow-sm transition hover:-translate-y-1 hover:border-[#a8c7fa] hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4285f4]"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-[#e8f0fe] text-[#4285f4] transition-colors group-hover:bg-[#d2e3fc]" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" className="h-7 w-7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 4.75A1.75 1.75 0 0 1 6.75 3H20v17H6.75A1.75 1.75 0 0 0 5 21.75z" />
                      <path d="M5 4.75v17M9 7h7M9 11h7" />
                    </svg>
                  </span>
                  <span className="mt-auto">
                    <span className="block text-base font-semibold text-[#202124]">My notebook</span>
                    <span className="mt-1 block text-sm text-[#5f6368]">Open your classes and notes</span>
                  </span>
                </Link>
              ) : (
                <div className="mt-4 flex aspect-square w-52 flex-col justify-between rounded-xl border border-dashed border-[#dadaed] bg-white p-5 text-left">
                  <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-[#f7f7ff] text-[#77779f]" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" className="h-7 w-7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 4.75A1.75 1.75 0 0 1 6.75 3H20v17H6.75A1.75 1.75 0 0 0 5 21.75z" />
                      <path d="M5 4.75v17M9 7h7M9 11h7" />
                    </svg>
                  </span>
                  <span>
                    <span className="block text-base font-semibold text-[#292966]">My notebook</span>
                    <span className="mt-1 block text-sm text-[#77779f]">Your tutor will create your notebook.</span>
                  </span>
                </div>
              )}
            </section>
          )}
          <div className="mt-8 border-t border-[#e4e4f5] pt-6 text-sm text-[#a3a3cc]">Your classroom is ready for what comes next.</div>
        </section>
      )}
      {location.state?.paymentResult && (
        <PaymentResultModal
          result={{ type: location.state.paymentResult }}
          onClose={closePaymentResult}
        />
      )}
      {checkoutError && (
        <PaymentResultModal
          result={{
            type: 'error',
            message: `Checkout could not be started: ${checkoutError} You have not been charged.`,
            actionLabel: 'Back to dashboard',
          }}
          onClose={closeCheckoutError}
        />
      )}
      {isInvitationModalOpen && (
        <InvitationModal onClose={() => setIsInvitationModalOpen(false)} />
      )}
      {studentStatusChange && (
        <StudentActivationModal
          studentName={studentStatusChange.name}
          isActive={studentStatusChange.isActive}
          error={studentStatusError}
          isUpdating={isUpdatingStudentStatus}
          onClose={() => {
            if (!isUpdatingStudentStatus) setStudentStatusChange(null)
          }}
          onConfirm={confirmStudentStatusChange}
        />
      )}
      {selectedNotebookStudent && (
        <CreateNotebookModal
          student={selectedNotebookStudent}
          studentId={selectedNotebookStudent.id}
          tutorId={tutorId}
          onClose={() => setSelectedNotebookStudent(null)}
          onCreated={(notebook) => handleNotebookCreated(notebook, selectedNotebookStudent.id)}
        />
      )}
    </main>
  )
}

export default Dashboard