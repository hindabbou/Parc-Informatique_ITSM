import { useEffect, useState } from 'react'
import { Plus, Search, RefreshCw, Loader2, Users as UsersIcon, UserCheck, UserX, Eye, EyeOff } from 'lucide-react'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
  DialogFooter, DialogDescription,
} from '@/components/ui/dialog'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { userService } from '@/api/userService'
import { useAuthStore } from '@/store/authStore'
import { formatDate } from '@/lib/utils'
import { toast } from '@/components/ui/toast'

const ROLE_COLORS = { ADMIN: 'destructive', TECHNICIEN: 'default', EMPLOYE: 'secondary' }
const ROLE_LABELS = { ADMIN: 'Admin', TECHNICIEN: 'Technicien', EMPLOYE: 'Employé' }

const emptyForm = {
  nom: '', prenom: '', email: '', motDePasse: '',
  departement: '', poste: '', role: 'EMPLOYE',
}

export default function Users() {
  const { user } = useAuthStore()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterRole, setFilterRole] = useState('ALL')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [toggleTarget, setToggleTarget] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [showPwd, setShowPwd] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const data = await userService.getAll()
      setUsers(data)
    } catch {
      toast.error('Erreur lors du chargement des utilisateurs')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const filtered = users.filter(u => {
    const q = search.toLowerCase()
    const matchSearch = !q ||
      u.nom?.toLowerCase().includes(q) ||
      u.prenom?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.departement?.toLowerCase().includes(q)
    const matchRole = filterRole === 'ALL' || u.dtype === filterRole || u.role === filterRole
    return matchSearch && matchRole
  })

  const handleToggle = async () => {
    if (!toggleTarget) return
    try {
      await userService.toggleActif(toggleTarget.id)
      toast.success(toggleTarget.actif ? 'Compte désactivé' : 'Compte activé')
      setToggleTarget(null)
      load()
    } catch (err) {
      toast.error(err.response?.data?.erreur || 'Erreur')
    }
  }

  const openCreate = () => {
    setForm(emptyForm)
    setShowPwd(false)
    setDialogOpen(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!form.nom || !form.prenom || !form.email || !form.motDePasse) {
      toast.error('Veuillez remplir tous les champs obligatoires')
      return
    }
    setSaving(true)
    try {
      await userService.create(form)
      toast.success(`Compte ${ROLE_LABELS[form.role]} créé pour ${form.prenom} ${form.nom}`)
      setDialogOpen(false)
      load()
    } catch (err) {
      toast.error(err.response?.data?.erreur || err.response?.data?.message || 'Erreur lors de la création')
    } finally {
      setSaving(false)
    }
  }

  const set = (field) => (e) => setForm(f => ({ ...f, [field]: e.target?.value ?? e }))
  const roleLabel = (u) => u.dtype || u.role || '—'

  return (
    <div className="space-y-6">
      {/* ── Page header ── */}
      <div className="mb-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight">Utilisateurs</h1>
            <p className="text-sm text-muted-foreground">Gestion des comptes et permissions</p>
          </div>
          <Button size="sm" className="gap-1.5 shrink-0" onClick={openCreate}>
            <Plus className="h-3.5 w-3.5" />
            Nouvel utilisateur
          </Button>
        </div>
      </div>

      {/* ── Filter tabs + search ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1 rounded-lg bg-muted p-0.5 w-fit">
          {[
            { label: 'Tous',        key: 'ALL' },
            { label: 'Admins',      key: 'ADMIN' },
            { label: 'Techniciens', key: 'TECHNICIEN' },
            { label: 'Employés',    key: 'EMPLOYE' },
          ].map(tab => {
            const count = tab.key === 'ALL'
              ? users.length
              : users.filter(u => (u.dtype || u.role) === tab.key).length
            return (
              <button
                key={tab.key}
                onClick={() => setFilterRole(tab.key)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
                  filterRole === tab.key
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {tab.label} ({count})
              </button>
            )
          })}
        </div>

        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher utilisateurs..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="ps-9"
          />
        </div>
      </div>

      {/* ── Table ── */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between py-4">
          <CardTitle className="text-base">
            {filtered.length} utilisateur{filtered.length !== 1 ? 's' : ''}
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
              <UsersIcon className="h-12 w-12 mb-3 opacity-30" />
              <p>Aucun utilisateur</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Utilisateur</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Email</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Rôle</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Département</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Statut</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Créé le</th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(u => {
                    const initials = `${u.prenom?.[0] || ''}${u.nom?.[0] || ''}`.toUpperCase()
                    const role = roleLabel(u)
                    const isCurrentUser = u.id === user?.userId
                    return (
                      <tr key={u.id} className="border-b hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                              {initials}
                            </div>
                            <div>
                              <p className="font-medium">{u.prenom} {u.nom}</p>
                              {isCurrentUser && <span className="text-xs text-muted-foreground">(vous)</span>}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{u.email}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize border-transparent ${
                            role === 'ADMIN'      ? 'bg-destructive text-destructive-foreground' :
                            role === 'TECHNICIEN' ? 'bg-primary text-primary-foreground' :
                            'bg-secondary text-secondary-foreground'
                          }`}>
                            {ROLE_LABELS[role] || role}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{u.departement || '—'}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className={`h-2 w-2 rounded-full ${u.actif ? 'bg-success' : 'bg-muted-foreground'}`} />
                            <span className={`text-xs ${u.actif ? 'text-success' : 'text-muted-foreground'}`}>
                              {u.actif ? 'Actif' : 'Inactif'}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{formatDate(u.dateCreation)}</td>
                        <td className="px-4 py-3">
                          {!isCurrentUser && (
                            <div className="flex justify-end">
                              <Button
                                variant="outline" size="sm"
                                onClick={() => setToggleTarget(u)}
                                className={u.actif
                                  ? 'gap-1 text-destructive border-destructive/30 hover:bg-destructive/10'
                                  : 'gap-1 text-success border-success/30 hover:bg-success/10'
                                }
                              >
                                {u.actif
                                  ? <><UserX className="h-3.5 w-3.5" /> Désactiver</>
                                  : <><UserCheck className="h-3.5 w-3.5" /> Activer</>
                                }
                              </Button>
                            </div>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Create user dialog ── */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Nouvel utilisateur</DialogTitle>
            <DialogDescription>
              Créer un nouveau compte utilisateur. Un email de confirmation peut être envoyé.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            {/* Rôle */}
            <div className="space-y-2">
              <Label htmlFor="role">Rôle *</Label>
              <Select value={form.role} onValueChange={v => setForm(f => ({ ...f, role: v }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner un rôle" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="EMPLOYE">Employé</SelectItem>
                  <SelectItem value="TECHNICIEN">Technicien</SelectItem>
                  <SelectItem value="ADMIN">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Prénom / Nom */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="prenom">Prénom *</Label>
                <Input
                  id="prenom"
                  value={form.prenom}
                  onChange={set('prenom')}
                  placeholder="Jean"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="nom">Nom *</Label>
                <Input
                  id="nom"
                  value={form.nom}
                  onChange={set('nom')}
                  placeholder="Dupont"
                  required
                />
              </div>
            </div>

            {/* Email */}
            <div className="space-y-2">
              <Label htmlFor="email">Email *</Label>
              <Input
                id="email"
                type="email"
                value={form.email}
                onChange={set('email')}
                placeholder="jean.dupont@entreprise.com"
                required
              />
            </div>

            {/* Mot de passe */}
            <div className="space-y-2">
              <Label htmlFor="motDePasse">Mot de passe *</Label>
              <div className="relative">
                <Input
                  id="motDePasse"
                  type={showPwd ? 'text' : 'password'}
                  value={form.motDePasse}
                  onChange={set('motDePasse')}
                  placeholder="Minimum 6 caractères"
                  required
                  minLength={6}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd(s => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Département */}
            <div className="space-y-2">
              <Label htmlFor="departement">Département</Label>
              <Input
                id="departement"
                value={form.departement}
                onChange={set('departement')}
                placeholder="Informatique, RH, Finance..."
              />
            </div>

            {/* Poste (seulement pour EMPLOYE) */}
            {form.role === 'EMPLOYE' && (
              <div className="space-y-2">
                <Label htmlFor="poste">Poste</Label>
                <Input
                  id="poste"
                  value={form.poste}
                  onChange={set('poste')}
                  placeholder="Développeur, Comptable, Manager..."
                />
              </div>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Annuler
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Créer le compte
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!toggleTarget}
        onOpenChange={() => setToggleTarget(null)}
        title={toggleTarget?.actif ? 'Désactiver le compte ?' : 'Activer le compte ?'}
        description={
          toggleTarget?.actif
            ? `Le compte de ${toggleTarget?.prenom} ${toggleTarget?.nom} sera désactivé. L'utilisateur ne pourra plus se connecter.`
            : `Le compte de ${toggleTarget?.prenom} ${toggleTarget?.nom} sera réactivé.`
        }
        confirmLabel={toggleTarget?.actif ? 'Désactiver' : 'Activer'}
        variant={toggleTarget?.actif ? 'destructive' : 'default'}
        onConfirm={handleToggle}
      />
    </div>
  )
}
