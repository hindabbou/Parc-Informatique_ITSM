import { useEffect, useState } from 'react'
import { Bot, RefreshCw, Loader2, Zap, TrendingUp, AlertTriangle, CheckCircle2 } from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell,
} from 'recharts'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { materielService } from '@/api/materielService'
import { getRiskColor, getRiskLabel } from '@/lib/utils'
import { toast } from '@/components/ui/toast'

export default function AnalyseIA() {
  const [materiels, setMateriels] = useState([])
  const [loading, setLoading] = useState(true)
  const [training, setTraining] = useState(false)
  const [analysingAll, setAnalysingAll] = useState(false)
  const [iaStatus, setIaStatus] = useState(null)
  const [statusLoading, setStatusLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      const data = await materielService.getAll()
      setMateriels(data)
    } catch {
      toast.error('Erreur lors du chargement')
    } finally {
      setLoading(false)
    }
  }

  const loadStatus = async () => {
    setStatusLoading(true)
    try {
      const status = await materielService.getIaStatut()
      setIaStatus(status)
    } catch {
      setIaStatus({ disponible: false })
    } finally {
      setStatusLoading(false)
    }
  }

  useEffect(() => {
    load()
    loadStatus()
  }, [])

  const handleTrainer = async () => {
    setTraining(true)
    try {
      const result = await materielService.entrainerModele()
      toast.success(`Entraînement terminé — Précision: ${result.accuracy || 'N/A'}%`)
    } catch (err) {
      toast.error(err.response?.data?.erreur || 'Erreur lors de l\'entraînement')
    } finally {
      setTraining(false)
    }
  }

  const handleAnalyseAll = async () => {
    if (!iaStatus?.disponible) {
      toast.error('Le module IA est hors ligne')
      return
    }
    setAnalysingAll(true)
    let success = 0
    let errors = 0
    const toAnalyse = materiels.filter(m => m.etat !== 'REFORME')
    for (const m of toAnalyse) {
      try {
        await materielService.analyser(m.id)
        success++
      } catch {
        errors++
      }
    }
    toast.success(`Analyse complète: ${success} analysés${errors > 0 ? `, ${errors} erreurs` : ''}`)
    setAnalysingAll(false)
    load()
  }

  const critiques = materiels.filter(m => m.scoreRisque >= 75)
  const attention = materiels.filter(m => m.scoreRisque >= 31 && m.scoreRisque < 75)
  const sains = materiels.filter(m => m.scoreRisque < 31 && m.scoreRisque > 0)
  const nonAnalyses = materiels.filter(m => !m.scoreRisque || m.scoreRisque === 0)

  // Chart data: distribution of risk scores
  const chartData = materiels
    .filter(m => m.scoreRisque > 0)
    .sort((a, b) => b.scoreRisque - a.scoreRisque)
    .slice(0, 20)
    .map(m => ({
      name: m.nom.length > 15 ? m.nom.slice(0, 15) + '…' : m.nom,
      score: m.scoreRisque,
    }))

  const getBarColor = (score) => {
    if (score >= 75) return 'hsl(0 84.2% 60.2%)'
    if (score >= 31) return 'hsl(38 92% 50%)'
    return 'hsl(142 76% 36%)'
  }

  return (
    <div className="space-y-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Bot className="h-6 w-6 text-primary" />
            Analyse IA
          </h1>
          <p className="text-sm text-muted-foreground">Module d'analyse de risques par apprentissage automatique</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button variant="outline" size="sm" className="gap-1.5" onClick={handleTrainer} disabled={training}>
            {training ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <TrendingUp className="h-3.5 w-3.5" />}
            Entraîner le modèle
          </Button>
          <Button onClick={handleAnalyseAll} disabled={analysingAll || !iaStatus?.disponible}>
            {analysingAll ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
            Analyser tout le parc
          </Button>
        </div>
      </div>

      {/* IA Status */}
      <Card className={`border-2 ${iaStatus?.disponible ? 'border-success/30 bg-success/5' : 'border-destructive/30 bg-destructive/5'}`}>
        <CardContent className="p-4 flex items-center gap-4">
          <div className={`flex h-12 w-12 items-center justify-center rounded-full ${iaStatus?.disponible ? 'bg-success/10' : 'bg-destructive/10'}`}>
            <Bot className={`h-6 w-6 ${iaStatus?.disponible ? 'text-success' : 'text-destructive'}`} />
          </div>
          <div>
            <p className="font-semibold">Module IA — Port 8001</p>
            <p className="text-sm text-muted-foreground">
              {statusLoading ? 'Vérification en cours...' :
                iaStatus?.disponible ? 'Connecté et opérationnel' : 'Hors ligne — Analyse indisponible'}
            </p>
          </div>
          <div className="ml-auto">
            <Badge variant={iaStatus?.disponible ? 'success' : 'destructive'}>
              {statusLoading ? '...' : iaStatus?.disponible ? 'En ligne' : 'Hors ligne'}
            </Badge>
          </div>
          <Button variant="ghost" size="icon" onClick={loadStatus}>
            <RefreshCw className={`h-4 w-4 ${statusLoading ? 'animate-spin' : ''}`} />
          </Button>
        </CardContent>
      </Card>

      {/* Risk summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-destructive/20">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10">
                <AlertTriangle className="h-5 w-5 text-destructive" />
              </div>
              <div>
                <p className="text-2xl font-bold text-destructive">{critiques.length}</p>
                <p className="text-xs text-muted-foreground">Critiques (≥75%)</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-warning/20">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-warning/10">
                <AlertTriangle className="h-5 w-5 text-warning" />
              </div>
              <div>
                <p className="text-2xl font-bold text-warning">{attention.length}</p>
                <p className="text-xs text-muted-foreground">Attention (31-74%)</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-success/20">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-success/10">
                <CheckCircle2 className="h-5 w-5 text-success" />
              </div>
              <div>
                <p className="text-2xl font-bold text-success">{sains.length}</p>
                <p className="text-xs text-muted-foreground">Sains (&lt;31%)</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
                <Bot className="h-5 w-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-2xl font-bold text-muted-foreground">{nonAnalyses.length}</p>
                <p className="text-xs text-muted-foreground">Non analysés</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Chart */}
      {chartData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Top 20 — Scores de Risque</CardTitle>
            <CardDescription>Équipements les plus à risque selon l'IA</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={chartData} margin={{ bottom: 60 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis
                  dataKey="name"
                  angle={-45}
                  textAnchor="end"
                  tick={{ fontSize: 11 }}
                  interval={0}
                />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(value) => [`${value}%`, 'Score de risque']}
                />
                <Bar dataKey="score" radius={[4, 4, 0, 0]}>
                  {chartData.map((entry, i) => (
                    <Cell key={i} fill={getBarColor(entry.score)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Critiques list */}
      {critiques.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-destructive flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Équipements Critiques — Action Requise
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-destructive/5">
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Équipement</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Type</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Localisation</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Score Risque</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Niveau</th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {critiques.sort((a, b) => b.scoreRisque - a.scoreRisque).map(m => (
                    <tr key={m.id} className="border-b hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <p className="font-medium">{m.nom}</p>
                        <p className="text-xs text-muted-foreground">{m.marque} {m.modele}</p>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{m.type}</td>
                      <td className="px-4 py-3 text-muted-foreground">{m.localisation || '—'}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-16 rounded-full bg-muted overflow-hidden">
                            <div
                              className="h-full rounded-full bg-destructive"
                              style={{ width: `${m.scoreRisque}%` }}
                            />
                          </div>
                          <span className="font-bold text-destructive">{m.scoreRisque}%</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="destructive">Critique</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end">
                          <Button
                            variant="outline" size="sm"
                            className="text-destructive border-destructive/30"
                            onClick={async () => {
                              toast.info('Analyse en cours...')
                              try {
                                await materielService.analyser(m.id)
                                toast.success('Analyse mise à jour')
                                load()
                              } catch {
                                toast.error('Erreur')
                              }
                            }}
                          >
                            <Bot className="h-3.5 w-3.5" />
                            Ré-analyser
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
