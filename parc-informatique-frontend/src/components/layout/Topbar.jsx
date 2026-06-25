import { useLocation, useNavigate } from 'react-router-dom'
import { Bell, Menu, Sun, Moon, Search, LayoutDashboard, Monitor, AlertTriangle, Repeat2, FileQuestion, Wrench, Users, BellIcon, ClipboardList, BrainCircuit } from 'lucide-react'
import { useEffect, useState, useRef, useCallback } from 'react'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAuthStore } from '@/store/authStore'
import { notificationService } from '@/api/notificationService'
import { formatDateTime } from '@/lib/utils'

const PAGES = [
  { label: 'Tableau de bord',   path: '/dashboard',     icon: LayoutDashboard },
  { label: 'Matériels',         path: '/materiels',     icon: Monitor },
  { label: 'Pannes',            path: '/pannes',        icon: AlertTriangle },
  { label: 'Affectations',      path: '/affectations',  icon: Repeat2 },
  { label: 'Demandes Matériel', path: '/demandes',      icon: FileQuestion },
  { label: 'Maintenances',      path: '/maintenances',  icon: Wrench },
  { label: 'Utilisateurs',      path: '/users',         icon: Users },
  { label: 'Notifications',     path: '/notifications', icon: BellIcon },
  { label: 'Logs Audit',        path: '/logs',          icon: ClipboardList },
  { label: 'Analyse IA',        path: '/analyse-ia',    icon: BrainCircuit },
]

const pageTitles = {
  '/dashboard':    'Tableau de bord',
  '/materiels':    'Matériels',
  '/pannes':       'Pannes',
  '/affectations': 'Affectations',
  '/demandes':     'Demandes Matériel',
  '/maintenances': 'Maintenances',
  '/users':        'Utilisateurs',
  '/notifications':'Notifications',
  '/logs':         'Logs Audit',
  '/analyse-ia':   'Analyse IA',
}

export function Topbar({ onMenuToggle }) {
  const location = useLocation()
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'))
  const [cmdOpen, setCmdOpen] = useState(false)
  const [cmdQuery, setCmdQuery] = useState('')
  const [cmdIndex, setCmdIndex] = useState(0)
  const inputRef = useRef(null)

  const toggleTheme = () => {
    const next = !isDark
    setIsDark(next)
    document.documentElement.classList.toggle('dark', next)
    localStorage.setItem('theme', next ? 'dark' : 'light')
  }

  const initials = user
    ? `${user.prenom?.[0] || ''}${user.nom?.[0] || ''}`.toUpperCase()
    : '?'

  /* ── Command palette ── */
  const openCmd = useCallback(() => {
    setCmdQuery('')
    setCmdIndex(0)
    setCmdOpen(true)
  }, [])

  const closeCmd = useCallback(() => {
    setCmdOpen(false)
    setCmdQuery('')
  }, [])

  const filtered = PAGES.filter(p =>
    p.label.toLowerCase().includes(cmdQuery.toLowerCase())
  )

  const confirmSelection = useCallback((path) => {
    navigate(path)
    closeCmd()
  }, [navigate, closeCmd])

  // Keyboard shortcut Ctrl+K / ⌘K
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        cmdOpen ? closeCmd() : openCmd()
      }
      if (e.key === 'Escape' && cmdOpen) closeCmd()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [cmdOpen, openCmd, closeCmd])

  // Focus input when palette opens
  useEffect(() => {
    if (cmdOpen) {
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [cmdOpen])

  // Arrow navigation inside palette
  const onInputKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setCmdIndex(i => Math.min(i + 1, filtered.length - 1)) }
    if (e.key === 'ArrowUp')   { e.preventDefault(); setCmdIndex(i => Math.max(i - 1, 0)) }
    if (e.key === 'Enter' && filtered[cmdIndex]) confirmSelection(filtered[cmdIndex].path)
  }

  /* ── Notifications ── */
  useEffect(() => {
    if (!user?.userId) return
    const load = async () => {
      try {
        const [notifs, count] = await Promise.all([
          notificationService.getByUser(user.userId),
          notificationService.countUnread(user.userId),
        ])
        setNotifications(notifs.slice(0, 5))
        setUnreadCount(typeof count === 'object' ? (count.nonLues ?? 0) : count)
      } catch {}
    }
    load()
    const id = setInterval(load, 30000)
    return () => clearInterval(id)
  }, [user?.userId])

  const handleMarkRead = async (id) => {
    try {
      await notificationService.markRead(id)
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, lue: true } : n))
      setUnreadCount(prev => Math.max(0, prev - 1))
    } catch {}
  }

  return (
    <>
      <header className="flex h-16 items-center justify-between border-b border-border bg-background/80 px-4 backdrop-blur-xl sm:px-6">
        {/* Left */}
        <div className="flex items-center gap-3">
          <button
            aria-label="Ouvrir le menu"
            onClick={onMenuToggle}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>

          {/* Search trigger */}
          <button
            onClick={openCmd}
            className="relative hidden h-9 w-72 items-center rounded-lg border border-input bg-muted/40 ps-9 pe-4 text-start text-sm text-muted-foreground/50 transition-colors hover:bg-muted/60 sm:flex"
          >
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/60" />
            Rechercher...
            <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded border border-border bg-muted px-1.5 text-[10px] font-medium text-muted-foreground">
              ⌘K
            </kbd>
          </button>
        </div>

        {/* Right */}
        <div className="flex items-center gap-2">
          <div className="mx-1 hidden h-6 w-px bg-border sm:block" />

          {/* Theme toggle */}
          <button
            aria-label="Changer le thème"
            onClick={toggleTheme}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {/* Notifications */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                aria-label="Notifications"
                className="relative flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-destructive" />
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80">
              <DropdownMenuLabel className="flex items-center justify-between">
                <span>Notifications</span>
                {unreadCount > 0 && (
                  <span className="rounded-full bg-destructive px-2 py-0.5 text-[10px] font-semibold text-destructive-foreground">
                    {unreadCount}
                  </span>
                )}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {notifications.length === 0 ? (
                <div className="p-4 text-center text-sm text-muted-foreground">
                  Aucune notification
                </div>
              ) : (
                notifications.map(n => (
                  <DropdownMenuItem
                    key={n.id}
                    className={`flex flex-col items-start gap-1 p-3 cursor-pointer ${!n.lue ? 'bg-primary/[0.03]' : ''}`}
                    onClick={() => handleMarkRead(n.id)}
                  >
                    <div className="flex items-center justify-between w-full gap-2">
                      <span className="font-medium text-xs leading-snug">{n.titre}</span>
                      {!n.lue && <span className="h-2 w-2 rounded-full bg-primary shrink-0" />}
                    </div>
                    <span className="text-xs text-muted-foreground leading-snug line-clamp-2">{n.message}</span>
                    <span className="text-[10px] text-muted-foreground/60">{formatDateTime(n.dateEnvoi)}</span>
                  </DropdownMenuItem>
                ))
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => navigate('/notifications')}
                className="justify-center text-center text-sm text-primary"
              >
                Voir toutes les notifications
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* User avatar */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                aria-label="Menu utilisateur"
                className="ms-1 flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary transition-colors hover:bg-primary/20"
              >
                {initials}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>
                <div className="flex flex-col gap-0.5">
                  <span className="font-medium">{user?.prenom} {user?.nom}</span>
                  <span className="text-xs text-muted-foreground">{user?.email}</span>
                  <span className="mt-1 w-fit rounded-md bg-secondary px-2 py-0.5 text-[11px] font-medium text-secondary-foreground capitalize">
                    {user?.role?.toLowerCase()}
                  </span>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => { logout(); navigate('/login') }}
                className="text-destructive focus:text-destructive"
              >
                Déconnexion
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {/* ── Command Palette ── */}
      {cmdOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-[20vh]"
          onMouseDown={(e) => { if (e.target === e.currentTarget) closeCmd() }}
        >
          {/* Backdrop */}
          <div className="absolute inset-0 bg-background/60 backdrop-blur-sm" />

          {/* Panel */}
          <div className="relative z-10 w-full max-w-md overflow-hidden rounded-xl border border-border bg-card shadow-2xl">
            {/* Search input */}
            <div className="flex items-center gap-3 border-b border-border px-4 py-3">
              <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
              <input
                ref={inputRef}
                value={cmdQuery}
                onChange={e => { setCmdQuery(e.target.value); setCmdIndex(0) }}
                onKeyDown={onInputKey}
                placeholder="Rechercher une page..."
                className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
              <kbd className="rounded border border-border bg-muted px-1.5 text-[10px] font-medium text-muted-foreground">
                ESC
              </kbd>
            </div>

            {/* Results */}
            <div className="max-h-72 overflow-y-auto py-2">
              {filtered.length === 0 ? (
                <p className="px-4 py-6 text-center text-sm text-muted-foreground">
                  Aucun résultat pour "{cmdQuery}"
                </p>
              ) : (
                filtered.map((page, i) => {
                  const Icon = page.icon
                  const isActive = location.pathname === page.path
                  return (
                    <button
                      key={page.path}
                      onMouseEnter={() => setCmdIndex(i)}
                      onClick={() => confirmSelection(page.path)}
                      className={`flex w-full items-center gap-3 px-4 py-2.5 text-sm transition-colors ${
                        i === cmdIndex
                          ? 'bg-accent text-accent-foreground'
                          : 'text-foreground hover:bg-accent/50'
                      }`}
                    >
                      <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${
                        isActive ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
                      }`}>
                        <Icon className="h-3.5 w-3.5" />
                      </div>
                      <span className="flex-1 text-left">{page.label}</span>
                      {isActive && (
                        <span className="text-[10px] text-muted-foreground">Page actuelle</span>
                      )}
                    </button>
                  )
                })
              )}
            </div>

            {/* Footer hint */}
            <div className="flex items-center gap-3 border-t border-border px-4 py-2 text-[10px] text-muted-foreground">
              <span><kbd className="rounded border border-border bg-muted px-1">↑</kbd> <kbd className="rounded border border-border bg-muted px-1">↓</kbd> naviguer</span>
              <span><kbd className="rounded border border-border bg-muted px-1">↵</kbd> ouvrir</span>
              <span><kbd className="rounded border border-border bg-muted px-1">Esc</kbd> fermer</span>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
