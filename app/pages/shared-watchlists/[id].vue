<template>
  <div class="container page-container">
    <NuxtLinkLocale to="/shared-watchlists" class="d-inline-block mb-3">
      <i class="bi bi-arrow-left" aria-hidden="true"></i> {{ $t('sharedWatchlists.title') }}
    </NuxtLinkLocale>

    <p v-if="loading" class="text-muted" role="status">{{ $t('sharedWatchlists.loadingDetail') }}</p>
    <div v-else-if="loadError" class="alert alert-danger">
      <p role="alert">{{ $t('sharedWatchlists.loadDetailError') }}</p>
      <button type="button" class="btn btn-outline-danger" @click="loadWatchlist">
        {{ $t('sharedWatchlists.retry') }}
      </button>
    </div>
    <h1 v-else-if="!watchlist" class="page-title">{{ $t('sharedWatchlists.unavailable') }}</h1>

    <template v-else>
      <header class="page-toolbar">
        <h1 class="page-title text-break mb-0">{{ watchlist.title }}</h1>
        <button type="button" class="btn btn-outline-danger" :disabled="saving" @click="deleteOrLeave">
          {{ $t(isOwner ? 'sharedWatchlists.delete' : 'sharedWatchlists.leave') }}
        </button>
      </header>
      <p v-if="actionError" class="alert alert-danger" role="alert">{{ $t(actionError) }}</p>

      <form v-if="isOwner" class="card card-body mb-4" @submit.prevent="renameWatchlist">
        <label for="rename-watchlist" class="form-label">{{ $t('sharedWatchlists.name') }}</label>
        <div class="d-flex flex-column flex-sm-row gap-2">
          <input id="rename-watchlist" v-model.trim="title" type="text" class="form-control" required :disabled="saving" />
          <button type="submit" class="btn btn-outline-primary" :disabled="saving || !title || title === watchlist.title">
            {{ $t('sharedWatchlists.rename') }}
          </button>
        </div>
      </form>

      <section class="mb-4" aria-labelledby="watchlist-members">
        <h2 id="watchlist-members" class="h4">{{ $t('sharedWatchlists.members') }}</h2>
        <form v-if="isOwner" class="mb-3" @submit.prevent="addMembers">
          <fieldset :disabled="saving">
            <ProfilePicker v-model="selectedMembers" :excluded-ids="existingMemberIds" />
            <button type="submit" class="btn btn-outline-primary mt-2" :disabled="!selectedMembers.length">
              {{ $t('sharedWatchlists.addMembers') }}
            </button>
          </fieldset>
        </form>
        <ul class="list-group">
          <li
            v-for="member in watchlist.shared_watchlist_members"
            :key="member.user_id"
            class="list-group-item d-flex align-items-center justify-content-between gap-2"
          >
            <span class="text-break">
              {{ member.profile.username }}
              <span v-if="member.user_id === watchlist.created_by" class="text-muted small ms-1">
                {{ $t('sharedWatchlists.owner') }}
              </span>
            </span>
            <button
              v-if="isOwner && member.user_id !== watchlist.created_by"
              type="button"
              class="btn btn-sm btn-outline-danger"
              :aria-label="$t('sharedWatchlists.removeMemberNamed', { name: member.profile.username })"
              :disabled="saving"
              @click="removeMember(member)"
            >
              {{ $t('sharedWatchlists.remove') }}
            </button>
          </li>
        </ul>
      </section>

      <section aria-labelledby="watchlist-movies">
        <h2 id="watchlist-movies" class="h4 mb-3">{{ $t('nav.films') }}</h2>
        <form class="card card-body mb-3" @submit.prevent="addMovie">
          <fieldset :disabled="saving">
            <MoviePicker v-model="selectedMovie" :label="$t('sharedWatchlists.findMovies')" :excluded-ids="existingMovieIds" />
            <button type="submit" class="btn btn-outline-primary mt-2" :disabled="!selectedMovie">
              {{ $t('sharedWatchlists.addMovieHere') }}
            </button>
            <p v-if="movieAdded" class="text-success mb-0 mt-2" role="status">{{ $t('sharedWatchlists.movieAddedHere') }}</p>
            <p v-if="movieAddError" class="text-danger mb-0 mt-2" role="alert">{{ $t(movieAddError) }}</p>
          </fieldset>
        </form>
        <div v-if="watchlist.shared_watchlist_movies.length" class="d-flex align-items-center flex-wrap gap-2 mb-3">
          <label for="watchlist-movie-filter" class="form-label mb-0">{{ $t('sharedWatchlists.filterMovies') }}</label>
          <select id="watchlist-movie-filter" v-model="movieFilter" class="form-select w-auto">
            <option value="all">{{ $t('sharedWatchlists.allMovies') }}</option>
            <option value="unwatched">{{ $t('sharedWatchlists.unwatchedMovies') }}</option>
            <option value="watched">{{ $t('sharedWatchlists.watched') }}</option>
          </select>
        </div>
        <p v-if="!watchlist.shared_watchlist_movies.length" class="empty-state text-muted text-center p-4">
          {{ $t('sharedWatchlists.noMovies') }}
        </p>
        <p v-else-if="!visibleMovies.length" class="empty-state text-muted text-center p-4">
          {{ $t('sharedWatchlists.noFilteredMovies') }}
        </p>
        <ul v-else class="poster-grid">
          <li v-for="entry in visibleMovies" :key="entry.movie_id">
            <MovieCard :movie="cardMovie(entry)" />
            <div class="form-check mt-2">
              <input
                :id="`watched-${entry.movie_id}`"
                type="checkbox"
                class="form-check-input"
                :checked="entry.is_watched"
                :disabled="saving"
                @click.prevent="toggleWatched(entry)"
              />
              <label :for="`watched-${entry.movie_id}`" class="form-check-label">
                {{ $t('sharedWatchlists.watched') }}
                <span class="visually-hidden"> ({{ cardMovie(entry).title }})</span>
              </label>
            </div>
            <div class="d-flex flex-wrap gap-2 mt-2">
              <NuxtLinkLocale
                v-if="userId"
                :to="{ path: '/events/new', query: { watchlist: watchlistId, movie: String(entry.movie_id) } }"
                class="btn btn-sm btn-outline-primary"
                :aria-label="$t('sharedWatchlists.planScreeningNamed', { name: cardMovie(entry).title })"
              >
                {{ $t('sharedWatchlists.planScreening') }}
              </NuxtLinkLocale>
              <button
                v-if="isOwner || entry.added_by === userId"
                type="button"
                class="btn btn-sm btn-outline-danger"
                :aria-label="$t('sharedWatchlists.removeMovieNamed', { name: cardMovie(entry).title })"
                :disabled="saving"
                @click="removeMovie(entry)"
              >
                {{ $t('sharedWatchlists.remove') }}
              </button>
            </div>
          </li>
        </ul>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import { useSharedWatchlists } from '~/composables/useSharedWatchlists'
import type { MovieChoice } from '~/types/movie-selection'
import type { SelectableProfile } from '~/types/profile'

type WatchlistMember = {
  user_id: string
  profile: { username: string }
}

type WatchlistMovie = {
  movie_id: number
  added_by: string | null
  is_watched: boolean
  movie: {
    original_title: string
    localized_titles: Record<string, string> | null
    poster_path: string | null
    release_year: number | null
  }
}

type Watchlist = {
  title: string
  created_by: string
  shared_watchlist_members: WatchlistMember[]
  shared_watchlist_movies: WatchlistMovie[]
}

definePageMeta({ middleware: 'auth', key: route => String(route.params.id) })

const supabase = useSupabaseClient()
const { t, locale } = useI18n()
const { userId } = useCurrentUser()
const localePath = useLocalePath()
const { getMovieDetails } = useMovies()
const { addMovieToWatchlist } = useSharedWatchlists()
const watchlistId = String(useRoute().params.id)
const watchlist = ref<Watchlist | null>(null)
const isOwner = computed(() => !!watchlist.value && watchlist.value.created_by === userId.value)
const loading = ref(true)
const loadError = ref(false)
const saving = ref(false)
const actionError = ref('')
const title = ref('')
const selectedMembers = ref<SelectableProfile[]>([])
const selectedMovie = ref<MovieChoice | null>(null)
const movieAdded = ref(false)
const movieAddError = ref('')
const movieFilter = ref<'all' | 'watched' | 'unwatched'>('all')
const existingMemberIds = computed(() => [
  ...(userId.value ? [userId.value] : []),
  ...(watchlist.value?.shared_watchlist_members.map(member => member.user_id) ?? [])
])
const existingMovieIds = computed(() => watchlist.value?.shared_watchlist_movies.map(entry => entry.movie_id) ?? [])
const visibleMovies = computed(() => (watchlist.value?.shared_watchlist_movies ?? [])
  .filter(entry => movieFilter.value === 'all' || entry.is_watched === (movieFilter.value === 'watched')))
const movieColumns = 'movie_id, added_by, is_watched, movie:movie_cache(original_title, localized_titles, poster_path, release_year)'

useHead({ title: () => watchlist.value?.title ?? t('sharedWatchlists.title') })

const loadWatchlist = async () => {
  if (!/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(watchlistId)) {
    loading.value = false
    return
  }

  loading.value = true
  const { data, error } = await supabase
    .from('shared_watchlists')
    .select(`
      title, created_by,
      shared_watchlist_members(user_id, profile:profiles(username)),
      shared_watchlist_movies(${movieColumns})
    `)
    .eq('id', watchlistId)
    .order('joined_at', { referencedTable: 'shared_watchlist_members' })
    .order('added_at', { referencedTable: 'shared_watchlist_movies', ascending: false })
    .maybeSingle()
    .overrideTypes<Watchlist, { merge: false }>()

  watchlist.value = data
  title.value = data?.title ?? ''
  loadError.value = !!error
  loading.value = false
}

const runAction = async (action: (list: Watchlist) => Promise<string | void>) => {
  if (saving.value || !watchlist.value || !userId.value) return

  saving.value = true
  actionError.value = ''
  try {
    actionError.value = await action(watchlist.value) ?? ''
  } catch {
    actionError.value = 'sharedWatchlists.actionError'
  } finally {
    saving.value = false
  }
}

const renameWatchlist = () => runAction(async (list) => {
  if (!isOwner.value || !title.value || title.value === list.title) return

  const { data, error } = await supabase.from('shared_watchlists')
    .update({ title: title.value }).eq('id', watchlistId).select('title').single()

  if (error) return 'sharedWatchlists.actionError'
  list.title = data.title
  title.value = data.title
})

const deleteOrLeave = () => runAction(async (list) => {
  const owner = isOwner.value
  if (!window.confirm(t(owner ? 'sharedWatchlists.confirmDelete' : 'sharedWatchlists.confirmLeave', { name: list.title }))) return

  const { error } = owner
    ? await supabase.from('shared_watchlists').delete().eq('id', watchlistId).select('id').single()
    : await supabase.from('shared_watchlist_members').delete()
      .eq('watchlist_id', watchlistId).eq('user_id', userId.value).select('user_id').single()

  if (error) return 'sharedWatchlists.actionError'
  await navigateTo(localePath('/shared-watchlists'))
})

const addMembers = () => runAction(async (list) => {
  if (!isOwner.value || !selectedMembers.value.length) return

  const profiles = selectedMembers.value.filter(profile => !existingMemberIds.value.includes(profile.id))
  if (!profiles.length) return
  const { error } = await supabase.from('shared_watchlist_members')
    .upsert(profiles.map(profile => ({ watchlist_id: watchlistId, user_id: profile.id })), {
      onConflict: 'watchlist_id,user_id',
      ignoreDuplicates: true
    })
  if (error) return 'sharedWatchlists.actionError'

  list.shared_watchlist_members.push(...profiles.map(profile => ({ user_id: profile.id, profile })))
  selectedMembers.value = []
})

const removeMember = (member: WatchlistMember) => runAction(async (list) => {
  if (!isOwner.value || member.user_id === list.created_by) return
  if (!window.confirm(t('sharedWatchlists.confirmRemoveMember', { name: member.profile.username }))) return

  const { error } = await supabase.from('shared_watchlist_members').delete()
    .eq('watchlist_id', watchlistId).eq('user_id', member.user_id).select('user_id').single()

  if (error) return 'sharedWatchlists.actionError'
  list.shared_watchlist_members = list.shared_watchlist_members.filter(item => item.user_id !== member.user_id)
})

const cardMovie = (entry: WatchlistMovie) => ({
  id: entry.movie_id,
  title: movieTitle(entry.movie, locale.value),
  poster_path: entry.movie.poster_path,
  release_date: entry.movie.release_year?.toString()
})

const addMovie = async () => {
  const movie = selectedMovie.value
  const viewerId = userId.value
  const list = watchlist.value
  if (!movie || !list || !viewerId || saving.value) return

  saving.value = true
  movieAdded.value = false
  movieAddError.value = ''
  try {
    if (!await getMovieDetails(movie.id)) {
      movieAddError.value = 'sharedWatchlists.addMovieError'
      return
    }

    const { error } = await addMovieToWatchlist(watchlistId, movie.id, viewerId)
    if (error) {
      movieAddError.value = 'sharedWatchlists.addMovieError'
      return
    }

    const { data, error: loadError } = await supabase.from('shared_watchlist_movies').select(movieColumns)
      .eq('watchlist_id', watchlistId).eq('movie_id', movie.id).single()
      .overrideTypes<WatchlistMovie, { merge: false }>()

    if (loadError) {
      movieAddError.value = 'sharedWatchlists.addedMovieLoadError'
      return
    }
    list.shared_watchlist_movies = [data, ...list.shared_watchlist_movies.filter(entry => entry.movie_id !== data.movie_id)]
    if (movieFilter.value !== 'all' && data.is_watched !== (movieFilter.value === 'watched')) {
      movieFilter.value = 'all'
    }
    selectedMovie.value = null
    movieAdded.value = true
  } catch {
    movieAddError.value = 'sharedWatchlists.addMovieError'
  } finally {
    saving.value = false
  }
}

const toggleWatched = (entry: WatchlistMovie) => runAction(async () => {
  const { data, error } = await supabase.from('shared_watchlist_movies')
    .update({ is_watched: !entry.is_watched })
    .eq('watchlist_id', watchlistId).eq('movie_id', entry.movie_id).select('is_watched').single()

  if (error) return 'sharedWatchlists.actionError'
  entry.is_watched = data.is_watched
})

const removeMovie = (entry: WatchlistMovie) => runAction(async (list) => {
  if (!isOwner.value && entry.added_by !== userId.value) return

  const { error } = await supabase.from('shared_watchlist_movies').delete()
    .eq('watchlist_id', watchlistId).eq('movie_id', entry.movie_id).select('movie_id').single()

  if (error) return 'sharedWatchlists.actionError'
  list.shared_watchlist_movies = list.shared_watchlist_movies.filter(item => item.movie_id !== entry.movie_id)
})

onMounted(loadWatchlist)
</script>
