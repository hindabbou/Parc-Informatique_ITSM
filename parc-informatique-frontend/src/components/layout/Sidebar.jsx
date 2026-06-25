import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Monitor, AlertTriangle, Users, Link2,
  ClipboardList, Wrench, Bell, FileText, Bot, LogOut,
  ChevronLeft, ChevronRight, Shield, X, Settings, UserCircle,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/authStore'

/* ─── Nav config ─────────────────────────────────────────── */
const sections = {
  overview: {
    label: 'Vue d\'ensemble',
    all: [
      { to: '/dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
      { to: '/profile',   label: 'Mon profil',      icon: UserCircle },
    ],
  },
  gestion: {
    label: 'Gestion',
    admin: [
      { to: '/materiels',    label: 'Matériels',      icon: Monitor },
      { to: '/pannes',       label: 'Pannes',          icon: AlertTriangle },
      { to: '/affectations', label: 'Affectations',    icon: Link2 },
      { to: '/demandes',     label: 'Demandes',        icon: ClipboardList },
      { to: '/maintenances', label: 'Maintenances',    icon: Wrench },
    ],
    technicien: [
      { to: '/materiels',    label: 'Matériels',       icon: Monitor },
      { to: '/pannes',       label: 'Pannes',          icon: AlertTriangle },
      { to: '/maintenances', label: 'Maintenances',    icon: Wrench },
    ],
    employe: [
      { to: '/materiels',    label: 'Mes Matériels',   icon: Monitor },
      { to: '/affectations', label: 'Mes Affectations',icon: Link2 },
      { to: '/demandes',     label: 'Mes Demandes',    icon: ClipboardList },
      { to: '/pannes',       label: 'Déclarer Panne',  icon: AlertTriangle },
    ],
  },
  systeme: {
    label: 'Système',
    admin: [
      { to: '/users',         label: 'Utilisateurs', icon: Users },
      { to: '/notifications', label: 'Notifications',icon: Bell },
      { to: '/logs',          label: 'Logs Audit',   icon: FileText },
      { to: '/analyse-ia',    label: 'Analyse IA',   icon: Bot },
    ],
    technicien: [
      { to: '/notifications', label: 'Notifications', icon: Bell },
      { to: '/agent-ia',      label: 'Assistant IA',  icon: Bot },
    ],
    employe: [
      { to: '/notifications', label: 'Notifications', icon: Bell },
      { to: '/agent-ia',      label: 'Assistant IA',  icon: Bot },
    ],
  },
}

/* ─── Single nav link ─────────────────────────────────────── */
function NavItem({ to, label, icon: Icon, collapsed }) {
  return (
    <NavLink
      to={to}
      title={collapsed ? label : undefined}
      className={({ isActive }) =>
        cn(
          'group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200',
          isActive
            ? 'bg-sidebar-accent text-sidebar-primary'
            : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground',
          collapsed && 'justify-center px-2'
        )
      }
    >
      <Icon
        className={cn(
          'h-[18px] w-[18px] shrink-0 transition-colors',
          'text-sidebar-foreground/50 group-hover:text-sidebar-foreground/80'
        )}
        style={{ '--tw-text-opacity': 1 }}
      />
      {!collapsed && <span className="flex-1">{label}</span>}
    </NavLink>
  )
}

/* ─── Section group ───────────────────────────────────────── */
function SectionGroup({ label, items, collapsed }) {
  const [open, setOpen] = useState(true)
  if (!items.length) return null

  return (
    <div>
      {!collapsed && (
        <button
          onClick={() => setOpen(o => !o)}
          className="flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-[10px] font-semibold uppercase tracking-widest text-sidebar-foreground/30 transition-colors hover:text-sidebar-foreground/50"
        >
          <span className="flex-1 text-start">{label}</span>
          <ChevronRight
            className={cn(
              'size-3 transition-transform duration-200',
              open && 'rotate-90'
            )}
          />
        </button>
      )}
      {(open || collapsed) && (
        <div className="mt-1 space-y-0.5">
          {items.map(item => (
            <NavItem key={item.to} {...item} collapsed={collapsed} />
          ))}
        </div>
      )}
    </div>
  )
}

/* ─── Sidebar component ───────────────────────────────────── */
export function Sidebar({ collapsed, onCollapse, mobile, onClose }) {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  const role = user?.role?.toLowerCase() || 'employe'

  const overviewItems = [...(sections.overview.all || [])]
  const gestionItems  = [...(sections.gestion[role] || [])]
  const systemeItems  = [...(sections.systeme[role] || [])]

  const initials = user
    ? `${user.prenom?.[0] || ''}${user.nom?.[0] || ''}`.toUpperCase()
    : '?'

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <aside
      className={cn(
        'fixed top-0 left-0 z-40 flex h-screen flex-col border-r border-sidebar-border bg-sidebar transition-all duration-300 ease-in-out',
        collapsed ? 'w-[68px]' : 'w-[260px]',
        mobile ? 'lg:hidden' : 'hidden lg:flex'
      )}
    >
      {/* ── Logo ── */}
      <div className="flex h-16 items-center gap-3 border-b border-sidebar-border px-4">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary">
          <Shield className="h-4 w-4 text-sidebar-primary-foreground" />
        </div>
        {!collapsed && (
          <div className="flex flex-col">
            <span className="text-sm font-bold tracking-tight text-sidebar-foreground">
              Parc Info
            </span>
            <span className="text-[10px] font-medium uppercase tracking-widest text-sidebar-foreground/40">
              ITSM Platform
            </span>
          </div>
        )}
        {mobile && (
          <button
            onClick={onClose}
            className="ml-auto flex h-7 w-7 items-center justify-center rounded-md text-sidebar-foreground/50 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* ── Nav ── */}
      <nav
        role="navigation"
        className="scrollbar-fade flex-1 space-y-3 overflow-y-auto px-3 py-4"
      >
        <SectionGroup label="Vue d'ensemble" items={overviewItems} collapsed={collapsed} />
        {gestionItems.length > 0 && (
          <SectionGroup label="Gestion" items={gestionItems} collapsed={collapsed} />
        )}
        {systemeItems.length > 0 && (
          <>
            <div className="my-2 border-t border-sidebar-border" />
            <SectionGroup label="Système" items={systemeItems} collapsed={collapsed} />
          </>
        )}
      </nav>

      {/* ── User footer ── */}
      <div className="border-t border-sidebar-border p-3">
        <div className="flex items-center gap-2">
          <div
            className={cn(
              'flex flex-1 items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-sidebar-accent/50',
              collapsed && 'justify-center'
            )}
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sidebar-primary/80 to-sidebar-primary text-[11px] font-bold text-sidebar-primary-foreground">
              {initials}
            </div>
            {!collapsed && (
              <div className="flex flex-1 flex-col min-w-0">
                <span className="text-sm font-medium text-sidebar-foreground truncate">
                  {user?.prenom} {user?.nom}
                </span>
                <span className="text-[11px] text-sidebar-foreground/50 capitalize">
                  {user?.role?.toLowerCase()}
                </span>
              </div>
            )}
          </div>
          {!collapsed && (
            <button
              aria-label="Déconnexion"
              onClick={handleLogout}
              className="rounded-md p-1.5 text-sidebar-foreground/40 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground/70"
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* ── Collapse toggle (desktop only) ── */}
      {!mobile && (
        <button
          aria-label={collapsed ? 'Étendre' : 'Réduire'}
          onClick={onCollapse}
          className="absolute -right-3 top-20 flex h-6 w-6 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-md transition-all hover:bg-accent focus-visible:outline-none"
        >
          <ChevronLeft
            className={cn(
              'h-3.5 w-3.5 transition-transform duration-300',
              collapsed && 'rotate-180'
            )}
          />
        </button>
      )}
    </aside>
  )
}
