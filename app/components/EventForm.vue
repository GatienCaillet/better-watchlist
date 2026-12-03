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
          <!-- Le champ natif suit la langue du navigateur : on affiche la date choisie dans la langue de l'interface -->
          <input
            id="event-date"
            v-model="date"
            type="datetime-local"
            class="form-control"
            :lang="localeTag(locale)"
            aria-describedby="event-date-preview"
            required
          />
          <div id="event-date-preview" class="form-text" aria-live="polite">
            <i v-if="datePreview" class="bi bi-calendar-check" aria-hidden="true"></i>
            {{ datePreview }}
          </div>
        </div>
        <div class="col-12">
          <label for="event-location" class="form-label">{{ $t('events.location') }}</label>
          <input id="event-location" v-model.trim="location" type="text" class="form-control" />
        </div>
        <div class="col-12">
          <MoviePicker v-model="selectedMovie" :label="$t('events.movie')" />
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
import type { MovieChoice } from '~/types/movie-selection'

const props = withDefaults(defineProps<{
  initial?: EventDetail
  fromWatchlist?: MovieChoice | null
  saving: boolean
  canSave?: boolean
}>(), {
  canSave: true
})
const emit = defineEmits<{ save: [fields: EventFields] }>()
const { locale } = useI18n()
const { getMovieDetails } = useMovies()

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
} : (props.fromWatchlist ?? null))
const datePreview = computed(() => {
  const value = new Date(date.value)
  return date.value && Number.isFinite(value.getTime()) ? formatLongDate(value, locale.value) : ''
})
const preparingMovie = ref(false)
const validationError = ref('')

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
  if (movieId && movieId !== props.initial?.movie_id && movieId !== props.fromWatchlist?.id) {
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
