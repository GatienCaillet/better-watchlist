// Fil d'actualité, critiques (posts + movie_logs) et interactions (likes, commentaires, réactions)
// Repris de better-watchlist-prive (app/composables/usePosts.ts)

// Colonnes chargées pour afficher un post complet (auteur, critique, film, interactions)
const POST_SELECT = `
  id, created_at, user_id, shared_post_id,
  author:profiles!posts_user_id_fkey(id, username, avatar_url, is_professional),
  movie_log:movie_logs(rating, review_text, review_type, watch_date, movie:movie_cache(id, original_title, localized_titles, poster_path, release_year)),
  interactions(id, user_id, interaction_type, content, emoji_code, created_at, author:profiles(id, username, avatar_url))
`

const INTERACTION_SELECT = 'id, user_id, interaction_type, content, emoji_code, created_at, author:profiles(id, username, avatar_url)'

export type ReviewType = 'SERIOUS' | 'JOKE'

// PostgREST renvoie parfois un tableau pour les relations 1-1, on normalise
const one = (value: any) => (Array.isArray(value) ? value[0] || null : value)

export const usePosts = () => {
  const supabase = useSupabaseClient()
  const { userId } = useCurrentUser()
  const { getMovieDetails } = useMovies()

  // Commentaires du plus ancien au plus récent ; ajoute à chaque partage la critique d'origine
  const normalize = async (posts: any[]) => {
    const normalized = posts.map(post => ({
      ...post,
      movie_log: one(post.movie_log),
      interactions: [...(post.interactions || [])].sort((a: any, b: any) => a.created_at.localeCompare(b.created_at))
    }))
    const sharedIds = [...new Set(normalized.filter(p => p.shared_post_id).map(p => p.shared_post_id))]

    if (sharedIds.length) {
      const { data } = await supabase.from('posts').select(POST_SELECT).in('id', sharedIds)
      const byId = new Map((data || []).map((p: any) => [p.id, { ...p, movie_log: one(p.movie_log) }]))
      normalized.forEach(p => {
        if (p.shared_post_id) p.shared = byId.get(p.shared_post_id) || null
      })
    }
    return normalized
  }

  // Fil d'actualité : publications de ses abonnements + les siennes, les plus récentes d'abord
  const fetchFeed = async (page = 0, pageSize = 20) => {
    if (!userId.value) return { posts: [], error: null }

    const { data: following } = await supabase.from('follows').select('following_id').eq('follower_id', userId.value)
    const authorIds = [userId.value, ...(following || []).map((f: any) => f.following_id)]

    const { data, error } = await supabase.from('posts')
      .select(POST_SELECT)
      .in('user_id', authorIds)
      .order('created_at', { ascending: false })
      .range(page * pageSize, page * pageSize + pageSize - 1)

    if (error) console.error('Erreur lors du chargement du fil :', error)
    return { posts: await normalize(data || []), error }
  }

  // Critiques d'un film (fiche film), de tous les membres
  const fetchMoviePosts = async (movieId: number) => {
    const { data: logs } = await supabase.from('movie_logs').select('post_id, rating').eq('movie_id', movieId)
    const ids = (logs || []).map((l: any) => l.post_id)
    if (!ids.length) return []

    const { data } = await supabase.from('posts').select(POST_SELECT).in('id', ids).order('created_at', { ascending: false })
    return normalize(data || [])
  }

  const fetchPost = async (postId: string) => {
    const { data } = await supabase.from('posts').select(POST_SELECT).eq('id', postId).maybeSingle()
    if (!data) return null
    const [post] = await normalize([data])
    return post
  }

  // Une critique = un post (socle social) + un movie_log (note, texte, type)
  const createReview = async (review: {
    movieId: number
    rating: number | null
    reviewText: string
    reviewType: ReviewType
    watchDate: string | null
  }) => {
    // La route /api/movies/[id] met le film dans movie_cache (clé étrangère de movie_logs)
    await getMovieDetails(review.movieId)

    const { data: post, error: postError } = await supabase.from('posts')
      .insert({ user_id: userId.value })
      .select('id')
      .single()
    if (postError) throw postError

    const { error: logError } = await supabase.from('movie_logs').insert({
      post_id: post.id,
      movie_id: review.movieId,
      rating: review.rating,
      review_text: review.reviewText || null,
      review_type: review.reviewType,
      watch_date: review.watchDate || null
    })

    if (logError) {
      // On ne laisse pas un post vide dans le fil
      await supabase.from('posts').delete().eq('id', post.id)
      throw logError
    }
    return post.id as string
  }

  const deletePost = (postId: string) => supabase.from('posts').delete().eq('id', postId)

  // Partager un partage revient à partager la critique d'origine
  const sharePost = (post: any) =>
    supabase.from('posts').insert({ user_id: userId.value, shared_post_id: post.shared_post_id || post.id })

  const addInteraction = (postId: string, type: 'LIKE' | 'COMMENT' | 'REACTION', value?: string) =>
    supabase.from('interactions')
      .insert({
        post_id: postId,
        user_id: userId.value,
        interaction_type: type,
        content: type === 'COMMENT' ? value : null,
        emoji_code: type === 'REACTION' ? value : null
      })
      .select(INTERACTION_SELECT)
      .single()

  const removeInteraction = (interactionId: string) => supabase.from('interactions').delete().eq('id', interactionId)

  return { fetchFeed, fetchMoviePosts, fetchPost, createReview, deletePost, sharePost, addInteraction, removeInteraction }
}
