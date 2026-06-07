import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './store/authStore'

import LoginPage from './pages/LoginPage'

import AdminDashboard from './pages/AdminDashboard'
import SeniorManagerDashboard from './pages/SeniorManagerDashboard'
import RecruiterDashboard from './pages/RecruiterDashboard'
import EmployeeDashboard from './pages/EmployeeDashboard'

import EmployeeManagement from './pages/EmployeeManagement'
import AttendancePage from './pages/AttendancePage'
import LeavePage from './pages/LeavePage'
import PayrollPage from './pages/PayrollPage'
import PerformancePage from './pages/PerformancePage'
import JobBoardPage from './pages/JobBoardPage'

import ScreeningRoom from './pages/ScreeningRoom'

function Protected({ children, roles }) {
  const { token, role } = useAuthStore()
  if (!token) return <Navigate to="/login" replace />
  if (roles && !roles.includes(role)) return <Navigate to="/login" replace />
  return children
}

function LoginRoute() {
  const { token, role } = useAuthStore()
  if (token) {
    if (role === 'Admin') return <Navigate to="/admin" replace />
    if (role === 'Manager') return <Navigate to="/manager" replace />
    if (role === 'Employee') return <Navigate to="/employee" replace />
    if (role === 'Candidate') return <Navigate to="/screening" replace />
    return <Navigate to="/dashboard" replace /> // Recruiter
  }
  return <LoginPage />
}

function RootRedirect() {
  const { token, role } = useAuthStore()
  if (!token) return <Navigate to="/login" replace />
  if (role === 'Admin') return <Navigate to="/admin" replace />
  if (role === 'Manager') return <Navigate to="/manager" replace />
  if (role === 'Employee') return <Navigate to="/employee" replace />
  if (role === 'Candidate') return <Navigate to="/screening" replace />
  return <Navigate to="/dashboard" replace />
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginRoute />} />

        <Route path="/admin" element={<Protected roles={['Admin']}><AdminDashboard /></Protected>} />

        <Route path="/manager" element={<Protected roles={['Manager']}><SeniorManagerDashboard /></Protected>} />

        <Route path="/dashboard" element={<Protected roles={['Recruiter', 'Admin']}><RecruiterDashboard /></Protected>} />

        <Route path="/employee" element={<Protected roles={['Employee']}><EmployeeDashboard /></Protected>} />
        <Route path="/my-attendance" element={<Protected roles={['Employee']}><AttendancePage /></Protected>} />
        <Route path="/my-leave" element={<Protected roles={['Employee']}><LeavePage /></Protected>} />
        <Route path="/my-payroll" element={<Protected roles={['Employee']}><PayrollPage /></Protected>} />
        <Route path="/my-performance" element={<Protected roles={['Employee']}><PerformancePage /></Protected>} />

        <Route path="/employees" element={<Protected roles={['Admin', 'Manager', 'Recruiter']}><EmployeeManagement /></Protected>} />
        <Route path="/departments" element={<Protected roles={['Admin', 'Manager']}><EmployeeManagement /></Protected>} />
        <Route path="/attendance" element={<Protected roles={['Admin', 'Manager', 'Recruiter']}><AttendancePage /></Protected>} />
        <Route path="/leave" element={<Protected roles={['Admin', 'Manager', 'Recruiter']}><LeavePage /></Protected>} />
        <Route path="/payroll" element={<Protected roles={['Admin', 'Manager']}><PayrollPage /></Protected>} />
        <Route path="/performance" element={<Protected roles={['Admin', 'Manager', 'Recruiter']}><PerformancePage /></Protected>} />
        <Route path="/jobs" element={<Protected roles={['Admin', 'Manager', 'Recruiter']}><JobBoardPage /></Protected>} />

        <Route path="/screening" element={<Protected roles={['Employee', 'Candidate', 'Recruiter']}><ScreeningRoom /></Protected>} />

        <Route path="*" element={<RootRedirect />} />
      </Routes>
    </BrowserRouter>
  )
}