<template>
  <form @submit.prevent="submit">
    <fieldset :disabled="saving || preparingMovie">
      <div class="row g-3">
        <div class="col-12">
          <label for="event-title" class="form-label">{{ $t('events.name') }}</label>
          <input id="event-title" v-model.trim="title" type="text" class="form-control" required />
        </div>
        <div class="col-12 col-sm-6">
          <label for="event-type" class="form-label">{{ $t('events.type') }}</label>
          <select id="event-type" v-model="eventType" class="form-select">
            <option value="CINEMA">{{ $t('events.types.CINEMA') }}</option>
            <option value="MOVIE_NIGHT">{{ $t('events.types.MOVIE_NIGHT') }}</option>
          </select>
        </div>
        <div class="col-12 col-sm-6">
          <label for="event-date" class="form-label">{{ $t('events.date') }}</label>
          <input id="event-date" v-model="date" type="datetime-local" class="form-control" required />
        </div>
        <div class="col-12">
          <label for="event-location" class="form-label">{{ $t('events.location') }}</label>
          <input id="event-location" v-model.trim="location" type="text" class="form-control" />
        </div>
        <div class="col-12">
          <label for="event-movie-search" class="form-label">{{ $t('events.movie') }}</label>
          <div class="d-flex flex-column flex-sm-row gap-2">
            <input id="event-movie-search" v-model.trim="query" type="search" class="form-control" @keydown.enter.prevent="findMovies" />
            <button type="button" class="btn btn-outline-primary" :disabled="searching || !query" @click="findMovies">
              {{ $t('search.button') }}
            </button>
          </div>
          <p v-if="searching" class="small text-muted mt-2 mb-0" role="status">{{ $t('events.searching') }}</p>
          <p v-else-if="searchMessage" class="small mt-2 mb-0" role="status">{{ $t(searchMessage) }}</p>
          <ul v-else-if="movies.length" class="list-group mt-2">
            <li v-for="movie in movies" :key="movie.id" class="list-group-item p-0">
              <button type="button" class="list-group-item-action border-0 bg-transparent text-start py-2 px-3" @click="selectMovie(movie)">
                {{ movie.title }} <span v-if="movie.year" class="text-muted">({{ movie.year }})</span>
              </button>
            </li>
          </ul>
          <div v-if="selectedMovie" class="d-flex align-items-center gap-2 mt-2">
            <span class="text-break">{{ selectedMovie.title }}</span>
            <button type="button" class="btn btn-sm btn-outline-secondary" @click="selectedMovie = null">
              {{ $t('events.removeMovie') }}
            </button>
          </div>
        </div>
      </div>
      <slot />
      <p v-if="validationError" class="text-danger mt-3 mb-0" role="alert">{{ $t(validationError) }}</p>
      <button type="submit" class="btn btn-primary mt-3" :disabled="!title || !date || !canSave">
        {{ $t(saving || preparingMovie ? 'events.saving' : (initial ? 'events.save' : 'events.create')) }}
      </button>
    </fieldset>
  </form>
</template>

<script setup lang="ts">
import type { EventDetail, EventFields, EventType } from '~/composables/useEvents'

type MovieChoice = { id: number; title: string; year?: string }
type MovieSearchResponse = {
  results: { id: number; title: string; release_date?: string }[]
}

const props = withDefaults(defineProps<{ initial?: EventDetail; saving: boolean; canSave?: boolean }>(), {
  canSave: true
})
const emit = defineEmits<{ save: [fields: EventFields] }>()
const { locale } = useI18n()
const { searchMovies, getMovieDetails } = useMovies()

const title = ref(props.initial?.title ?? '')
const eventType = ref<EventType>(props.initial?.event_type ?? 'CINEMA')
const location = ref(props.initial?.location ?? '')
const toLocalInput = (iso: string) => {
  const value = new Date(iso)
  return new Date(value.getTime() - value.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}
const originalDate = props.initial ? toLocalInput(props.initial.event_date) : ''
const date = ref(originalDate)
const selectedMovie = ref<MovieChoice | null>(props.initial?.movie_id && props.initial.movie ? {
  id: props.initial.movie_id,
  title: movieTitle(props.initial.movie, locale.value)
} : null)
const query = ref('')
const movies = ref<MovieChoice[]>([])
const searching = ref(false)
const searchMessage = ref('')
const preparingMovie = ref(false)
const validationError = ref('')

const findMovies = async () => {
  if (!query.value || searching.value || props.saving || preparingMovie.value) return

  const search = query.value
  searching.value = true
  searchMessage.value = ''
  movies.value = []
  const result = await searchMovies(search) as MovieSearchResponse | null
  searching.value = false
  if (query.value !== search) return
  if (!result) {
    searchMessage.value = 'events.searchError'
    return
  }
  movies.value = result.results.slice(0, 8).map(movie => ({
    id: movie.id,
    title: movie.title,
    year: movie.release_date?.slice(0, 4)
  }))
  if (!movies.value.length) searchMessage.value = 'events.noMovies'
}

const selectMovie = (movie: MovieChoice) => {
  selectedMovie.value = movie
  query.value = ''
  movies.value = []
}

const submit = async () => {
  if (props.saving || preparingMovie.value || !props.canSave || !title.value || !date.value) return
  validationError.value = ''
  const dateMs = new Date(date.value).getTime()
  const changedDate = !props.initial || date.value !== originalDate
  if (!Number.isFinite(dateMs) || (changedDate && dateMs <= Date.now())) {
    validationError.value = 'events.futureDate'
    return
  }
  const movieId = selectedMovie.value?.id ?? null
  if (movieId && movieId !== props.initial?.movie_id) {
    preparingMovie.value = true
    const movie = await getMovieDetails(movieId)
    preparingMovie.value = false
    if (!movie) {
      validationError.value = 'events.movieError'
      return
    }
  }
  emit('save', {
    title: title.value,
    event_type: eventType.value,
    event_date: props.initial && !changedDate ? props.initial.event_date : new Date(dateMs).toISOString(),
    location: location.value || null,
    movie_id: movieId
  })
}
</script>
