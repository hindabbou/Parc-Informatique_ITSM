import { useEffect, useState } from 'react'
import { Plus, Search, RefreshCw, Loader2, Link2, Clock, AlertCircle, CheckCircle2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
  DialogFooter, DialogDescription,
} from '@/components/ui/dialog'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { affectationService } from '@/api/affectationService'
import { materielService } from '@/api/materielService'
import { userService } from '@/api/userService'
import { useAuthStore } from '@/store/authStore'
import { formatDate } from '@/lib/utils'
import { toast } from '@/components/ui/toast'

function StatutRetourBadge({ statut }) {
  if (!statut || statut === 'RESTITUEE') return null
  if (statut === 'EN_RETARD')
    return <Badge variant="destructive" className="gap-1 text-xs"><AlertCircle className="h-3 w-3" />En retard</Badge>
  if (statut === 'BIENTOT_A_RESTITUER')
    return <Badge variant="warning" className="gap-1 text-xs"><Clock className="h-3 w-3" />Bientôt</Badge>
  return <Badge variant="success" className="gap-1 text-xs"><CheckCircle2 className="h-3 w-3" />Normal</Badge>
}

export default function Affectations() {
  const { user } = useAuthStore()
  const isAdmin = user?.role === 'ADMIN'
  const [affectations, setAffectations] = useState([])
  const [materiels, setMateriels] = useState([])
  const [employes, setEmployes] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterStatut, setFilterStatut] = useState('ALL')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [restituerDialog, setRestituerDialog] = useState(null)
  const [form, setForm] = useState({
    employeId: '', materielId: '', dateDebut: '', dateRetourPrevue: '', commentaire: '',
  })
  const [saving, setSaving] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const data = isAdmin
        ? await affectationService.getAll()
        : await affectationService.getByEmploye(user.userId)
      setAffectations(data)
    } catch {
      toast.error('Erreur lors du chargement des affectations')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    if (isAdmin) {
      materielService.getDisponibles().then(setMateriels).catch(() => {})
      userService.getEmployes().then(setEmployes).catch(() => {})
    }
  }, [isAdmin, user?.userId])

  const filtered = affectations.filter(a => {
    const q = search.toLowerCase()
    const matchSearch = !q ||
      a.materiel?.nom?.toLowerCase().includes(q) ||
      a.employe?.nom?.toLowerCase().includes(q) ||
      a.employe?.prenom?.toLowerCase().includes(q)
    const matchStatut = filterStatut === 'ALL' || a.statut === filterStatut
    return matchSearch && matchStatut
  })

  const handleCreate = async (e) => {
    e.preventDefault()
    if (form.dateRetourPrevue && form.dateDebut && form.dateRetourPrevue <= form.dateDebut) {
      toast.error('La date de retour doit être postérieure à la date de début')
      return
    }
    setSaving(true)
    try {
      await affectationService.create({
        employeId: parseInt(form.employeId),
        materielId: parseInt(form.materielId),
        dateDebut: form.dateDebut,
        dateRetourPrevue: form.dateRetourPrevue || null,
        commentaire: form.commentaire,
      })
      toast.success('Matériel affecté avec succès')
      setDialogOpen(false)
      setForm({ employeId: '', materielId: '', dateDebut: '', dateRetourPrevue: '', commentaire: '' })
      load()
      materielService.getDisponibles().then(setMateriels).catch(() => {})
    } catch (err) {
      toast.error(err.response?.data?.erreur || "Erreur lors de l'affectation")
    } finally {
      setSaving(false)
    }
  }

  const handleRestituer = async () => {
    if (!restituerDialog) return
    setSaving(true)
    try {
      await affectationService.restituer(restituerDialog.id)
      toast.success('Matériel restitué avec succès')
      setRestituerDialog(null)
      load()
      if (isAdmin) materielService.getDisponibles().then(setMateriels).catch(() => {})
    } catch (err) {
      toast.error(err.response?.data?.erreur || 'Erreur lors de la restitution')
    } finally {
      setSaving(false)
    }
  }

  const active   = affectations.filter(a => a.statut === 'ACTIVE').length
  const terminee = affectations.filter(a => a.statut === 'TERMINEE').length
  const enRetard = affectations.filter(a => a.statutRetour === 'EN_RETARD').length
  const bientot  = affectations.filter(a => a.statutRetour === 'BIENTOT_A_RESTITUER').length

  return (
    <div className="space-y-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">Affectations</h1>
          <p className="text-sm text-muted-foreground">Attribution des matériels aux employés</p>
        </div>
        {isAdmin && (
          <Button size="sm" className="gap-1.5 shrink-0" onClick={() => setDialogOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            Nouvelle affectation
          </Button>
        )}
      </div>

      {isAdmin && (enRetard > 0 || bientot > 0) && (
        <div className="flex flex-wrap gap-3">
          {enRetard > 0 && (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-2 text-sm text-destructive">
              <AlertCircle className="h-4 w-4" />
              <span><strong>{enRetard}</strong> affectation{enRetard > 1 ? 's' : ''} en retard</span>
            </div>
          )}
          {bientot > 0 && (
            <div className="flex items-center gap-2 rounded-lg border border-yellow-500/30 bg-yellow-500/10 px-4 py-2 text-sm text-yellow-700 dark:text-yellow-400">
              <Clock className="h-4 w-4" />
              <span><strong>{bientot}</strong> restitution{bientot > 1 ? 's' : ''} dans les 7 jours</span>
            </div>
          )}
        </div>
      )}

      <div className="flex items-center gap-1 rounded-lg bg-muted p-0.5 w-fit">
        {[
          { key: 'ALL',      label: `Toutes (${affectations.length})` },
          { key: 'ACTIVE',   label: `Actives (${active})` },
          { key: 'TERMINEE', label: `Terminées (${terminee})` },
        ].map(f => (
          <button
            key={f.key}
            onClick={() => setFilterStatut(f.key)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
              filterStatut === f.key
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Rechercher par matériel ou employé..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between py-4">
          <CardTitle className="text-base">{filtered.length} affectation{filtered.length !== 1 ? 's' : ''}</CardTitle>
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
              <Link2 className="h-12 w-12 mb-3 opacity-30" />
              <p>Aucune affectation trouvée</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Matériel</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Employé</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Département</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Date début</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Retour prévu</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Retour effectif</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Statut</th>
                    {isAdmin && <th className="px-4 py-3 text-left font-medium text-muted-foreground">Délai</th>}
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Commentaire</th>
                    {isAdmin && <th className="px-4 py-3 text-right font-medium text-muted-foreground">Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(a => (
                    <tr key={a.id} className={`border-b hover:bg-muted/30 transition-colors ${
                      a.statutRetour === 'EN_RETARD' ? 'bg-destructive/5' :
                      a.statutRetour === 'BIENTOT_A_RESTITUER' ? 'bg-yellow-500/5' : ''
                    }`}>
                      <td className="px-4 py-3">
                        <div>
                          <p className="font-medium">{a.materiel?.nom}</p>
                          <p className="text-xs text-muted-foreground">{a.materiel?.type}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {a.employe ? `${a.employe.prenom} ${a.employe.nom}` : '—'}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{a.employe?.departement || '—'}</td>
                      <td className="px-4 py-3 text-muted-foreground">{formatDate(a.dateDebut)}</td>
                      <td className="px-4 py-3">
                        {a.dateRetourPrevue
                          ? <span className={
                              a.statutRetour === 'EN_RETARD' ? 'text-destructive font-medium' :
                              a.statutRetour === 'BIENTOT_A_RESTITUER' ? 'text-yellow-600 dark:text-yellow-400 font-medium' :
                              'text-muted-foreground'
                            }>
                              {formatDate(a.dateRetourPrevue)}
                            </span>
                          : <span className="text-muted-foreground">—</span>}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {formatDate(a.dateFin) || '—'}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={a.statut === 'ACTIVE' ? 'success' : 'secondary'}>
                          {a.statut === 'ACTIVE' ? 'Active' : 'Terminée'}
                        </Badge>
                      </td>
                      {isAdmin && (
                        <td className="px-4 py-3">
                          <StatutRetourBadge statut={a.statutRetour} />
                        </td>
                      )}
                      <td className="px-4 py-3 text-muted-foreground text-xs max-w-xs">
                        <p className="line-clamp-2">{a.commentaire || '—'}</p>
                      </td>
                      {isAdmin && (
                        <td className="px-4 py-3">
                          {a.statut === 'ACTIVE' && (
                            <div className="flex justify-end">
                              <Button
                                variant="outline" size="sm"
                                className={a.statutRetour === 'EN_RETARD'
                                  ? 'text-destructive border-destructive/30'
                                  : 'text-primary border-primary/30'}
                                onClick={() => setRestituerDialog(a)}
                              >
                                Restituer
                              </Button>
                            </div>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialog nouvelle affectation */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nouvelle affectation</DialogTitle>
            <DialogDescription>Attribuer un matériel disponible à un employé</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-2">
              <Label>Employé *</Label>
              <Select value={form.employeId} onValueChange={v => setForm(f => ({...f, employeId: v}))}>
                <SelectTrigger><SelectValue placeholder="Choisir un employé..." /></SelectTrigger>
                <SelectContent>
                  {employes.map(e => (
                    <SelectItem key={e.id} value={String(e.id)}>
                      {e.prenom} {e.nom} — {e.departement}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Matériel disponible *</Label>
              <Select value={form.materielId} onValueChange={v => setForm(f => ({...f, materielId: v}))}>
                <SelectTrigger><SelectValue placeholder="Choisir un matériel..." /></SelectTrigger>
                <SelectContent>
                  {materiels.map(m => (
                    <SelectItem key={m.id} value={String(m.id)}>
                      {m.nom} — {m.type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Date de début *</Label>
                <Input
                  type="date"
                  required
                  value={form.dateDebut}
                  onChange={e => setForm(f => ({...f, dateDebut: e.target.value}))}
                />
              </div>
              <div className="space-y-2">
                <Label>Date de retour prévue *</Label>
                <Input
                  type="date"
                  required
                  min={form.dateDebut || undefined}
                  value={form.dateRetourPrevue}
                  onChange={e => setForm(f => ({...f, dateRetourPrevue: e.target.value}))}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Commentaire</Label>
              <Input
                value={form.commentaire}
                onChange={e => setForm(f => ({...f, commentaire: e.target.value}))}
                placeholder="Optionnel..."
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Annuler</Button>
              <Button
                type="submit"
                disabled={saving || !form.employeId || !form.materielId || !form.dateDebut || !form.dateRetourPrevue}
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin mr-1" />}
                Affecter
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog confirmation restitution */}
      <Dialog open={!!restituerDialog} onOpenChange={() => setRestituerDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmer la restitution</DialogTitle>
            <DialogDescription>
              Enregistrer le retour du matériel et le remettre en disponible.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-lg bg-muted/50 p-4 space-y-1 text-sm">
            <p><span className="font-medium">Matériel :</span> {restituerDialog?.materiel?.nom}</p>
            <p><span className="font-medium">Employé :</span> {restituerDialog?.employe?.prenom} {restituerDialog?.employe?.nom}</p>
            <p><span className="font-medium">Date de retour prévue :</span> {formatDate(restituerDialog?.dateRetourPrevue) || '—'}</p>
            {restituerDialog?.statutRetour === 'EN_RETARD' && (
              <p className="text-destructive font-medium flex items-center gap-1 mt-2">
                <AlertCircle className="h-4 w-4" /> Ce matériel est en retard de restitution
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRestituerDialog(null)}>Annuler</Button>
            <Button onClick={handleRestituer} disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin mr-1" />}
              Confirmer la restitution
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
