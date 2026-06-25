import AgentIAComponent from '@/components/AgentIA'
import { useAuthStore } from '@/store/authStore'

export default function AgentIAPage() {
  const { user, token } = useAuthStore()

  if (!user || !token) return null

  return (
    <AgentIAComponent
      userId={user.userId}
      userNom={`${user.prenom} ${user.nom}`}
      role={user.role}
      token={token}
    />
  )
}
