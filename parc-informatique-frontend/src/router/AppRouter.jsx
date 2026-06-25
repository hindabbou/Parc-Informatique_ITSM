import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { DashboardLayout } from '@/components/layout/DashboardLayout'

import Login from '@/pages/auth/Login'
import Dashboard from '@/pages/Dashboard'
import Materiels from '@/pages/Materiels'
import Pannes from '@/pages/Pannes'
import Affectations from '@/pages/Affectations'
import Demandes from '@/pages/Demandes'
import Maintenances from '@/pages/Maintenances'
import Users from '@/pages/Users'
import Notifications from '@/pages/Notifications'
import Logs from '@/pages/Logs'
import AnalyseIA from '@/pages/AnalyseIA'
import Profile from '@/pages/Profile'
import AgentIAPage from '@/pages/AgentIA'

function RequireAuth() {
  const { user, token } = useAuthStore()
  if (!user || !token) return <Navigate to="/login" replace />
  return <Outlet />
}

function RequireAdmin() {
  const { user } = useAuthStore()
  if (user?.role !== 'ADMIN') return <Navigate to="/dashboard" replace />
  return <Outlet />
}

function RequireAdminOrTech() {
  const { user } = useAuthStore()
  if (user?.role !== 'ADMIN' && user?.role !== 'TECHNICIEN') return <Navigate to="/dashboard" replace />
  return <Outlet />
}

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<Navigate to="/dashboard" replace />} />

        <Route element={<RequireAuth />}>
          <Route element={<DashboardLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/materiels" element={<Materiels />} />
            <Route path="/pannes" element={<Pannes />} />
            <Route path="/affectations" element={<Affectations />} />
            <Route path="/demandes" element={<Demandes />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/agent-ia" element={<AgentIAPage />} />

            {/* Admin + Technicien */}
            <Route element={<RequireAdminOrTech />}>
              <Route path="/maintenances" element={<Maintenances />} />
            </Route>

            {/* Admin only */}
            <Route element={<RequireAdmin />}>
              <Route path="/users" element={<Users />} />
              <Route path="/logs" element={<Logs />} />
              <Route path="/analyse-ia" element={<AnalyseIA />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
