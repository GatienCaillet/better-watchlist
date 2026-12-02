// Messagerie privée (direct_messages + message_reactions) avec synchronisation Realtime
export const useMessages = () => {
  const supabase = useSupabaseClient()
  const { userId } = useCurrentUser()
  const { markMessageNotificationsFrom } = useNotifications()

  const conversations = useState<any[]>('chat_conversations', () => [])
  const activePeer = ref<any>(null)
  const messages = ref<any[]>([])
  const loadingConversations = ref(false)
  const loadingThread = ref(false)
  const sending = ref(false)

  // Charge toutes les conversations de l'utilisateur connecté
  const loadConversations = async () => {
    if (!userId.value) return
    loadingConversations.value = true

    const { data, error } = await supabase
      .from('direct_messages')
      .select(`
        id, sender_id, receiver_id, content, read_at, created_at,
        sender:profiles!direct_messages_sender_id_fkey(id, username, avatar_url, is_professional),
        receiver:profiles!direct_messages_receiver_id_fkey(id, username, avatar_url, is_professional)
      `)
      .or(`sender_id.eq.${userId.value},receiver_id.eq.${userId.value}`)
      .order('created_at', { ascending: false })
      .limit(300)

    loadingConversations.value = false
    if (error || !data) {
      if (error) console.error('Erreur chargement conversations :', error)
      return
    }

    const byPeer = new Map<string, any>()
    for (const msg of data as any[]) {
      const rawPeer = msg.sender_id === userId.value ? msg.receiver : msg.sender
      const peer = Array.isArray(rawPeer) ? rawPeer[0] : rawPeer
      if (!peer?.id) continue

      const peerId = String(peer.id)
      const unread = msg.receiver_id === userId.value && !msg.read_at

      if (!byPeer.has(peerId)) {
        byPeer.set(peerId, { peer, lastMessage: msg, unreadCount: unread ? 1 : 0 })
      } else if (unread) {
        const existing = byPeer.get(peerId)
        if (existing) existing.unreadCount += 1
      }
    }

    conversations.value = Array.from(byPeer.values())
  }

  // Marque les messages reçus de cet interlocuteur comme lus + ses notifications associées
  const markThreadAsRead = async (peerId: string) => {
    if (!userId.value) return

    await markMessageNotificationsFrom(peerId)

    const unreadIds = messages.value
      .filter(m => m.sender_id === peerId && m.receiver_id === userId.value && !m.read_at)
      .map(m => m.id)

    if (!unreadIds.length) return
    const now = new Date().toISOString()

    messages.value.forEach(m => {
      if (unreadIds.includes(m.id)) m.read_at = now
    })
    const conv = conversations.value.find(c => c.peer.id === peerId)
    if (conv) conv.unreadCount = 0

    await supabase.from('direct_messages').update({ read_at: now }).in('id', unreadIds)
  }

  // Ouvre une conversation (même vide si on vient de /messages?with=<peerId>)
  const openConversation = async (peerOrId: any) => {
    if (!userId.value || !peerOrId) return
    const peerId = typeof peerOrId === 'string' ? peerOrId : peerOrId.id
    if (peerId === userId.value) return

    loadingThread.value = true

    // Résout le profil de l'interlocuteur s'il n'est pas déjà fourni
    if (typeof peerOrId === 'object' && peerOrId.username) {
      activePeer.value = peerOrId
    } else {
      const existing = conversations.value.find(c => c.peer.id === peerId)?.peer
      if (existing) {
        activePeer.value = existing
      } else {
        const { data: profileData } = await supabase
          .from('profiles')
          .select('id, username, avatar_url, is_professional')
          .eq('id', peerId)
          .maybeSingle()
        activePeer.value = profileData
      }
    }

    if (!activePeer.value) {
      loadingThread.value = false
      return
    }

    const { data, error } = await supabase
      .from('direct_messages')
      .select(`
        id, sender_id, receiver_id, content, read_at, created_at,
        reactions:message_reactions(id, user_id, emoji_code)
      `)
      .or(`and(sender_id.eq.${userId.value},receiver_id.eq.${peerId}),and(sender_id.eq.${peerId},receiver_id.eq.${userId.value})`)
      .order('created_at', { ascending: true })

    loadingThread.value = false
    if (error) {
      console.error('Erreur chargement fil :', error)
      return
    }

    messages.value = data || []
    await markThreadAsRead(peerId)
  }

  // Envoie un message (ne jamais envoyer read_at à l'INSERT)
  const sendMessage = async (content: string) => {
    const text = content.trim()
    if (!userId.value || !activePeer.value || !text || sending.value) return false

    sending.value = true
    const { data, error } = await supabase
      .from('direct_messages')
      .insert({
        sender_id: userId.value,
        receiver_id: activePeer.value.id,
        content: text
      })
      .select('id, sender_id, receiver_id, content, read_at, created_at')
      .single()

    sending.value = false
    if (error || !data) {
      console.error('Erreur envoi message :', error)
      return false
    }

    if (!messages.value.some(m => m.id === data.id)) {
      messages.value.push({ ...data, reactions: [] })
    }
    await loadConversations()
    return true
  }

  // Ajoute ou retire une réaction émoji sur un message
  const toggleReaction = async (messageId: string, emojiCode: string) => {
    if (!userId.value) return
    const msg = messages.value.find(m => m.id === messageId)
    if (!msg) return

    msg.reactions = msg.reactions || []
    const existing = msg.reactions.find(
      (r: any) => r.user_id === userId.value && r.emoji_code === emojiCode
    )

    if (existing) {
      msg.reactions = msg.reactions.filter((r: any) => r.id !== existing.id)
      await supabase.from('message_reactions').delete().eq('id', existing.id)
    } else {
      const { data, error } = await supabase
        .from('message_reactions')
        .insert({ message_id: messageId, user_id: userId.value, emoji_code: emojiCode })
        .select('id, user_id, emoji_code')
        .single()

      if (!error && data && !msg.reactions.some((r: any) => r.id === data.id)) {
        msg.reactions.push(data)
      }
    }
  }

  // Abonnement Realtime : messages entrants, accusés de lecture, réactions émojis
  const subscribeMessages = () => {
    if (!userId.value) return null
    const channelId = `messages:${userId.value}:${Math.random().toString(36).slice(2, 7)}`

    return supabase
      .channel(channelId)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'direct_messages' },
        async (payload) => {
          const msg = payload.new as any
          if (msg.sender_id !== userId.value && msg.receiver_id !== userId.value) return

          // Si la conversation est actuellement ouverte avec l'expéditeur
          if (activePeer.value && msg.sender_id === activePeer.value.id) {
            if (!messages.value.some(m => m.id === msg.id)) {
              messages.value.push({ ...msg, reactions: [] })
            }
            await markThreadAsRead(activePeer.value.id)
          }
          await loadConversations()
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'direct_messages' },
        (payload) => {
          const updated = payload.new as any
          const local = messages.value.find(m => m.id === updated.id)
          if (local) local.read_at = updated.read_at
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'message_reactions' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const r = payload.new as any
            const msg = messages.value.find(m => m.id === r.message_id)
            if (msg) {
              msg.reactions = msg.reactions || []
              if (!msg.reactions.some((x: any) => x.id === r.id)) msg.reactions.push(r)
            }
          } else if (payload.eventType === 'DELETE') {
            const oldR = payload.old as any
            for (const msg of messages.value) {
              if (msg.reactions?.some((x: any) => x.id === oldR.id)) {
                msg.reactions = msg.reactions.filter((x: any) => x.id !== oldR.id)
              }
            }
          }
        }
      )
      .subscribe()
  }

  return {
    conversations,
    activePeer,
    messages,
    loadingConversations,
    loadingThread,
    sending,
    loadConversations,
    openConversation,
    sendMessage,
    toggleReaction,
    subscribeMessages
  }
}