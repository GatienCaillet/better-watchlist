// Gestion du graphe social (follows) et recherche de membres (profiles)
export const useContacts = () => {
  const supabase = useSupabaseClient()
  const { userId } = useCurrentUser()

  const following = useState<any[]>('contacts_following', () => [])
  const followers = useState<any[]>('contacts_followers', () => [])
  const loadingContacts = ref(false)
  const pendingIds = ref<Set<string>>(new Set())

  // Charge les abonnements (ceux que je suis) et les abonnés (ceux qui me suivent)
  const loadContacts = async () => {
    if (!userId.value) {
      following.value = []
      followers.value = []
      return
    }

    loadingContacts.value = true
    const [{ data: outRows, error: errOut }, { data: inRows, error: errIn }] = await Promise.all([
      supabase
        .from('follows')
        .select('created_at, profile:profiles!follows_following_id_fkey(id, username, avatar_url, bio, is_professional)')
        .eq('follower_id', userId.value)
        .order('created_at', { ascending: false }),
      supabase
        .from('follows')
        .select('created_at, profile:profiles!follows_follower_id_fkey(id, username, avatar_url, bio, is_professional)')
        .eq('following_id', userId.value)
        .order('created_at', { ascending: false })
    ])

    if (errOut) console.error('Erreur chargement abonnements :', errOut)
    if (errIn) console.error('Erreur chargement abonnés :', errIn)

    following.value = (outRows || []).map((r: any) => r.profile).filter(Boolean)
    followers.value = (inRows || []).map((r: any) => r.profile).filter(Boolean)
    loadingContacts.value = false
  }

  // Contacts = suivi réciproque (les 2 se suivent)
  const mutualContacts = computed(() => {
    const followerIds = new Set(followers.value.map(f => f.id))
    return following.value.filter(f => followerIds.has(f.id))
  })

  const followingIds = computed(() => new Set(following.value.map(f => f.id)))
  const followerIds = computed(() => new Set(followers.value.map(f => f.id)))

  const isFollowing = (targetId: string) => followingIds.value.has(targetId)
  const isFollower = (targetId: string) => followerIds.value.has(targetId)

  // S'abonner ou se désabonner (mise à jour optimiste + rollback en cas d'erreur)
  const toggleFollow = async (target: any) => {
    if (!userId.value || !target?.id || target.id === userId.value) return
    if (pendingIds.value.has(target.id)) return

    pendingIds.value.add(target.id)
    const already = isFollowing(target.id)

    if (already) {
      following.value = following.value.filter(f => f.id !== target.id)
      const { error } = await supabase
        .from('follows')
        .delete()
        .eq('follower_id', userId.value)
        .eq('following_id', target.id)

      if (error) following.value = [target, ...following.value]
    } else {
      following.value = [target, ...following.value]
      const { error } = await supabase
        .from('follows')
        .insert({ follower_id: userId.value, following_id: target.id })

      if (error) following.value = following.value.filter(f => f.id !== target.id)
    }

    pendingIds.value.delete(target.id)
  }

  // Recherche de membres dans la table profiles (RLS : accessible aux utilisateurs connectés)
  const searchProfiles = async (query: string, limit = 20) => {
    const q = query.trim()
    if (!q || !userId.value) return []

    // Échappe % et _ pour éviter les jokers SQL involontaires
    const safe = q.replace(/[%_]/g, '\\$&')
    const { data, error } = await supabase
      .from('profiles')
      .select('id, username, avatar_url, bio, is_professional')
      .ilike('username', `%${safe}%`)
      .neq('id', userId.value)
      .order('is_professional', { ascending: false })
      .limit(limit)

    if (error) {
      console.error('Erreur recherche utilisateurs :', error)
      return []
    }
    return data || []
  }

  // Recherche de membres triés par popularité (nombre d'abonnés), pour la recherche globale
  const searchPopularProfiles = async (query: string, limit = 20) => {
    const q = query.trim()
    if (!q || !userId.value) return []

    const safe = q.replace(/[%_]/g, '\\$&')
    const { data, error } = await supabase
      .from('profiles')
      .select('id, username, avatar_url, bio, is_professional, followers:follows!follows_following_id_fkey(count)')
      .ilike('username', `%${safe}%`)
      .neq('id', userId.value)
      .limit(50)

    if (error) {
      console.error('Erreur recherche membres :', error)
      return []
    }

    // Tri par nombre d'abonnés décroissant, puis profils Pro, puis correspondance exacte en tête
    const lowerQ = q.toLowerCase()
    return (data || [])
      .map((p: any) => ({
        ...p,
        followersCount: p.followers?.[0]?.count ?? 0
      }))
      .sort((a: any, b: any) => {
        const aStarts = Number(a.username.toLowerCase().startsWith(lowerQ))
        const bStarts = Number(b.username.toLowerCase().startsWith(lowerQ))
        if (bStarts !== aStarts) return bStarts - aStarts
        if (b.followersCount !== a.followersCount) return b.followersCount - a.followersCount
        return Number(b.is_professional) - Number(a.is_professional)
      })
      .slice(0, limit)
  }

  return {
    following,
    followers,
    mutualContacts,
    loadingContacts,
    pendingIds,
    loadContacts,
    isFollowing,
    isFollower,
    toggleFollow,
    searchProfiles,
    searchPopularProfiles
  }
}