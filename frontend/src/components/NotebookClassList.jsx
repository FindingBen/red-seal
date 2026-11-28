import ClassNameEditor from './ClassNameEditor.jsx'

function formatClassDate(dateValue) {
  if (!dateValue) return ''
  const date = new Date(dateValue)
  if (Number.isNaN(date.getTime())) return ''

  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function NotebookClassList({
  classes,
  error,
  isLoading,
  selectedClassId,
  isTutor,
  onSelectClass,
  onClassUpdated,
}) {
  return (
    <aside className="w-full shrink-0 rounded-lg border border-[#dadce0] bg-white p-3 lg:w-64" aria-labelledby="notebook-classes-title">
      <h2 id="notebook-classes-title" className="px-2 py-2 text-sm font-semibold text-[#202124]">Classes</h2>
      {isLoading ? (
        <p role="status" className="px-2 py-3 text-sm text-[#5f6368]">Loading classes...</p>
      ) : error ? (
        <p role="alert" className="px-2 py-3 text-sm text-red-700">Could not load classes: {error}</p>
      ) : classes.length === 0 ? (
        <p className="px-2 py-3 text-sm text-[#5f6368]">No classes yet.</p>
      ) : (
        <ul className="max-h-64 space-y-1 overflow-y-auto lg:max-h-[70vh]">
          {classes.map((classItem) => {
            const classId = classItem.class_id
            if (!classId) return null

            return (
              <li key={classId} className="flex items-start gap-1">
                <button
                  type="button"
                  onClick={() => onSelectClass(classItem)}
                  aria-current={selectedClassId === classId ? 'page' : undefined}
                  className={`block min-w-0 flex-1 rounded-md px-3 py-2 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c5c99] ${
                    selectedClassId === classId ? 'bg-[#e8f0fe]' : 'hover:bg-[#f1f3f4]'
                  }`}
                >
                  <span className="block truncate text-sm font-medium text-[#202124]">
                    {classItem.class_name || 'Scheduled class'}
                  </span>
                  {formatClassDate(classItem.scheduled_date) && (
                    <span className="mt-1 block text-xs text-[#5f6368]">
                      {formatClassDate(classItem.scheduled_date)}
                    </span>
                  )}
                </button>
                <ClassNameEditor
                  classItem={classItem}
                  isTutor={isTutor}
                  onUpdated={onClassUpdated}
                />
              </li>
            )
          })}
        </ul>
      )}
    </aside>
  )
}

export default NotebookClassList
