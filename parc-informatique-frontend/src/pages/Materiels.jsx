import { useEffect, useState } from 'react'
import {
  Plus, Search, Trash2, Edit, Bot, RefreshCw, Loader2,
  Monitor, CheckCircle2, AlertTriangle, Ban,
} from 'lucide-react'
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
import { materielService } from '@/api/materielService'
import { useAuthStore } from '@/store/authStore'
import { getRiskColor, getRiskLabel, getStatusColor, formatDate } from '@/lib/utils'
import { toast } from '@/components/ui/toast'

const ETATS = ['DISPONIBLE', 'AFFECTE', 'EN_PANNE', 'REFORME']
const ETAT_LABELS = {
  DISPONIBLE: 'Disponible', AFFECTE: 'Affecté',
  EN_PANNE: 'En panne', REFORME: 'Réformé',
}

const emptyForm = {
  nom: '', type: '', numeroSerie: '', marque: '',
  modele: '', dateAchat: '', prixAchat: '', localisation: '',
}

export default function Materiels() {
  const { user } = useAuthStore()
  const isAdmin = user?.role === 'ADMIN'
  const [materiels, setMateriels] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterEtat, setFilterEtat] = useState('ALL')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleteDialog, setDeleteDialog] = useState(null)
  const [analyseDialog, setAnalyseDialog] = useState(null)
  const [analyseResult, setAnalyseResult] = useState(null)
  const [editTarget, setEditTarget] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [analysing, setAnalysing] = useState(false)
  const [iaStatus, setIaStatus] = useState(null)

  const load = async () => {
    setLoading(true)
    try {
      const data = await materielService.getAll()
      setMateriels(data)
    } catch {
      toast.error('Erreur lors du chargement des matériels')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    if (isAdmin) {
      materielService.getIaStatut().then(setIaStatus).catch(() => {})
    }
  }, [isAdmin])

  const filtered = materiels.filter(m => {
    const q = search.toLowerCase()
    const matchSearch = !q || m.nom?.toLowerCase().includes(q) ||
      m.numeroSerie?.toLowerCase().includes(q) || m.marque?.toLowerCase().includes(q)
    const matchEtat = filterEtat === 'ALL' || m.etat === filterEtat
    return matchSearch && matchEtat
  })

  const openCreate = () => {
    setEditTarget(null)
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const openEdit = (m) => {
    setEditTarget(m)
    setForm({
      nom: m.nom || '', type: m.type || '', numeroSerie: m.numeroSerie || '',
      marque: m.marque || '', modele: m.modele || '',
      dateAchat: m.dateAchat || '', prixAchat: m.prixAchat || '',
      localisation: m.localisation || '',
    })
    setDialogOpen(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = {
        ...form,
        prixAchat: form.prixAchat ? parseFloat(form.prixAchat) : null,
      }
      if (editTarget) {
        await materielService.update(editTarget.id, payload)
        toast.success('Matériel mis à jour')
      } else {
        await materielService.create(payload)
        toast.success('Matériel créé')
      }
      setDialogOpen(false)
      load()
    } catch (err) {
      toast.error(err.response?.data?.erreur || 'Erreur lors de la sauvegarde')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteDialog) return
    try {
      await materielService.delete(deleteDialog.id)
      toast.success('Matériel supprimé')
      setDeleteDialog(null)
      load()
    } catch (err) {
      toast.error(err.response?.data?.erreur || 'Impossible de supprimer ce matériel')
    }
  }

  const handleAnalyse = async (m) => {
    setAnalyseDialog(m)
    setAnalyseResult(null)
    setAnalysing(true)
    try {
      const result = await materielService.analyser(m.id)
      setAnalyseResult(result)
      load()
    } catch (err) {
      toast.error(err.response?.data?.erreur || 'Erreur lors de l\'analyse IA')
      setAnalyseDialog(null)
    } finally {
      setAnalysing(false)
    }
  }

  const etatIcon = { DISPONIBLE: CheckCircle2, AFFECTE: Monitor, EN_PANNE: AlertTriangle, REFORME: Ban }

  return (
    <div className="space-y-6">
      {/* ── Page header ── */}
      <div className="mb-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight">Matériels</h1>
            <p className="text-sm text-muted-foreground">Gestion du parc informatique</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {isAdmin && iaStatus && (
              <span className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium ${
                iaStatus.disponible
                  ? 'bg-success/10 text-success'
                  : 'bg-muted text-muted-foreground'
              }`}>
                <Bot className="h-3 w-3" />
                IA {iaStatus.disponible ? 'Active' : 'Hors ligne'}
              </span>
            )}
            {isAdmin && (
              <Button onClick={openCreate} size="sm" className="gap-1.5">
                <Plus className="h-3.5 w-3.5" />
                Nouveau matériel
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* ── Filter tabs (segment control) ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1 rounded-lg bg-muted p-0.5 w-fit">
          <button
            onClick={() => setFilterEtat('ALL')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
              filterEtat === 'ALL'
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Tous ({materiels.length})
          </button>
          {ETATS.map(etat => (
            <button
              key={etat}
              onClick={() => setFilterEtat(filterEtat === etat ? 'ALL' : etat)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
                filterEtat === etat
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {ETAT_LABELS[etat]} ({materiels.filter(m => m.etat === etat).length})
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="ps-9"
          />
        </div>
      </div>

      {/* Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between py-4">
          <CardTitle className="text-base">
            {filtered.length} matériel{filtered.length !== 1 ? 's' : ''}
          </CardTitle>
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
              <Monitor className="h-12 w-12 mb-3 opacity-30" />
              <p>Aucun matériel trouvé</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Nom</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Type / Marque</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">N° Série</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">État</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Risque IA</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Date achat</th>
                    {isAdmin && (
                      <th className="px-4 py-3 text-right font-medium text-muted-foreground">Actions</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((m) => (
                    <tr key={m.id} className="border-b hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3">
                        <div>
                          <p className="font-medium">{m.nom}</p>
                          <p className="text-xs text-muted-foreground">{m.localisation}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div>
                          <p>{m.type}</p>
                          <p className="text-xs text-muted-foreground">{m.marque} {m.modele}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">{m.numeroSerie || '—'}</td>
                      <td className="px-4 py-3">
                        <Badge variant={getStatusColor(m.etat)}>
                          {ETAT_LABELS[m.etat] || m.etat}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden w-16">
                            <div
                              className={`h-full rounded-full ${
                                m.scoreRisque >= 75 ? 'bg-destructive' :
                                m.scoreRisque >= 31 ? 'bg-warning' : 'bg-success'
                              }`}
                              style={{ width: `${m.scoreRisque || 0}%` }}
                            />
                          </div>
                          <span className={`text-xs font-medium ${
                            m.scoreRisque >= 75 ? 'text-destructive' :
                            m.scoreRisque >= 31 ? 'text-warning' : 'text-success'
                          }`}>
                            {m.scoreRisque || 0}%
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{formatDate(m.dateAchat)}</td>
                      {isAdmin && (
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost" size="icon"
                              onClick={() => handleAnalyse(m)}
                              title="Analyse IA"
                            >
                              <Bot className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => openEdit(m)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost" size="icon"
                              className="text-destructive hover:text-destructive"
                              onClick={() => setDeleteDialog(m)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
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

      {/* Create/Edit dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editTarget ? 'Modifier le matériel' : 'Nouveau matériel'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="nom">Nom *</Label>
                <Input id="nom" value={form.nom} onChange={e => setForm(f => ({...f, nom: e.target.value}))} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="type">Type</Label>
                <Input id="type" value={form.type} onChange={e => setForm(f => ({...f, type: e.target.value}))} placeholder="PC, Imprimante, Serveur..." />
              </div>
              <div className="space-y-2">
                <Label htmlFor="marque">Marque</Label>
                <Input id="marque" value={form.marque} onChange={e => setForm(f => ({...f, marque: e.target.value}))} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="modele">Modèle</Label>
                <Input id="modele" value={form.modele} onChange={e => setForm(f => ({...f, modele: e.target.value}))} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="numeroSerie">Numéro de série</Label>
                <Input id="numeroSerie" value={form.numeroSerie} onChange={e => setForm(f => ({...f, numeroSerie: e.target.value}))} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="localisation">Localisation</Label>
                <Input id="localisation" value={form.localisation} onChange={e => setForm(f => ({...f, localisation: e.target.value}))} placeholder="Bureau 102..." />
              </div>
              <div className="space-y-2">
                <Label htmlFor="dateAchat">Date d'achat</Label>
                <Input id="dateAchat" type="date" value={form.dateAchat} onChange={e => setForm(f => ({...f, dateAchat: e.target.value}))} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="prixAchat">Prix d'achat (€)</Label>
                <Input id="prixAchat" type="number" min="0" step="0.01" value={form.prixAchat} onChange={e => setForm(f => ({...f, prixAchat: e.target.value}))} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Annuler</Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {editTarget ? 'Mettre à jour' : 'Créer'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete dialog */}
      <Dialog open={!!deleteDialog} onOpenChange={() => setDeleteDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Supprimer le matériel</DialogTitle>
            <DialogDescription>
              Êtes-vous sûr de vouloir supprimer <strong>{deleteDialog?.nom}</strong> ? Cette action est irréversible.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialog(null)}>Annuler</Button>
            <Button variant="destructive" onClick={handleDelete}>Supprimer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* IA Analyse dialog */}
      <Dialog open={!!analyseDialog} onOpenChange={() => { setAnalyseDialog(null); setAnalyseResult(null) }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Bot className="h-5 w-5" />
              Analyse IA — {analyseDialog?.nom}
            </DialogTitle>
          </DialogHeader>
          {analysing ? (
            <div className="flex flex-col items-center justify-center py-8 gap-3">
              <Loader2 className="h-10 w-10 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">Analyse en cours...</p>
            </div>
          ) : analyseResult ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 rounded-lg border">
                <div>
                  <p className="text-sm text-muted-foreground">Score de risque</p>
                  <p className="text-3xl font-bold">{analyseResult.scoreRisque || analyseResult.score_final || 0}%</p>
                </div>
                <Badge variant={getRiskColor(analyseResult.scoreRisque || analyseResult.score_final || 0)} className="text-sm px-3 py-1">
                  {getRiskLabel(analyseResult.scoreRisque || analyseResult.score_final || 0)}
                </Badge>
              </div>
              {analyseResult.recommandation && (
                <div className="p-4 rounded-lg bg-muted/50">
                  <p className="text-sm font-medium mb-1">Recommandation IA</p>
                  <p className="text-sm text-muted-foreground">{analyseResult.recommandation}</p>
                </div>
              )}
            </div>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => { setAnalyseDialog(null); setAnalyseResult(null) }}>
              Fermer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
