// Gestion des notifications en temps réel (table notifications)
export const useNotifications = () => {
  const supabase = useSupabaseClient()
  const { userId } = useCurrentUser()
  const { loadPendingCount } = useEventInvitations()

  const notifications = useState<any[]>('user_notifications', () => [])
  const loadingNotifications = ref(false)

  const isMessageType = (type?: string) => {
    const up = (type || '').toUpperCase().trim()
    return up.includes('MESSAGE') || up === 'DM'
  }

  // Nombre total de notifications non lues
  const unreadCount = computed(() =>
    notifications.value.filter(n => !n.read_at).length
  )

  // Nombre de notifications non lues provenant d'un membre précis (pour les UserCard)
  const unreadCountFrom = (actorId: string) =>
    notifications.value.filter(n => !n.read_at && n.actor_id === actorId).length

  // Liste affichée : regroupe les notifications MESSAGE non lues d'un même expéditeur
  const groupedNotifications = computed(() => {
    const result: any[] = []
    const unreadMessageGroups = new Map<string, any>()

    for (const notif of notifications.value) {
      if (!notif.read_at && isMessageType(notif.type) && notif.actor_id) {
        const existing = unreadMessageGroups.get(notif.actor_id)
        if (existing) {
          existing.count += 1
          existing.ids.push(notif.id)
        } else {
          const item = { ...notif, count: 1, ids: [notif.id] }
          unreadMessageGroups.set(notif.actor_id, item)
          result.push(item)
        }
      } else {
        result.push({ ...notif, count: 1, ids: [notif.id] })
      }
    }

    return result
  })

  const loadNotifications = async () => {
    if (!userId.value) return
    loadingNotifications.value = true

    const { data, error } = await supabase
      .from('notifications')
      .select(`
        id, type, entity_id, read_at, created_at, actor_id,
        actor:profiles!notifications_actor_id_fkey(id, username, avatar_url)
      `)
      .eq('user_id', userId.value)
      .order('created_at', { ascending: false })
      .limit(50)

    loadingNotifications.value = false
    if (error) {
      console.error('Erreur chargement notifications :', error)
      return
    }
    notifications.value = data || []
  }

  // Marque un lot d'identifiants de notifications comme lus (gère un item simple ou un groupe)
  const markIdsAsRead = async (ids: string[]) => {
    const toUpdate = notifications.value.filter(n => ids.includes(n.id) && !n.read_at)
    if (!toUpdate.length) return

    const now = new Date().toISOString()
    const validIds = toUpdate.map(n => n.id)
    toUpdate.forEach(n => { n.read_at = now })

    await supabase
      .from('notifications')
      .update({ read_at: now })
      .in('id', validIds)
  }

  // Marque toutes les notifications de type MESSAGE venant d'un utilisateur comme lues
  const markMessageNotificationsFrom = async (actorId: string) => {
    if (!userId.value || !actorId) return
    const unreadIds = notifications.value
      .filter(n => !n.read_at && n.actor_id === actorId && isMessageType(n.type))
      .map(n => n.id)

    if (!unreadIds.length) return
    await markIdsAsRead(unreadIds)
  }

  const markAllAsRead = async () => {
    if (!userId.value || !unreadCount.value) return

    const now = new Date().toISOString()
    notifications.value.forEach(n => {
      if (!n.read_at) n.read_at = now
    })
    await supabase
      .from('notifications')
      .update({ read_at: now })
      .eq('user_id', userId.value)
      .is('read_at', null)
  }

  const subscribeNotifications = () => {
    if (!userId.value) return null
    const channelId = `notifications:${userId.value}:${Math.random().toString(36).slice(2, 7)}`

    return supabase
      .channel(channelId)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId.value}`
        },
        async (payload) => {
          const inserted = payload.new as any
          if (notifications.value.some(n => n.id === inserted.id)) return

          let actor = null
          if (inserted.actor_id) {
            const { data } = await supabase
              .from('profiles')
              .select('id, username, avatar_url')
              .eq('id', inserted.actor_id)
              .maybeSingle()
            actor = data
          }

          notifications.value.unshift({ ...inserted, actor })
          // Nouvelle invitation : le badge "Événements" du menu se met à jour tout de suite
          if (inserted.type === 'EVENT_INVITATION') loadPendingCount()
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId.value}`
        },
        (payload) => {
          const updated = payload.new as any
          const local = notifications.value.find(n => n.id === updated.id)
          if (local) local.read_at = updated.read_at
        }
      )
      .subscribe()
  }

  return {
    notifications,
    groupedNotifications,
    unreadCount,
    unreadCountFrom,
    loadingNotifications,
    loadNotifications,
    markIdsAsRead,
    markMessageNotificationsFrom,
    markAllAsRead,
    subscribeNotifications
  }
}