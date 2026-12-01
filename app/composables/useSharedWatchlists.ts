export type SharedWatchlistSummary = {
  id: string
  title: string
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

  return { listWatchlists }
}
