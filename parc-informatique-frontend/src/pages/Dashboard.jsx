import { useEffect, useState } from 'react'
import {
  Monitor, AlertTriangle, Link2, ClipboardList,
  TrendingUp, Bot, CheckCircle2,
} from 'lucide-react'
import {
  BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  AreaChart, Area,
} from 'recharts'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { materielService } from '@/api/materielService'
import { panneService } from '@/api/panneService'
import { affectationService } from '@/api/affectationService'
import { demandeService } from '@/api/demandeService'
import { avisService } from '@/api/avisService'
import { useAuthStore } from '@/store/authStore'
import { getStatusColor, formatDateTime } from '@/lib/utils'
import { useNavigate } from 'react-router-dom'
import { cn } from '@/lib/utils'

/* ─── Stat card with sparkline ───────────────────────────── */
function StatCard({ title, value, subtitle, icon: Icon, chartColor = 'var(--chart-1)', sparkData, trend, delay = 0, loading }) {
  return (
    <Card
      className="group relative overflow-hidden transition-all duration-300 hover:shadow-md hover:border-primary/20"
      style={{ animation: 'slide-in-up 0.4s ease-out backwards', animationDelay: `${delay}ms` }}
    >
      <CardContent className="p-5 pb-0">
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">{title}</p>
            {loading ? (
              <div className="h-8 w-20 animate-pulse rounded bg-muted" />
            ) : (
              <p className="text-2xl font-bold tracking-tight">{value}</p>
            )}
            {subtitle && (
              <div className="flex items-center gap-1.5">
                <TrendingUp className="h-3.5 w-3.5" style={{ color: chartColor }} />
                <span className="text-xs text-muted-foreground">{subtitle}</span>
              </div>
            )}
          </div>
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110"
            style={{ background: `color-mix(in srgb, ${chartColor} 12%, transparent)` }}
          >
            <Icon className="h-5 w-5" style={{ color: chartColor }} />
          </div>
        </div>
      </CardContent>
      {/* Mini sparkline */}
      <div className="h-12 w-full mt-3">
        {sparkData && (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={sparkData} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id={`spark-${title}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={chartColor} stopOpacity={0.25} />
                  <stop offset="95%" stopColor={chartColor} stopOpacity={0} />
                </linearGradient>
              </defs>
              <Area
                type="monotone"
                dataKey="v"
                stroke={chartColor}
                strokeWidth={1.5}
                fill={`url(#spark-${title})`}
                dot={false}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  )
}

/* ─── Page ───────────────────────────────────────────────── */
export default function Dashboard() {
  const { user } = useAuthStore()
  const navigate = useNavigate()
  const isAdmin = user?.role === 'ADMIN'
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({ materiels: [], pannes: [], affectations: [], demandes: [] })
  const [avisStats, setAvisStats] = useState(null)

  useEffect(() => {
    const load = async () => {
      try {
        const promises = [materielService.getAll()]
        if (isAdmin) {
          promises.push(panneService.getAll(), affectationService.getAll(), demandeService.getAll())
        } else {
          promises.push(
            panneService.getByEmploye(user?.userId),
            affectationService.getByEmploye(user?.userId),
            demandeService.getByEmploye(user?.userId),
          )
        }
        const [materiels, pannes, affectations, demandes] = await Promise.all(promises)
        setStats({ materiels, pannes, affectations, demandes })
        if (isAdmin) {
          avisService.getStats().then(setAvisStats).catch(() => {})
        }
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [isAdmin, user?.userId])

  const { materiels, pannes, affectations, demandes } = stats

  const pannnesOuvertes   = pannes?.filter(p => p.statut !== 'RESOLUE').length || 0
  const affectationsActives = affectations?.filter(a => a.statut === 'ACTIVE').length || 0
  const affectationsEnRetard = affectations?.filter(a => a.statutRetour === 'EN_RETARD').length || 0
  const affectationsBientot  = affectations?.filter(a => a.statutRetour === 'BIENTOT_A_RESTITUER').length || 0
  const demandesEnAttente = demandes?.filter(d => d.statut === 'EN_ATTENTE').length || 0
  const critiques         = materiels.filter(m => (m.scoreRisque ?? 0) >= 75)
  const recentPannes      = pannes?.slice(0, 5) || []

  const materielByEtat = [
    { name: 'Disponible', value: materiels.filter(m => m.etat === 'DISPONIBLE').length },
    { name: 'Affecté',    value: materiels.filter(m => m.etat === 'AFFECTE').length },
    { name: 'En panne',   value: materiels.filter(m => m.etat === 'EN_PANNE').length },
    { name: 'Réformé',    value: materiels.filter(m => m.etat === 'REFORME').length },
  ].filter(d => d.value > 0)

  const pannesByPriorite = [
    { name: 'Basse',    value: pannes?.filter(p => p.priorite === 'BASSE').length    || 0 },
    { name: 'Moyenne',  value: pannes?.filter(p => p.priorite === 'MOYENNE').length  || 0 },
    { name: 'Haute',    value: pannes?.filter(p => p.priorite === 'HAUTE').length    || 0 },
    { name: 'Critique', value: pannes?.filter(p => p.priorite === 'CRITIQUE').length || 0 },
  ]

  const chartColors = [
    'hsl(155 40% 45%)',
    'hsl(195 38% 46%)',
    'hsl(250 42% 55%)',
    'hsl(42 80% 58%)',
  ]

  const sparkBase = [2, 5, 3, 8, 6, 9, 7, 10, 8, 12]
  const toSpark   = arr => arr.map(v => ({ v }))

  return (
    <div className="space-y-6">
      {/* ── Page header ── */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">
          Bonjour, {user?.prenom} !
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Voici l'état de votre parc informatique
        </p>
      </div>

      {/* ── Stat cards ── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Matériels"
          value={materiels.length}
          subtitle={`${critiques.length} équipements critiques`}
          icon={Monitor}
          chartColor="hsl(155 40% 45%)"
          sparkData={toSpark(sparkBase)}
          delay={0}
          loading={loading}
        />
        <StatCard
          title="Pannes Ouvertes"
          value={pannnesOuvertes}
          subtitle={`${pannes?.length || 0} incidents total`}
          icon={AlertTriangle}
          chartColor="hsl(10 72% 54%)"
          sparkData={toSpark([5, 8, 6, 4, 7, 3, 6, 4, 5, pannnesOuvertes || 3])}
          delay={80}
          loading={loading}
        />
        <StatCard
          title="Affectations Actives"
          value={affectationsActives}
          subtitle={affectationsEnRetard > 0
            ? `${affectationsEnRetard} en retard · ${affectationsBientot} bientôt`
            : affectationsBientot > 0
              ? `${affectationsBientot} restitution(s) proche(s)`
              : `${affectations?.length || 0} au total`}
          icon={Link2}
          chartColor="hsl(195 38% 46%)"
          sparkData={toSpark([3, 4, 6, 5, 7, 8, 6, 9, 7, affectationsActives || 5])}
          delay={160}
          loading={loading}
        />
        <StatCard
          title="Demandes en Attente"
          value={demandesEnAttente}
          subtitle={`${demandes?.length || 0} demandes total`}
          icon={ClipboardList}
          chartColor="hsl(42 80% 58%)"
          sparkData={toSpark([1, 3, 2, 4, 3, 5, 4, 6, 5, demandesEnAttente || 2])}
          delay={240}
          loading={loading}
        />
      </div>

      {/* ── Charts row ── */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Pie chart — 8 cols */}
        <Card className="xl:col-span-8">
          <CardHeader className="flex flex-col space-y-1.5 pb-2">
            <CardTitle className="text-base font-semibold">Répartition des Matériels</CardTitle>
            <CardDescription className="text-xs">État du parc informatique</CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            {loading ? (
              <div className="h-[220px] animate-pulse rounded-lg bg-accent" />
            ) : materielByEtat.length === 0 ? (
              <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">
                Aucune donnée disponible
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={materielByEtat}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {materielByEtat.map((_, i) => (
                      <Cell key={i} fill={chartColors[i % chartColors.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '0.5rem' }}
                    labelStyle={{ color: 'hsl(var(--foreground))' }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Bar chart — 4 cols */}
        <Card className="xl:col-span-4">
          <CardHeader className="flex flex-col space-y-1.5 pb-2">
            <CardTitle className="text-base font-semibold">Pannes par Priorité</CardTitle>
            <CardDescription className="text-xs">Distribution des incidents</CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            {loading ? (
              <div className="h-[220px] animate-pulse rounded-lg bg-accent" />
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={pannesByPriorite} barSize={24}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '0.5rem' }}
                  />
                  <Bar dataKey="value" name="Pannes" fill="hsl(10 72% 54%)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Bottom row ── */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {/* Recent pannes */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div className="space-y-1">
              <CardTitle className="text-base font-semibold">Pannes Récentes</CardTitle>
              <CardDescription className="text-xs">Derniers incidents déclarés</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={() => navigate('/pannes')}>
              Voir tout
            </Button>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="h-12 animate-pulse rounded-lg bg-accent" />
                ))}
              </div>
            ) : recentPannes.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                <CheckCircle2 className="mb-2 h-8 w-8 text-success" />
                <p className="text-sm">Aucune panne en cours</p>
              </div>
            ) : (
              <div className="space-y-2">
                {recentPannes.map(panne => (
                  <div
                    key={panne.id}
                    className="flex items-start gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/50"
                  >
                    <div className={cn(
                      'mt-1.5 h-2 w-2 shrink-0 rounded-full',
                      panne.statut === 'EN_ATTENTE' ? 'bg-warning' :
                      panne.statut === 'EN_COURS'   ? 'bg-primary' : 'bg-success'
                    )} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{panne.description}</p>
                      <p className="text-xs text-muted-foreground">
                        {panne.materiel?.nom} · {formatDateTime(panne.dateDeclaration)}
                      </p>
                    </div>
                    <span className={cn(
                      'shrink-0 rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize',
                      panne.priorite === 'CRITIQUE' ? 'border-transparent bg-destructive text-destructive-foreground' :
                      panne.priorite === 'HAUTE'    ? 'border-transparent bg-warning/20 text-warning-foreground' :
                      'border-border bg-muted text-muted-foreground'
                    )}>
                      {panne.priorite?.toLowerCase()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Critiques IA (admin) / Mes demandes (employé) */}
        {isAdmin ? (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div className="space-y-1">
                <CardTitle className="flex items-center gap-2 text-base font-semibold">
                  <Bot className="h-4 w-4 text-destructive" />
                  Équipements Critiques IA
                </CardTitle>
                <CardDescription className="text-xs">Score de risque ≥ 75</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={() => navigate('/analyse-ia')}>
                Analyser
              </Button>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-3">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="h-12 animate-pulse rounded-lg bg-accent" />
                  ))}
                </div>
              ) : critiques.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                  <CheckCircle2 className="mb-2 h-8 w-8 text-success" />
                  <p className="text-sm">Aucun équipement critique</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {critiques.slice(0, 5).map(m => (
                    <div
                      key={m.id}
                      className="flex items-center gap-3 rounded-lg border border-destructive/20 bg-destructive/5 p-3"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{m.nom}</p>
                        <p className="text-xs text-muted-foreground">{m.type} · {m.marque}</p>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span className="text-sm font-bold text-destructive">{m.scoreRisque}%</span>
                        <span className="rounded-md border-transparent bg-destructive px-2 py-0.5 text-[10px] font-medium text-destructive-foreground">
                          Critique
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div className="space-y-1">
                <CardTitle className="text-base font-semibold">Mes Demandes</CardTitle>
                <CardDescription className="text-xs">Statut de vos demandes de matériel</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={() => navigate('/demandes')}>
                Voir tout
              </Button>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-3">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="h-12 animate-pulse rounded-lg bg-accent" />
                  ))}
                </div>
              ) : !demandes?.length ? (
                <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                  <ClipboardList className="mb-2 h-8 w-8" />
                  <p className="text-sm">Aucune demande</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {demandes.slice(0, 5).map(d => (
                    <div key={d.id} className="flex items-center gap-3 rounded-lg border p-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{d.typeMateriel}</p>
                        <p className="text-xs text-muted-foreground line-clamp-1">{d.description}</p>
                      </div>
                      <span className={cn(
                        'shrink-0 rounded-md border px-2 py-0.5 text-[11px] font-medium',
                        d.statut === 'EN_ATTENTE' ? 'border-transparent bg-warning/20 text-warning-foreground' :
                        d.statut === 'ACCEPTEE'   ? 'border-transparent bg-success/20 text-success' :
                        'border-transparent bg-destructive/10 text-destructive'
                      )}>
                        {d.statut === 'EN_ATTENTE' ? 'En attente' : d.statut === 'ACCEPTEE' ? 'Acceptée' : 'Refusée'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Avis / Rating — admin only */}
      {isAdmin && avisStats && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              ⭐ Satisfaction des interventions
            </CardTitle>
            <CardDescription className="text-xs">
              Moyenne globale : <strong>{avisStats.moyenneGlobale ?? '—'}/5</strong>
              {' · '}
              {avisStats.totalAvis} avis au total
            </CardDescription>
          </CardHeader>
          <CardContent>
            {avisStats.top3?.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">Aucun avis pour l'instant</p>
            ) : (
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">🏆 Top techniciens</p>
                {avisStats.top3?.map((t, i) => (
                  <div key={t.technicienId} className="flex items-center justify-between rounded-lg border p-3">
                    <div className="flex items-center gap-3">
                      <span className="text-lg">{i === 0 ? '🥇' : i === 1 ? '🥈' : '🥉'}</span>
                      <div>
                        <p className="text-sm font-medium">{t.technicienNom}</p>
                        <p className="text-xs text-muted-foreground">{t.nbAvis} avis</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 text-yellow-400">
                      {'★'.repeat(Math.round(t.moyenne))}{'☆'.repeat(5 - Math.round(t.moyenne))}
                      <span className="text-sm font-semibold text-foreground ml-1">{t.moyenne}/5</span>
                    </div>
                  </div>
                ))}
                {avisStats.classementComplet?.length > 3 && (
                  <p className="text-xs text-muted-foreground text-center pt-1">
                    + {avisStats.classementComplet.length - 3} autre(s) technicien(s) noté(s)
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
