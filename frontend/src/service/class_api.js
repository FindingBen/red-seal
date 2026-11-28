import axiosInstance from '../service/axiosInstance'


const CLASSES    = '/api/classes/v1/'
const BOOKED = '/api/classes/tutor/v1/'
const NOTEBOOK = '/api/classes/notebooks/'

export function removeBlockedClassContent(note) {
  if (!note.includes('sf-license-validation-banner')) return note

  const parsedContent = new DOMParser().parseFromString(note, 'text/html')
  const blockedElements = parsedContent.querySelectorAll('[id="sf-license-validation-banner"]')
  if (blockedElements.length === 0) return note

  blockedElements.forEach((element) => element.remove())
  return parsedContent.body.innerHTML
}

export async function getClasses() {
  const response = await axiosInstance.get(`${CLASSES}`)
  return response.data
}

export async function getClassById(classId) {
  const response = await axiosInstance.get(`${CLASSES}${encodeURIComponent(classId)}/`)
  return response.data
}

export async function updateClassName(classId, className) {
  if (!classId) throw new Error('A class ID is required to rename this class.')

  const response = await axiosInstance.patch(
    `${CLASSES}${encodeURIComponent(classId)}/`,
    { class_name: className },
  )
  return response.data
}

export async function getClassContent(classId) {
  const response = await axiosInstance.get(`${CLASSES}${encodeURIComponent(classId)}/content/`)
  return response.data
}

export async function updateClassContent(classId, notes) {
  const response = await axiosInstance.put(`${CLASSES}${encodeURIComponent(classId)}/content/`, {
    class_content: { notes },
  })
  return response.data
}

export async function getBookedClasses(){
  const response = await axiosInstance.get(BOOKED)
  return response.data
}

export async function createNotebook(data) {
  const response = await axiosInstance.post(NOTEBOOK, data)
  return response.data
}

export async function getNotebook() {
  const response = await axiosInstance.get(NOTEBOOK)
  return response.data
}