import { useEffect, useState } from 'react'
import { Plus, Search, RefreshCw, Loader2, AlertTriangle, CheckCircle2 } from 'lucide-react'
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
import { panneService } from '@/api/panneService'
import { materielService } from '@/api/materielService'
import { userService } from '@/api/userService'
import { useAuthStore } from '@/store/authStore'
import { AvisForm } from '@/components/AvisForm'
import { getStatusColor, getPrioriteColor, formatDateTime } from '@/lib/utils'
import { toast } from '@/components/ui/toast'

const PRIORITES = ['BASSE', 'MOYENNE', 'HAUTE', 'CRITIQUE']
const STATUTS = ['EN_ATTENTE', 'ASSIGNEE', 'EN_COURS', 'RESOLUE', 'FERMEE']
const STATUT_LABELS = {
  EN_ATTENTE: 'En attente',
  ASSIGNEE: 'Assignée',
  EN_COURS: 'En cours',
  RESOLUE: 'Résolue',
  FERMEE: 'Fermée',
}
const PRIORITE_LABELS = { BASSE: 'Basse', MOYENNE: 'Moyenne', HAUTE: 'Haute', CRITIQUE: 'Critique' }

export default function Pannes() {
  const { user } = useAuthStore()
  const isAdmin = user?.role === 'ADMIN'
  const isTech = user?.role === 'TECHNICIEN'
  const [pannes, setPannes] = useState([])
  const [materiels, setMateriels] = useState([])
  const [techniciens, setTechniciens] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterStatut, setFilterStatut] = useState('ALL')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [assignDialog, setAssignDialog] = useState(null)
  const [detailDialog, setDetailDialog] = useState(null)
  const [selectedTech, setSelectedTech] = useState('')
  const [form, setForm] = useState({ description: '', priorite: 'MOYENNE', materielId: '' })
  const [saving, setSaving] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      let pannesData
      if (isAdmin) {
        pannesData = await panneService.getAll()
      } else if (isTech) {
        pannesData = await panneService.getByTechnicien(user.userId)
      } else {
        pannesData = await panneService.getByEmploye(user.userId)
      }
      setPannes(pannesData)
    } catch {
      toast.error('Erreur lors du chargement des pannes')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    materielService.getAll().then(setMateriels).catch(() => {})
    if (isAdmin) {
      userService.getTechniciens().then(setTechniciens).catch(() => {})
    }
  }, [isAdmin, isTech, user?.userId])

  const filtered = pannes.filter(p => {
    const q = search.toLowerCase()
    const matchSearch = !q ||
      p.description?.toLowerCase().includes(q) ||
      p.materiel?.nom?.toLowerCase().includes(q) ||
      p.employe?.nom?.toLowerCase().includes(q)
    const matchStatut = filterStatut === 'ALL' || p.statut === filterStatut
    return matchSearch && matchStatut
  })

  const handleCreate = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await panneService.create({
        ...form,
        materielId: parseInt(form.materielId),
        employeId: user.userId,
      })
      toast.success('Panne déclarée avec succès')
      setDialogOpen(false)
      setForm({ description: '', priorite: 'MOYENNE', materielId: '' })
      load()
    } catch (err) {
      toast.error(err.response?.data?.erreur || 'Erreur lors de la déclaration')
    } finally {
      setSaving(false)
    }
  }

  const handleAssign = async () => {
    if (!assignDialog || !selectedTech) return
    setSaving(true)
    try {
      await panneService.assigner(assignDialog.id, parseInt(selectedTech))
      toast.success('Technicien assigné')
      setAssignDialog(null)
      setSelectedTech('')
      load()
    } catch (err) {
      toast.error(err.response?.data?.erreur || 'Erreur lors de l\'assignation')
    } finally {
      setSaving(false)
    }
  }

  const handleResoudre = async (id) => {
    try {
      await panneService.resoudre(id)
      toast.success('Panne résolue')
      load()
    } catch (err) {
      toast.error(err.response?.data?.erreur || 'Erreur')
    }
  }

  const handleDemarrer = async (id) => {
    try {
      await panneService.demarrer(id)
      toast.success('Traitement démarré')
      load()
    } catch (err) {
      toast.error(err.response?.data?.erreur || 'Erreur')
    }
  }

  const handleFermer = async (id) => {
    try {
      await panneService.fermer(id)
      toast.success('Panne fermée')
      load()
    } catch (err) {
      toast.error(err.response?.data?.erreur || 'Erreur')
    }
  }

  return (
    <div className="space-y-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">Pannes</h1>
          <p className="text-sm text-muted-foreground">Gestion des incidents matériels</p>
        </div>
        {!isAdmin && !isTech && (
          <div className="flex items-center gap-2 shrink-0">
            <Button size="sm" className="gap-1.5" onClick={() => setDialogOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              Déclarer une panne
            </Button>
          </div>
        )}
      </div>

      {/* Statut filters — segment control */}
      <div className="flex items-center gap-1 rounded-lg bg-muted p-0.5 w-fit">
        {['ALL', ...STATUTS].map(s => (
          <button
            key={s}
            onClick={() => setFilterStatut(s)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
              filterStatut === s
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {s === 'ALL' ? `Toutes (${pannes.length})` : `${STATUT_LABELS[s]} (${pannes.filter(p => p.statut === s).length})`}
          </button>
        ))}
      </div>

      {/* Search */}
      <Card>
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Rechercher par description, matériel, employé..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between py-4">
          <CardTitle className="text-base">{filtered.length} incident{filtered.length !== 1 ? 's' : ''}</CardTitle>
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
              <CheckCircle2 className="h-12 w-12 mb-3 opacity-30 text-success" />
              <p>Aucune panne trouvée</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Description</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Matériel</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Déclaré par</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Priorité</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Statut</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Technicien</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Date</th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(p => (
                    <tr key={p.id} className="border-b hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-medium line-clamp-2 max-w-xs">{p.description}</p>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{p.materiel?.nom || '—'}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {p.employe ? `${p.employe.prenom} ${p.employe.nom}` : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={p.priorite === 'HAUTE' || p.priorite === 'CRITIQUE' ? 'destructive' : p.priorite === 'MOYENNE' ? 'warning' : 'secondary'}>
                          {PRIORITE_LABELS[p.priorite] || p.priorite}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={getStatusColor(p.statut)}>
                          {STATUT_LABELS[p.statut] || p.statut}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {p.technicien ? `${p.technicien.prenom} ${p.technicien.nom}` : '—'}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground text-xs">
                        {formatDateTime(p.dateDeclaration)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          {isAdmin && p.statut === 'EN_ATTENTE' && (
                            <Button
                              variant="outline" size="sm"
                              onClick={() => { setAssignDialog(p); setSelectedTech('') }}
                            >
                              Assigner
                            </Button>
                          )}
                          {isTech && p.statut === 'ASSIGNEE' && (
                            <Button
                              variant="outline" size="sm"
                              className="text-blue-600 border-blue-300"
                              onClick={() => handleDemarrer(p.id)}
                            >
                              Démarrer
                            </Button>
                          )}
                          {isTech && p.statut === 'EN_COURS' && (
                            <Button
                              variant="outline" size="sm"
                              className="text-success border-success/30"
                              onClick={() => handleResoudre(p.id)}
                            >
                              Résoudre
                            </Button>
                          )}
                          {isAdmin && p.statut === 'RESOLUE' && (
                            <Button
                              variant="outline" size="sm"
                              className="text-success border-success/30"
                              onClick={() => handleFermer(p.id)}
                            >
                              Fermer
                            </Button>
                          )}
                          {!isAdmin && !isTech && p.statut === 'RESOLUE' && (
                            <Button
                              variant="outline" size="sm"
                              className="gap-1"
                              onClick={() => setDetailDialog(p)}
                            >
                              ⭐ Noter
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Declare panne dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Déclarer une panne</DialogTitle>
            <DialogDescription>Signalez un dysfonctionnement d'un équipement</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-2">
              <Label>Matériel concerné *</Label>
              <Select value={form.materielId} onValueChange={v => setForm(f => ({...f, materielId: v}))}>
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionnez un matériel..." />
                </SelectTrigger>
                <SelectContent>
                  {materiels.map(m => (
                    <SelectItem key={m.id} value={String(m.id)}>{m.nom} — {m.type}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Priorité *</Label>
              <Select value={form.priorite} onValueChange={v => setForm(f => ({...f, priorite: v}))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PRIORITES.map(p => (
                    <SelectItem key={p} value={p}>{PRIORITE_LABELS[p]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Description *</Label>
              <Textarea
                required
                value={form.description}
                onChange={e => setForm(f => ({...f, description: e.target.value}))}
                placeholder="Décrivez le problème en détail..."
                rows={4}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Annuler</Button>
              <Button type="submit" disabled={saving || !form.materielId}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Déclarer
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Notation dialog — EMPLOYE only, panne RESOLUE */}
      <Dialog open={!!detailDialog} onOpenChange={() => setDetailDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Détail de la panne</DialogTitle>
            <DialogDescription>{detailDialog?.description}</DialogDescription>
          </DialogHeader>
          <div className="space-y-2 text-sm text-muted-foreground">
            <p><span className="font-medium text-foreground">Matériel :</span> {detailDialog?.materiel?.nom}</p>
            <p><span className="font-medium text-foreground">Technicien :</span> {detailDialog?.technicien ? `${detailDialog.technicien.prenom} ${detailDialog.technicien.nom}` : '—'}</p>
            <p><span className="font-medium text-foreground">Résolu le :</span> {detailDialog?.dateResolution ? formatDateTime(detailDialog.dateResolution) : '—'}</p>
          </div>
          <AvisForm panne={detailDialog} onSuccess={() => setDetailDialog(null)} />
        </DialogContent>
      </Dialog>

      {/* Assign dialog */}
      <Dialog open={!!assignDialog} onOpenChange={() => setAssignDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assigner un technicien</DialogTitle>
            <DialogDescription>Choisissez un technicien pour cette panne</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="p-3 rounded-lg bg-muted/50 text-sm">
              <p className="font-medium">{assignDialog?.description}</p>
              <p className="text-muted-foreground">Matériel: {assignDialog?.materiel?.nom}</p>
            </div>
            <div className="space-y-2">
              <Label>Technicien *</Label>
              <Select value={selectedTech} onValueChange={setSelectedTech}>
                <SelectTrigger>
                  <SelectValue placeholder="Choisir un technicien..." />
                </SelectTrigger>
                <SelectContent>
                  {techniciens.map(t => (
                    <SelectItem key={t.id} value={String(t.id)}>
                      {t.prenom} {t.nom} — {t.departement}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignDialog(null)}>Annuler</Button>
            <Button onClick={handleAssign} disabled={!selectedTech || saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Assigner
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
