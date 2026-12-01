import type { SelectableProfile } from '~/types/profile'

export type SharedWatchlistSummary = {
  id: string
  title: string
}

type WatchlistEventContext = {
  movie: { original_title: string; localized_titles: Record<string, string> | null; release_year: number | null }
  watchlist: { shared_watchlist_members: { profile: SelectableProfile }[] } | null
}

export const useSharedWatchlists = () => {
  const supabase = useSupabaseClient()

  // Supabase applique les règles RLS pour ne renvoyer que les listes accessibles.
  const listWatchlists = () => supabase
    .from('shared_watchlists')
    .select('id, title')
    .order('created_at', { ascending: false })
    .order('id')
    .overrideTypes<SharedWatchlistSummary[], { merge: false }>()

  const addMovieToWatchlist = (watchlistId: string, movieId: number, userId: string) => supabase
    .from('shared_watchlist_movies')
    .upsert({ watchlist_id: watchlistId, movie_id: movieId, added_by: userId }, {
      onConflict: 'watchlist_id,movie_id',
      ignoreDuplicates: true
    })

  const getEventContext = (watchlistId: string, movieId: number) => supabase
    .from('shared_watchlist_movies')
    .select(`
      movie:movie_cache(original_title, localized_titles, release_year),
      watchlist:shared_watchlists(shared_watchlist_members(profile:profiles(id, username, avatar_url)))
    `)
    .eq('watchlist_id', watchlistId)
    .eq('movie_id', movieId)
    .maybeSingle()
    .overrideTypes<WatchlistEventContext, { merge: false }>()

  return { listWatchlists, addMovieToWatchlist, getEventContext }
}
