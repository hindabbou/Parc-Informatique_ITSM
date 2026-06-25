import { useEffect, useState } from 'react'
import { Bell, Check, CheckCheck, RefreshCw, Loader2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { notificationService } from '@/api/notificationService'
import { useAuthStore } from '@/store/authStore'
import { formatDateTime } from '@/lib/utils'
import { toast } from '@/components/ui/toast'

const TYPE_COLORS = {
  PANNE: 'destructive',
  MISSION: 'primary',
  AFFECTATION: 'success',
  DEMANDE: 'warning',
  ALERTE_IA: 'destructive',
  RESOLUTION: 'success',
}

const TYPE_ICONS = {
  PANNE: '🔧',
  MISSION: '👷',
  AFFECTATION: '💻',
  DEMANDE: '📋',
  ALERTE_IA: '🤖',
  RESOLUTION: '✅',
}

export default function Notifications() {
  const { user } = useAuthStore()
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [filterLue, setFilterLue] = useState('ALL')

  const load = async () => {
    setLoading(true)
    try {
      const data = await notificationService.getByUser(user.userId)
      setNotifications(data.content ?? data)
    } catch {
      toast.error('Erreur lors du chargement')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [user?.userId])

  const filtered = notifications.filter(n => {
    if (filterLue === 'UNREAD') return !n.lue
    if (filterLue === 'READ') return n.lue
    return true
  })

  const unreadCount = notifications.filter(n => !n.lue).length

  const handleMarkRead = async (id) => {
    try {
      await notificationService.markRead(id)
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, lue: true } : n))
    } catch {}
  }

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllRead(user.userId)
      setNotifications(prev => prev.map(n => ({ ...n, lue: true })))
      toast.success('Toutes les notifications marquées comme lues')
    } catch {
      toast.error('Erreur')
    }
  }

  return (
    <div className="space-y-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            Notifications
            {unreadCount > 0 && (
              <span className="rounded-full bg-destructive px-2 py-0.5 text-[11px] font-semibold text-destructive-foreground">
                {unreadCount}
              </span>
            )}
          </h1>
          <p className="text-sm text-muted-foreground">Vos alertes et mises à jour</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {unreadCount > 0 && (
            <Button variant="outline" size="sm" className="gap-1.5" onClick={handleMarkAllRead}>
              <CheckCheck className="h-3.5 w-3.5" />
              Tout marquer lu
            </Button>
          )}
          <Button variant="ghost" size="icon" onClick={load}>
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2">
        {[
          { key: 'ALL', label: `Toutes (${notifications.length})` },
          { key: 'UNREAD', label: `Non lues (${unreadCount})` },
          { key: 'READ', label: `Lues (${notifications.length - unreadCount})` },
        ].map(f => (
          <button
            key={f.key}
            onClick={() => setFilterLue(f.key)}
            className={`px-3 py-1.5 rounded-lg border text-sm font-medium transition-colors ${
              filterLue === f.key
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-card hover:bg-muted border-border'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Notifications list */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
          <Bell className="h-12 w-12 mb-3 opacity-30" />
          <p>Aucune notification</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map(n => (
            <div
              key={n.id}
              className={`flex items-start gap-4 rounded-xl border p-4 transition-colors ${
                !n.lue ? 'bg-accent/30 border-accent' : 'bg-card'
              }`}
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted text-lg">
                {TYPE_ICONS[n.type] || '🔔'}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium text-sm">{n.titre}</p>
                    <p className="text-sm text-muted-foreground mt-0.5">{n.message}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant={TYPE_COLORS[n.type] || 'secondary'} className="text-xs">
                      {n.type}
                    </Badge>
                    {!n.lue && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => handleMarkRead(n.id)}
                        title="Marquer comme lu"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mt-2">{formatDateTime(n.dateEnvoi)}</p>
              </div>
              {!n.lue && (
                <div className="mt-1.5 h-2 w-2 rounded-full bg-primary shrink-0" />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
