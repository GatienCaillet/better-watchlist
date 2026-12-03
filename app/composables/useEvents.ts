export type EventType = 'CINEMA' | 'MOVIE_NIGHT'
export type InvitationStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED'

export type EventFields = {
  title: string
  event_type: EventType
  event_date: string
  location: string | null
  movie_id: number | null
}

export type EventSummary = {
  id: string
  title: string
  event_type: EventType
  event_date: string
  created_by: string
  organizer: { username: string } | null
  my_invitation: { status: InvitationStatus }[]
}

export type EventDetail = EventFields & {
  id: string
  created_by: string
  organizer: { username: string }
  movie: { original_title: string; localized_titles: Record<string, string> | null; release_year: number | null } | null
  event_invitations: { invitee_id: string; status: InvitationStatus; profile: { username: string } }[]
}

export const useEvents = () => {
  const supabase = useSupabaseClient()

  const listEvents = (userId: string) => supabase.from('events')
    .select('id, title, event_type, event_date, created_by, organizer:profiles!events_created_by_fkey(username), my_invitation:event_invitations(status)')
    .eq('my_invitation.invitee_id', userId)
    .order('event_date')
    .order('id')
    .overrideTypes<EventSummary[], { merge: false }>()

  const getEvent = (id: string) => supabase.from('events')
    .select(`
      id, title, event_type, event_date, location, movie_id, created_by,
      organizer:profiles!events_created_by_fkey(username),
      movie:movie_cache(original_title, localized_titles, release_year),
      event_invitations(invitee_id, status, profile:profiles(username))
    `)
    .eq('id', id)
    .order('created_at', { referencedTable: 'event_invitations' })
    .order('invitee_id', { referencedTable: 'event_invitations' })
    .maybeSingle()
    .overrideTypes<EventDetail, { merge: false }>()

  return { listEvents, getEvent }
}
