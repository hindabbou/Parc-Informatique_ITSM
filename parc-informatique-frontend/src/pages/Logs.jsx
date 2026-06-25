import { useEffect, useState } from 'react'
import { Search, RefreshCw, Loader2, FileText } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { logService } from '@/api/logService'
import { formatDateTime } from '@/lib/utils'
import { toast } from '@/components/ui/toast'

const ACTION_COLORS = {
  MATERIEL_CREE: 'success',
  MATERIEL_MODIFIE: 'primary',
  MATERIEL_SUPPRIME: 'destructive',
  PANNE_DECLAREE: 'warning',
  PANNE_ASSIGNEE: 'primary',
  PANNE_RESOLUE: 'success',
  AFFECTATION_CREEE: 'success',
  AFFECTATION_TERMINEE: 'secondary',
  DEMANDE_CREEE: 'warning',
  DEMANDE_TRAITEE: 'primary',
  ANALYSE_IA: 'primary',
}

export default function Logs() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [totalElements, setTotalElements] = useState(0)

  const load = async (p = page) => {
    setLoading(true)
    try {
      const data = await logService.getAll(p, 50)
      setLogs(data.content ?? data)
      setTotalPages(data.totalPages ?? 1)
      setTotalElements(data.totalElements ?? (data.content ?? data).length)
    } catch {
      toast.error('Erreur lors du chargement des logs')
    } finally {
      setLoading(false)
    }
  }

  const goToPage = (p) => { setPage(p); load(p) }

  useEffect(() => { load(0) }, [])

  const filtered = logs.filter(l => {
    const q = search.toLowerCase()
    return !q ||
      l.action?.toLowerCase().includes(q) ||
      l.entite?.toLowerCase().includes(q) ||
      l.user?.email?.toLowerCase().includes(q) ||
      l.ipAdress?.includes(q)
  })

  return (
    <div className="space-y-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">Logs d'Audit</h1>
          <p className="text-sm text-muted-foreground">{totalElements} actions au total</p>
        </div>
        <Button variant="outline" size="sm" className="gap-1.5 shrink-0" onClick={() => load(page)}>
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Actualiser
        </Button>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Rechercher par action, entité, utilisateur, IP..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="py-4">
          <CardTitle className="text-base">{filtered.length} entrée{filtered.length !== 1 ? 's' : ''}</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
              <FileText className="h-12 w-12 mb-3 opacity-30" />
              <p>Aucun log trouvé</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Date</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Action</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Entité</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Utilisateur</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">IP</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(l => (
                    <tr key={l.id} className="border-b hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                        {formatDateTime(l.dateAction)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={ACTION_COLORS[l.action] || 'secondary'} className="text-xs font-mono">
                          {l.action}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground capitalize">{l.entite}</td>
                      <td className="px-4 py-3">
                        {l.user ? (
                          <div>
                            <p className="font-medium">{l.user.prenom} {l.user.nom}</p>
                            <p className="text-xs text-muted-foreground">{l.user.email}</p>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">Système</span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{l.ipAdress || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <Button variant="outline" size="sm" disabled={page === 0} onClick={() => goToPage(page - 1)}>
            ← Précédent
          </Button>
          <span className="text-sm text-muted-foreground">Page {page + 1} / {totalPages}</span>
          <Button variant="outline" size="sm" disabled={page >= totalPages - 1} onClick={() => goToPage(page + 1)}>
            Suivant →
          </Button>
        </div>
      )}
    </div>
  )
}
