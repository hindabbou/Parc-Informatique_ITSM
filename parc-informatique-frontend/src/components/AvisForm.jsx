import { useState, useEffect } from 'react'
import { StarRating } from '@/components/ui/star-rating'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { avisService } from '@/api/avisService'
import { toast } from '@/components/ui/toast'
import { CheckCircle } from 'lucide-react'

export function AvisForm({ panne, onSuccess }) {
  const [note, setNote] = useState(0)
  const [commentaire, setCommentaire] = useState('')
  const [saving, setSaving] = useState(false)
  const [existingAvis, setExistingAvis] = useState(null)
  const [checked, setChecked] = useState(false)

  useEffect(() => {
    if (panne?.id) {
      avisService.getMonAvisPanne(panne.id).then(avis => {
        if (avis) {
          setExistingAvis(avis)
          setNote(avis.note)
          setCommentaire(avis.commentaire || '')
        }
        setChecked(true)
      })
    }
  }, [panne?.id])

  if (!panne || panne.statut !== 'RESOLUE') return null
  if (!checked) return null

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (note === 0) { toast.error('Sélectionnez une note'); return }
    setSaving(true)
    try {
      if (existingAvis) {
        await avisService.modifier(existingAvis.id, { panneId: panne.id, note, commentaire })
        toast.success('Avis mis à jour')
      } else {
        await avisService.creer({ panneId: panne.id, note, commentaire })
        toast.success('Avis envoyé, merci !')
      }
      onSuccess?.()
    } catch (err) {
      toast.error(err.response?.data?.erreur || 'Erreur lors de l\'envoi')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="border-t pt-4 mt-4">
      <div className="flex items-center gap-2 mb-3">
        <CheckCircle className="h-4 w-4 text-green-500" />
        <h4 className="text-sm font-semibold">
          {existingAvis ? 'Modifier votre avis' : 'Noter cette intervention'}
        </h4>
      </div>
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <p className="text-xs text-muted-foreground mb-1.5">Note *</p>
          <StarRating value={note} onChange={setNote} size="md" />
        </div>
        <div>
          <p className="text-xs text-muted-foreground mb-1.5">Commentaire (optionnel)</p>
          <Textarea
            value={commentaire}
            onChange={e => setCommentaire(e.target.value)}
            placeholder="Décrivez votre expérience..."
            rows={2}
            maxLength={500}
            className="text-sm resize-none"
          />
        </div>
        <Button type="submit" size="sm" disabled={saving || note === 0} className="w-full">
          {saving ? 'Envoi...' : existingAvis ? 'Mettre à jour' : 'Envoyer l\'avis'}
        </Button>
      </form>
    </div>
  )
}
