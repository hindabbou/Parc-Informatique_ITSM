import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/authStore'
import AgentIA from '@/components/AgentIA'

export function DashboardLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const { user, token } = useAuthStore()

  return (
    <div className="min-h-screen bg-background">
      <div className="flex min-h-screen">
        {/* Desktop sidebar */}
        <Sidebar
          collapsed={collapsed}
          onCollapse={() => setCollapsed(c => !c)}
        />

        {/* Mobile sidebar (offcanvas) */}
        {mobileOpen && (
          <>
            <div
              className="fixed inset-0 z-40 bg-black/50 lg:hidden"
              onClick={() => setMobileOpen(false)}
            />
            <Sidebar
              mobile
              onClose={() => setMobileOpen(false)}
            />
          </>
        )}

        {/* Main content */}
        <div
          className={cn(
            'flex flex-1 flex-col transition-all duration-300',
            collapsed ? 'lg:ms-[68px]' : 'lg:ms-[260px]'
          )}
        >
          {/* Sticky topbar */}
          <div className="sticky top-0 z-30">
            <Topbar onMenuToggle={() => setMobileOpen(o => !o)} />
          </div>

          {/* Page content */}
          <main id="main-content" className="flex-1 p-4 sm:p-6">
            <Outlet />
          </main>
        </div>
      </div>

      {/* Agent IA flottant — visible pour tous les rôles */}
      {user && token && (
        <AgentIA
          userId={user.userId}
          userNom={`${user.prenom} ${user.nom}`}
          role={user.role}
          token={token}
          mode="floating"
        />
      )}
    </div>
  )
}
