import { useState } from 'react'
import { User, Lock, Eye, EyeOff, Loader2, Shield, Building2, Mail } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { useAuthStore } from '@/store/authStore'
import { userService } from '@/api/userService'
import { toast } from '@/components/ui/toast'

const ROLE_COLORS  = { ADMIN: 'destructive', TECHNICIEN: 'default', EMPLOYE: 'secondary' }
const ROLE_LABELS  = { ADMIN: 'Administrateur', TECHNICIEN: 'Technicien', EMPLOYE: 'Employé' }

export default function Profile() {
  const { user } = useAuthStore()
  const [saving, setSaving]     = useState(false)
  const [showOld, setShowOld]   = useState(false)
  const [showNew, setShowNew]   = useState(false)
  const [form, setForm]         = useState({ ancienMdp: '', nouveauMdp: '', confirmer: '' })

  const initials = `${user?.prenom?.[0] || ''}${user?.nom?.[0] || ''}`.toUpperCase()

  const handleChangePwd = async (e) => {
    e.preventDefault()
    if (form.nouveauMdp !== form.confirmer) {
      toast.error('Les mots de passe ne correspondent pas')
      return
    }
    if (form.nouveauMdp.length < 6) {
      toast.error('Le nouveau mot de passe doit contenir au moins 6 caractères')
      return
    }
    setSaving(true)
    try {
      await userService.changePassword(user.userId, form.ancienMdp, form.nouveauMdp)
      toast.success('Mot de passe mis à jour')
      setForm({ ancienMdp: '', nouveauMdp: '', confirmer: '' })
    } catch (err) {
      toast.error(err.response?.data?.erreur || 'Erreur lors du changement de mot de passe')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Mon profil</h1>
        <p className="text-sm text-muted-foreground">Informations de votre compte</p>
      </div>

      {/* Infos compte */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <User className="h-4 w-4" /> Informations personnelles
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16 text-lg">
              <AvatarFallback className="bg-primary text-primary-foreground font-bold">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="text-lg font-semibold">{user?.prenom} {user?.nom}</p>
              <Badge variant={ROLE_COLORS[user?.role] || 'secondary'} className="mt-1">
                {ROLE_LABELS[user?.role] || user?.role}
              </Badge>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="flex items-center gap-2 text-sm">
              <Mail className="h-4 w-4 text-muted-foreground shrink-0" />
              <span className="text-muted-foreground">Email :</span>
              <span className="font-medium truncate">{user?.email}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Shield className="h-4 w-4 text-muted-foreground shrink-0" />
              <span className="text-muted-foreground">Rôle :</span>
              <span className="font-medium">{ROLE_LABELS[user?.role]}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Building2 className="h-4 w-4 text-muted-foreground shrink-0" />
              <span className="text-muted-foreground">ID :</span>
              <span className="font-medium">#{user?.userId}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Changement mot de passe */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Lock className="h-4 w-4" /> Changer le mot de passe
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleChangePwd} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="ancienMdp">Mot de passe actuel</Label>
              <div className="relative">
                <Input
                  id="ancienMdp"
                  type={showOld ? 'text' : 'password'}
                  value={form.ancienMdp}
                  onChange={e => setForm(f => ({ ...f, ancienMdp: e.target.value }))}
                  required
                  className="pr-10"
                  autoComplete="current-password"
                />
                <button type="button" tabIndex={-1}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                  onClick={() => setShowOld(v => !v)}>
                  {showOld ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="nouveauMdp">Nouveau mot de passe</Label>
              <div className="relative">
                <Input
                  id="nouveauMdp"
                  type={showNew ? 'text' : 'password'}
                  value={form.nouveauMdp}
                  onChange={e => setForm(f => ({ ...f, nouveauMdp: e.target.value }))}
                  required
                  minLength={6}
                  className="pr-10"
                  autoComplete="new-password"
                />
                <button type="button" tabIndex={-1}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                  onClick={() => setShowNew(v => !v)}>
                  {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmer">Confirmer le nouveau mot de passe</Label>
              <Input
                id="confirmer"
                type="password"
                value={form.confirmer}
                onChange={e => setForm(f => ({ ...f, confirmer: e.target.value }))}
                required
                autoComplete="new-password"
              />
            </div>

            <Button type="submit" disabled={saving} className="w-full sm:w-auto">
              {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Changer le mot de passe
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
