import axiosInstance from '../service/axiosInstance'


const CLASSES    = '/api/accounts/tutors/'
const ME = '/api/accounts/me/'
const WALLET = '/api/accounts/wallet/'
const STUDENTS = '/api/accounts/students/'
const ACTIVATE_STUDENT = '/api/accounts/students/activate/'
const INVATATION = '/api/accounts/invitations/'
const REGISTERATION = '/api/accounts/register/'


export async function getTutors(){
    const response = await axiosInstance.get(CLASSES)
    return response.data
}

export async function getStudents(){
    const response = await axiosInstance.get(STUDENTS)
    return response.data
}

export async function updateStudentPrice(studentId, pricePerClass){
    const response = await axiosInstance.patch(STUDENTS, {
        student_id: studentId,
        price_per_class: pricePerClass,
    })
    return response.data
}

export async function activateStudent(studentId,data){
    const response = await axiosInstance.post(ACTIVATE_STUDENT, {
        student_id: studentId,
        is_active: data
    })

    return response.data
}

export async function getMe(){
    const response = await axiosInstance.get(ME)
    return response.data
}

export async function getWallet(){
    const response = await axiosInstance.get(WALLET)
    return response.data
}

export async function sendInvatation(){
    const response = await axiosInstance.post(INVATATION)
    return response.data
}

export async function userRegister(data){
    const response = await axiosInstance.post(REGISTERATION,data)
    return response.data
}