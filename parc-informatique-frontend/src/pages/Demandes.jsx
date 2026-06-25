import { useEffect, useState } from 'react'
import { Plus, Search, RefreshCw, Loader2, ClipboardList } from 'lucide-react'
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
import { demandeService } from '@/api/demandeService'
import { useAuthStore } from '@/store/authStore'
import { getStatusColor, formatDateTime } from '@/lib/utils'
import { toast } from '@/components/ui/toast'

const STATUT_LABELS = { EN_ATTENTE: 'En attente', ACCEPTEE: 'Acceptée', REFUSEE: 'Refusée' }

export default function Demandes() {
  const { user } = useAuthStore()
  const isAdmin = user?.role === 'ADMIN'
  const [demandes, setDemandes] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterStatut, setFilterStatut] = useState('ALL')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [traiterDialog, setTraiterDialog] = useState(null)
  const [form, setForm] = useState({ description: '', typeMateriel: '' })
  const [traiterForm, setTraiterForm] = useState({ statut: '', commentaireAdmin: '' })
  const [saving, setSaving] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const data = isAdmin
        ? await demandeService.getAll()
        : await demandeService.getByEmploye(user.userId)
      setDemandes(data)
    } catch {
      toast.error('Erreur lors du chargement des demandes')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [isAdmin, user?.userId])

  const filtered = demandes.filter(d => {
    const q = search.toLowerCase()
    const matchSearch = !q ||
      d.description?.toLowerCase().includes(q) ||
      d.typeMateriel?.toLowerCase().includes(q) ||
      d.employe?.nom?.toLowerCase().includes(q)
    const matchStatut = filterStatut === 'ALL' || d.statut === filterStatut
    return matchSearch && matchStatut
  })

  const handleCreate = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await demandeService.create({ ...form, employeId: user.userId })
      toast.success('Demande envoyée')
      setDialogOpen(false)
      setForm({ description: '', typeMateriel: '' })
      load()
    } catch (err) {
      toast.error(err.response?.data?.erreur || 'Erreur lors de l\'envoi')
    } finally {
      setSaving(false)
    }
  }

  const handleTraiter = async (e) => {
    e.preventDefault()
    if (!traiterDialog) return
    setSaving(true)
    try {
      await demandeService.traiter(traiterDialog.id, {
        ...traiterForm,
        adminId: user.userId,
      })
      toast.success(`Demande ${traiterForm.statut === 'ACCEPTEE' ? 'acceptée' : 'refusée'}`)
      setTraiterDialog(null)
      setTraiterForm({ statut: '', commentaireAdmin: '' })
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
          <h1 className="text-2xl font-bold tracking-tight">Demandes Matériel</h1>
          <p className="text-sm text-muted-foreground">Gestion des demandes d'équipements</p>
        </div>
        <Button size="sm" className="gap-1.5 shrink-0" onClick={() => setDialogOpen(true)}>
          <Plus className="h-3.5 w-3.5" />
          Nouvelle demande
        </Button>
      </div>

      <div className="flex items-center gap-1 rounded-lg bg-muted p-0.5 w-fit">
        {[
          { key: 'ALL', label: `Toutes (${demandes.length})` },
          { key: 'EN_ATTENTE', label: `En attente (${demandes.filter(d => d.statut === 'EN_ATTENTE').length})` },
          { key: 'ACCEPTEE', label: `Acceptées (${demandes.filter(d => d.statut === 'ACCEPTEE').length})` },
          { key: 'REFUSEE', label: `Refusées (${demandes.filter(d => d.statut === 'REFUSEE').length})` },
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
          <CardTitle className="text-base">{filtered.length} demande{filtered.length !== 1 ? 's' : ''}</CardTitle>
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
              <ClipboardList className="h-12 w-12 mb-3 opacity-30" />
              <p>Aucune demande trouvée</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Type matériel</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Description</th>
                    {isAdmin && <th className="px-4 py-3 text-left font-medium text-muted-foreground">Demandé par</th>}
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Statut</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Date</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Réponse admin</th>
                    {isAdmin && <th className="px-4 py-3 text-right font-medium text-muted-foreground">Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(d => (
                    <tr key={d.id} className="border-b hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 font-medium">{d.typeMateriel}</td>
                      <td className="px-4 py-3 text-muted-foreground max-w-xs">
                        <p className="line-clamp-2">{d.description}</p>
                      </td>
                      {isAdmin && (
                        <td className="px-4 py-3 text-muted-foreground">
                          {d.employe ? `${d.employe.prenom} ${d.employe.nom}` : '—'}
                        </td>
                      )}
                      <td className="px-4 py-3">
                        <Badge variant={getStatusColor(d.statut)}>
                          {STATUT_LABELS[d.statut] || d.statut}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground text-xs">
                        {formatDateTime(d.dateDemande)}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground text-xs max-w-xs">
                        <p className="line-clamp-2">{d.commentaireAdmin || '—'}</p>
                      </td>
                      {isAdmin && (
                        <td className="px-4 py-3">
                          {d.statut === 'EN_ATTENTE' && (
                            <div className="flex justify-end">
                              <Button
                                variant="outline" size="sm"
                                onClick={() => { setTraiterDialog(d); setTraiterForm({ statut: '', commentaireAdmin: '' }) }}
                              >
                                Traiter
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

      {/* Create dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nouvelle demande de matériel</DialogTitle>
            <DialogDescription>Soumettez une demande d'équipement</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-2">
              <Label>Type de matériel *</Label>
              <Input
                required
                value={form.typeMateriel}
                onChange={e => setForm(f => ({...f, typeMateriel: e.target.value}))}
                placeholder="Laptop, PC de bureau, Imprimante..."
              />
            </div>
            <div className="space-y-2">
              <Label>Description / Justification *</Label>
              <Textarea
                required
                value={form.description}
                onChange={e => setForm(f => ({...f, description: e.target.value}))}
                placeholder="Expliquez pourquoi vous avez besoin de cet équipement..."
                rows={4}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Annuler</Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Envoyer la demande
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Traiter dialog */}
      <Dialog open={!!traiterDialog} onOpenChange={() => setTraiterDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Traiter la demande</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleTraiter} className="space-y-4">
            <div className="p-3 rounded-lg bg-muted/50">
              <p className="font-medium text-sm">{traiterDialog?.typeMateriel}</p>
              <p className="text-xs text-muted-foreground">{traiterDialog?.description}</p>
              <p className="text-xs text-muted-foreground mt-1">
                Par: {traiterDialog?.employe?.prenom} {traiterDialog?.employe?.nom}
              </p>
            </div>
            <div className="space-y-2">
              <Label>Décision *</Label>
              <Select value={traiterForm.statut} onValueChange={v => setTraiterForm(f => ({...f, statut: v}))}>
                <SelectTrigger><SelectValue placeholder="Choisir..." /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACCEPTEE">Accepter</SelectItem>
                  <SelectItem value="REFUSEE">Refuser</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Commentaire</Label>
              <Textarea
                value={traiterForm.commentaireAdmin}
                onChange={e => setTraiterForm(f => ({...f, commentaireAdmin: e.target.value}))}
                placeholder="Commentaire pour l'employé..."
                rows={3}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setTraiterDialog(null)}>Annuler</Button>
              <Button
                type="submit"
                disabled={saving || !traiterForm.statut}
                variant={traiterForm.statut === 'REFUSEE' ? 'destructive' : 'default'}
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {traiterForm.statut === 'ACCEPTEE' ? 'Accepter' : traiterForm.statut === 'REFUSEE' ? 'Refuser' : 'Valider'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
