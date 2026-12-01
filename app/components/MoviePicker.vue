<template>
  <div>
    <label :for="inputId" class="form-label">{{ label }}</label>
    <div class="d-flex flex-column flex-sm-row gap-2">
      <input :id="inputId" v-model.trim="query" type="search" class="form-control" @keydown.enter.prevent="findMovies" />
      <button type="button" class="btn btn-outline-primary" :disabled="searching || !query" @click="findMovies">
        {{ $t('search.button') }}
      </button>
    </div>
    <p v-if="searching" class="small text-muted mt-2 mb-0" role="status">{{ $t('moviePicker.searching') }}</p>
    <p v-else-if="failed" class="small text-danger mt-2 mb-0" role="alert">{{ $t('moviePicker.searchError') }}</p>
    <p v-else-if="searched && !options.length" class="small text-muted mt-2 mb-0" role="status">{{ $t('moviePicker.empty') }}</p>
    <ul v-else-if="options.length" class="list-group mt-2">
      <li v-for="movie in options" :key="movie.id" class="list-group-item p-0">
        <button type="button" class="list-group-item-action border-0 text-start py-2 px-3" @click="selectMovie(movie)">
          {{ movie.title }} <span v-if="movie.year" class="text-muted">({{ movie.year }})</span>
        </button>
      </li>
    </ul>
    <div v-if="selected" class="d-flex align-items-center gap-2 mt-2">
      <span class="text-break">{{ selected.title }} <span v-if="selected.year" class="text-muted">({{ selected.year }})</span></span>
      <button type="button" class="btn btn-sm btn-outline-secondary" @click="selected = null">
        {{ $t('moviePicker.removeSelection') }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useId } from 'vue'
import type { MovieChoice } from '~/types/movie-selection'

type MovieSearchResponse = {
  results: { id: number; title: string; release_date?: string }[]
}

const props = withDefaults(defineProps<{ label: string; excludedIds?: number[] }>(), { excludedIds: () => [] })
const selected = defineModel<MovieChoice | null>({ required: true })
const inputId = useId()
const { searchMovies } = useMovies()
const query = ref('')
const results = ref<MovieChoice[]>([])
const searching = ref(false)
const searched = ref(false)
const failed = ref(false)

const options = computed(() => results.value
  .filter(movie => !props.excludedIds.includes(movie.id) && movie.id !== selected.value?.id)
  .slice(0, 8))

watch(query, () => {
  results.value = []
  searched.value = false
  failed.value = false
})

const findMovies = async () => {
  if (!query.value || searching.value) return

  const search = query.value
  searching.value = true
  failed.value = false
  results.value = []
  const result = await searchMovies(search) as MovieSearchResponse | null
  searching.value = false
  if (query.value !== search) return

  searched.value = true
  failed.value = !result
  results.value = result?.results.map(movie => ({
    id: movie.id,
    title: movie.title,
    year: movie.release_date?.slice(0, 4)
  })) ?? []
}

const selectMovie = (movie: MovieChoice) => {
  selected.value = movie
  query.value = ''
}
</script>
