import { useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Class from './pages/Class.jsx'
import Dashboard from './pages/Dashboard.jsx'
import StudentPage from './pages/StudentPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import RegistrationPage from './pages/RegistrationPage.jsx'
import LessonsTimetable from './pages/LessonsTimetable.jsx'
import PaymentReturnPage from './pages/PaymentReturnPage.jsx'
import StripeCancelPage from './pages/StripeCancelPage.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'


function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  return  (
    <BrowserRouter>
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register/:token" element={<RegistrationPage />} />
      <Route path="/stripe_cancel" element={<StripeCancelPage />} />
      <Route
        path="/payment/success"
        element={
          <ProtectedRoute>
            <PaymentReturnPage result="success" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/stripe/purchase_success"
        element={
          <ProtectedRoute>
            <PaymentReturnPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/payment/cancel"
        element={
          <ProtectedRoute>
            <PaymentReturnPage result="cancel" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/class/:classId"
        element={
          <ProtectedRoute>
            <Class />
          </ProtectedRoute>
        }
      />
      <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/students/:studentId/notebook"
            element={
              <ProtectedRoute>
                <StudentPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/lessons"
            element={
              <ProtectedRoute>
                <LessonsTimetable />
              </ProtectedRoute>
            }
          />
    </Routes>
    </BrowserRouter>
  )
}

export default App
