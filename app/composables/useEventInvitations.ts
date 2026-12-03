import type { InvitationStatus } from '~/composables/useEvents'

// Invitations à des événements à venir auxquelles l'utilisateur n'a pas encore répondu
// (compteur partagé : badge du menu, page Événements)
export const useEventInvitations = () => {
  const supabase = useSupabaseClient()
  const { userId } = useCurrentUser()
  const pendingCount = useState<number>('pending_event_invitations', () => 0)

  const loadPendingCount = async () => {
    if (!userId.value) {
      pendingCount.value = 0
      return
    }
    const { count, error } = await supabase.from('event_invitations')
      .select('event_id, event:events!inner(event_date)', { count: 'exact', head: true })
      .eq('invitee_id', userId.value)
      .eq('status', 'PENDING')
      .gte('event.event_date', new Date().toISOString())

    if (error) {
      console.error('Erreur chargement des invitations :', error)
      return
    }
    pendingCount.value = count ?? 0
  }

  // Réponse de l'invité (seule la colonne status est modifiable, cf. schema.sql)
  const respondToInvitation = async (eventId: string, status: Exclude<InvitationStatus, 'PENDING'>) => {
    const { data, error } = await supabase.from('event_invitations')
      .update({ status })
      .eq('event_id', eventId)
      .eq('invitee_id', userId.value!)
      .select('status')
      .single()
      .overrideTypes<{ status: InvitationStatus }, { merge: false }>()

    if (!error) await loadPendingCount()
    return { data, error }
  }

  return { pendingCount, loadPendingCount, respondToInvitation }
}
