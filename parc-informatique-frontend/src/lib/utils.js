import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

export function formatDate(dateStr) {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('fr-FR', {
    day: '2-digit', month: '2-digit', year: 'numeric'
  })
}

export function formatDateTime(dateStr) {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleString('fr-FR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  })
}

export function getRiskColor(score) {
  if (score >= 75) return 'destructive'
  if (score >= 31) return 'warning'
  return 'success'
}

export function getRiskLabel(score) {
  if (score >= 75) return 'Critique'
  if (score >= 31) return 'Attention'
  return 'Sain'
}

export function getStatusColor(statut) {
  const map = {
    DISPONIBLE: 'success',
    AFFECTE: 'primary',
    EN_PANNE: 'destructive',
    REFORME: 'secondary',
    EN_ATTENTE: 'warning',
    EN_COURS: 'primary',
    RESOLUE: 'success',
    ACTIVE: 'success',
    TERMINEE: 'secondary',
    ACCEPTEE: 'success',
    REFUSEE: 'destructive',
  }
  return map[statut] || 'secondary'
}

export function getPrioriteColor(priorite) {
  const map = {
    BASSE: 'secondary',
    MOYENNE: 'warning',
    HAUTE: 'destructive',
    CRITIQUE: 'destructive',
  }
  return map[priorite] || 'secondary'
}
