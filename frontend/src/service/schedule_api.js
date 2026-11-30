import axiosInstance from '../service/axiosInstance'


const SCHEDULE    = '/api/schedule/v1'
const TUTOR_SCHEUDLE = '/api/schedule/tutor/v1'
const TUTOR_BOOKING = '/api/schedule/tutor/book/'
const BOOKED_SESSION = '/api/schedule/tutor/calendar/'



export async function createSchedule(data) {
  const response = await axiosInstance.post(`${SCHEDULE}/`, data)
  return response.data
}

export async function createTutorBooking(data) {
  const response = await axiosInstance.post(TUTOR_BOOKING, data)
  return response.data
}

export async function createAvailability(data) {
  const response = await axiosInstance.post(`${TUTOR_SCHEUDLE}/`, data, { timeout: 30000 })
  return response.data
}

export async function updateSchedule(scheduleId, data) {
  if (scheduleId === undefined || scheduleId === null || scheduleId === '') {
    throw new Error('A schedule ID is required to update this schedule.')
  }

  const response = await axiosInstance.patch(
    `${TUTOR_SCHEUDLE}/${encodeURIComponent(scheduleId)}/`,
    data,
    { timeout: 30000 },
  )
  return response.data
}

export async function getAvailability() {
  const response = await axiosInstance.get(`${TUTOR_SCHEUDLE}/`, { timeout: 30000 })
  return response.data
}

export async function getBookedSessions() {
  const response = await axiosInstance.get(BOOKED_SESSION, { timeout: 30000 })
  return response.data
}