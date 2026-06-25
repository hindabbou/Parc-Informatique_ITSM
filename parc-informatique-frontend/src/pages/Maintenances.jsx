import { useEffect, useState } from 'react'
import { Plus, Search, RefreshCw, Loader2, Wrench } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
  DialogFooter, DialogDescription,
} from '@/components/ui/dialog'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { maintenanceService } from '@/api/maintenanceService'
import { materielService } from '@/api/materielService'
import { userService } from '@/api/userService'
import { panneService } from '@/api/panneService'
import { useAuthStore } from '@/store/authStore'
import { formatDateTime } from '@/lib/utils'
import { toast } from '@/components/ui/toast'

export default function Maintenances() {
  const { user } = useAuthStore()
  const isAdmin = user?.role === 'ADMIN'
  const isTech = user?.role === 'TECHNICIEN'
  const [maintenances, setMaintenances] = useState([])
  const [materiels, setMateriels] = useState([])
  const [techniciens, setTechniciens] = useState([])
  const [pannes, setPannes] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [cloturerDialog, setCloturerDialog] = useState(null)
  const [resultat, setResultat] = useState('')
  const [form, setForm] = useState({
    type: 'CORRECTIVE', description: '', datePlanifiee: '',
    cout: '', resultat: '', panneId: '', technicienId: '', materielId: '',
  })
  const [saving, setSaving] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const data = user?.role === 'TECHNICIEN'
        ? await maintenanceService.getByTechnicien(user.userId)
        : await maintenanceService.getAll()
      setMaintenances(data)
    } catch {
      toast.error('Erreur lors du chargement')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    materielService.getAll().then(setMateriels).catch(() => {})
    userService.getTechniciens().then(setTechniciens).catch(() => {})
    if (isAdmin) {
      panneService.getByStatut('EN_COURS').then(setPannes).catch(() => {})
    }
  }, [isAdmin, user?.userId, user?.role])

  const filtered = maintenances.filter(m => {
    const q = search.toLowerCase()
    return !q ||
      m.description?.toLowerCase().includes(q) ||
      m.materiel?.nom?.toLowerCase().includes(q) ||
      m.technicien?.nom?.toLowerCase().includes(q)
  })

  const handleCreate = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await maintenanceService.create({
        ...form,
        cout: form.cout ? parseFloat(form.cout) : null,
        // TECHNICIEN : auto-assigné à lui-même, pas besoin de choisir
        technicienId: isTech ? user.userId : parseInt(form.technicienId),
        materielId: parseInt(form.materielId),
        panneId: form.panneId ? parseInt(form.panneId) : null,
      })
      toast.success('Maintenance créée')
      setDialogOpen(false)
      setForm({ type: 'CORRECTIVE', description: '', datePlanifiee: '', cout: '', resultat: '', panneId: '', technicienId: '', materielId: '' })
      load()
    } catch (err) {
      toast.error(err.response?.data?.erreur || 'Erreur')
    } finally {
      setSaving(false)
    }
  }

  const handleCloturer = async () => {
    if (!cloturerDialog) return
    setSaving(true)
    try {
      await maintenanceService.cloturer(cloturerDialog.id, resultat)
      toast.success('Maintenance clôturée')
      setCloturerDialog(null)
      setResultat('')
      load()
    } catch (err) {
      toast.error(err.response?.data?.erreur || 'Erreur')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">Maintenances</h1>
          <p className="text-sm text-muted-foreground">Suivi des interventions techniques</p>
        </div>
        {/* Seul l'ADMIN et le TECHNICIEN peuvent créer une maintenance */}
        {(isAdmin || isTech) && (
          <Button size="sm" className="gap-1.5 shrink-0" onClick={() => setDialogOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            Nouvelle maintenance
          </Button>
        )}
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Rechercher..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between py-4">
          <CardTitle className="text-base">{filtered.length} maintenance{filtered.length !== 1 ? 's' : ''}</CardTitle>
          <Button variant="ghost" size="icon" onClick={load}>
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
              <Wrench className="h-12 w-12 mb-3 opacity-30" />
              <p>Aucune maintenance</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Type</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Description</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Matériel</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Technicien</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Planifié</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Réalisé</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Coût</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Statut</th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(m => (
                    <tr key={m.id} className="border-b hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3">
                        <Badge variant={m.type === 'CORRECTIVE' ? 'destructive' : 'primary'}>
                          {m.type}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 max-w-xs">
                        <p className="line-clamp-2">{m.description}</p>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{m.materiel?.nom}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {m.technicien ? `${m.technicien.prenom} ${m.technicien.nom}` : '—'}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground text-xs">{formatDateTime(m.datePlanifiee)}</td>
                      <td className="px-4 py-3 text-muted-foreground text-xs">{formatDateTime(m.dateRealisee) || '—'}</td>
                      <td className="px-4 py-3">{m.cout ? `${m.cout.toFixed(2)} €` : '—'}</td>
                      <td className="px-4 py-3">
                        <Badge variant={m.dateRealisee ? 'success' : 'warning'}>
                          {m.dateRealisee ? 'Clôturée' : 'En cours'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        {!m.dateRealisee && (isAdmin || (isTech && m.technicien?.id === user?.userId)) && (
                          <div className="flex justify-end">
                            <Button
                              variant="outline" size="sm"
                              onClick={() => { setCloturerDialog(m); setResultat('') }}
                            >
                              Clôturer
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Nouvelle maintenance</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Type *</Label>
                <Select value={form.type} onValueChange={v => setForm(f => ({...f, type: v}))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CORRECTIVE">Corrective</SelectItem>
                    <SelectItem value="PREVENTIVE">Préventive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Matériel *</Label>
                <Select value={form.materielId} onValueChange={v => setForm(f => ({...f, materielId: v}))}>
                  <SelectTrigger><SelectValue placeholder="Choisir..." /></SelectTrigger>
                  <SelectContent>
                    {materiels.map(m => (
                      <SelectItem key={m.id} value={String(m.id)}>{m.nom}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {/* ADMIN choisit le technicien — TECHNICIEN est auto-assigné */}
              {isAdmin ? (
                <div className="space-y-2">
                  <Label>Technicien *</Label>
                  <Select value={form.technicienId} onValueChange={v => setForm(f => ({...f, technicienId: v}))}>
                    <SelectTrigger><SelectValue placeholder="Choisir..." /></SelectTrigger>
                    <SelectContent>
                      {techniciens.map(t => (
                        <SelectItem key={t.id} value={String(t.id)}>{t.prenom} {t.nom}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : (
                <div className="space-y-2">
                  <Label>Technicien</Label>
                  <div className="flex h-10 w-full items-center rounded-md border bg-muted/50 px-3 text-sm text-muted-foreground">
                    {user?.prenom} {user?.nom} <span className="ml-2 text-xs">(vous)</span>
                  </div>
                </div>
              )}
              <div className="space-y-2">
                <Label>Panne liée</Label>
                <Select value={form.panneId} onValueChange={v => setForm(f => ({...f, panneId: v}))}>
                  <SelectTrigger><SelectValue placeholder="Optionnel..." /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">Aucune</SelectItem>
                    {pannes.map(p => (
                      <SelectItem key={p.id} value={String(p.id)}>#{p.id} — {p.description?.slice(0, 30)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Date planifiée</Label>
                <Input type="datetime-local" value={form.datePlanifiee} onChange={e => setForm(f => ({...f, datePlanifiee: e.target.value}))} />
              </div>
              <div className="space-y-2">
                <Label>Coût estimé (€)</Label>
                <Input type="number" min="0" step="0.01" value={form.cout} onChange={e => setForm(f => ({...f, cout: e.target.value}))} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea value={form.description} onChange={e => setForm(f => ({...f, description: e.target.value}))} rows={3} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Annuler</Button>
              <Button type="submit" disabled={saving || !form.materielId || (isAdmin && !form.technicienId)}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Créer
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Cloturer dialog */}
      <Dialog open={!!cloturerDialog} onOpenChange={() => setCloturerDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Clôturer la maintenance</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="p-3 rounded-lg bg-muted/50 text-sm">
              <p className="font-medium">{cloturerDialog?.description}</p>
              <p className="text-muted-foreground">Matériel: {cloturerDialog?.materiel?.nom}</p>
            </div>
            <div className="space-y-2">
              <Label>Résultat / Compte-rendu *</Label>
              <Textarea
                required
                value={resultat}
                onChange={e => setResultat(e.target.value)}
                placeholder="Décrivez le travail effectué et le résultat..."
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCloturerDialog(null)}>Annuler</Button>
            <Button onClick={handleCloturer} disabled={!resultat || saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Clôturer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
