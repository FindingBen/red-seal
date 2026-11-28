import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import NotebookClassContent from '../components/NotebookClassContent.jsx'
import NotebookClassList from '../components/NotebookClassList.jsx'
import { getMe } from '../service/account_api.js'
import { getBookedClasses, getClasses, getNotebook } from '../service/class_api.js'
import { getScheduleErrorMessage } from '../dateFunctionality/dateFunctionality.js'

function getNotebookStudentId(notebook) {
  const student = notebook?.student ?? notebook?.student_id
  if (typeof student === 'string') return student
  return student?.account_id || student?.id || student?.student_id
}

function getClassStudentId(classItem) {
  const student = classItem.student ?? classItem.student_id ?? classItem.student_account_id
  if (typeof student === 'string') return student
  return student?.account_id || student?.id || student?.student_id
}

function StudentPage() {
  const { studentId } = useParams()
  const [notebook, setNotebook] = useState(null)
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [classes, setClasses] = useState([])
  const [classesError, setClassesError] = useState('')
  const [isLoadingClasses, setIsLoadingClasses] = useState(true)
  const [selectedClass, setSelectedClass] = useState(null)
  const [isTutor, setIsTutor] = useState(false)

  useEffect(() => {
    let isActive = true

    async function loadNotebookAndClasses() {
      try {
        const response = await getNotebook()
        const notebooks = Array.isArray(response)
          ? response
          : response?.results || response?.notebooks
        if (!Array.isArray(notebooks)) {
          throw new Error('The notebook response has an unexpected format.')
        }

        const studentNotebook = notebooks.find((item) => getNotebookStudentId(item) === studentId)
        if (!studentNotebook) throw new Error('No notebook was found for this student.')
        if (isActive) setNotebook(studentNotebook)
      } catch (fetchError) {
        if (isActive) setError(getScheduleErrorMessage(fetchError))
      } finally {
        if (isActive) setIsLoading(false)
      }

      try {
        const account = await getMe()
        if (isActive) setIsTutor(account.user_type === 'tutor')
        if (account.user_type !== 'tutor' && (account.id || account.account_id) !== studentId) {
          throw new Error('You do not have access to this student notebook.')
        }

        const response = account.user_type === 'tutor'
          ? await getBookedClasses()
          : await getClasses()
        const classList = Array.isArray(response)
          ? response
          : response?.results || response?.classes
        if (!Array.isArray(classList)) {
          throw new Error('The class response has an unexpected format.')
        }

        const studentClasses = classList.filter((classItem) => getClassStudentId(classItem) === studentId)
        if (isActive) setClasses(studentClasses)
      } catch (fetchError) {
        if (isActive) setClassesError(getScheduleErrorMessage(fetchError))
      } finally {
        if (isActive) setIsLoadingClasses(false)
      }
    }

    loadNotebookAndClasses()

    return () => {
      isActive = false
    }
  }, [studentId])

  function handleClassUpdated(updatedClass) {
    setClasses((currentClasses) => currentClasses.map((classItem) => (
      classItem.class_id === updatedClass.class_id ? updatedClass : classItem
    )))
    setSelectedClass((currentClass) => (
      currentClass?.class_id === updatedClass.class_id ? updatedClass : currentClass
    ))
  }

  return (
    <main className="min-h-screen bg-[#f8f9fa] text-[#202124]">
      <header className="flex h-16 items-center gap-4 border-b border-[#dadce0] bg-white px-5 sm:px-8">
        <Link
          to="/dashboard"
          className="rounded-md px-3 py-2 text-sm font-medium text-[#5c5c99] transition hover:bg-[#f1f3f4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c5c99]"
        >
          Back to dashboard
        </Link>
        <span className="h-6 w-px bg-[#dadce0]" aria-hidden="true" />
        <div className="min-w-0">
          <h1 className="truncate text-base font-medium">Student notebook</h1>
          {notebook?.updated_at && (
            <p className="text-xs text-[#5f6368]">
              Updated {new Date(notebook.updated_at).toLocaleString()}
            </p>
          )}
        </div>
      </header>

      <section className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-8 sm:px-8 lg:flex-row">
        <NotebookClassList
          classes={classes}
          error={classesError}
          isLoading={isLoadingClasses}
          selectedClassId={selectedClass?.class_id}
          isTutor={isTutor}
          onSelectClass={setSelectedClass}
          onClassUpdated={handleClassUpdated}
        />
        {isLoading ? (
          <p role="status" className="flex-1 rounded-lg border border-[#dadce0] bg-white p-8 text-sm text-[#5f6368]">Loading notebook...</p>
        ) : error ? (
          <p role="alert" className="flex-1 rounded-lg border border-red-200 bg-white px-5 py-4 text-sm text-red-700">
            Could not load this notebook: {error}
          </p>
        ) : (
          selectedClass
            ? (
              <NotebookClassContent
                key={selectedClass.class_id}
                classItem={selectedClass}
                isTutor={isTutor}
                onClassUpdated={handleClassUpdated}
              />
            )
            : (
              <div className="min-h-[min(70vh,900px)] min-w-0 flex-1 border border-[#dadce0] bg-white px-8 py-12 shadow-[0_1px_3px_rgba(60,64,67,0.2)] sm:px-16 sm:py-16">
                <p className="mb-8 text-xs font-medium uppercase tracking-[0.16em] text-[#5f6368]">Notebook</p>
                <div className="min-h-[50vh] whitespace-pre-wrap text-base leading-7 text-[#202124]">
                  {notebook.content || notebook.notes || ''}
                </div>
              </div>
            )
        )}
      </section>
    </main>
  )
}

export default StudentPage
