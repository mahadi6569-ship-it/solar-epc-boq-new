import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import { ToastContainer, Spinner } from './components/ui'
import Login from './pages/Login'
import Signup from './pages/Signup'
import DashboardLayout from './components/DashboardLayout'
import Dashboard from './pages/Dashboard'
import Projects from './pages/Projects'
import ProjectDetail from './pages/ProjectDetail'
import Products from './pages/Products'
import SystemRules from './pages/SystemRules'
import AccessControl from './pages/AccessControl'
import TeamChat from './pages/TeamChat'
import AiChat from './pages/AiChat'
import Approvals from './pages/Approvals'
import CompanySettings from './pages/CompanySettings'
import BackupRestore from './pages/BackupRestore'

function ProtectedRoute({ children, adminOnly }: { children: React.ReactNode; adminOnly?: boolean }) {
  const { session, profile, loading, isAdmin } = useAuth()
  const location = useLocation()
  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
        <Spinner size={36} />
      </div>
    )
  }
  if (!session) return <Navigate to="/login" state={{ from: location }} replace />
  if (adminOnly && !isAdmin) return <Navigate to="/" replace />
  return <>{children}</>
}

export default function App() {
  const { session, loading } = useAuth()
  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
        <Spinner size={36} />
      </div>
    )
  }
  return (
    <>
      <Routes>
        <Route path="/login" element={session ? <Navigate to="/" replace /> : <Login />} />
        <Route path="/signup" element={session ? <Navigate to="/" replace /> : <Signup />} />
        <Route path="/" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
          <Route index element={<Dashboard />} />
          <Route path="projects" element={<Projects />} />
          <Route path="projects/:id" element={<ProjectDetail />} />
          <Route path="products" element={<Products />} />
          <Route path="rules" element={<SystemRules />} />
          <Route path="chat" element={<TeamChat />} />
          <Route path="ai" element={<AiChat />} />
          <Route path="approvals" element={<ProtectedRoute adminOnly><Approvals /></ProtectedRoute>} />
          <Route path="access-control" element={<ProtectedRoute adminOnly><AccessControl /></ProtectedRoute>} />
          <Route path="company-settings" element={<ProtectedRoute adminOnly><CompanySettings /></ProtectedRoute>} />
          <Route path="backup" element={<ProtectedRoute adminOnly><BackupRestore /></ProtectedRoute>} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <ToastContainer />
    </>
  )
}
