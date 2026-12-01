<template>
  <div class="mb-2">
    <button
      type="button"
      class="btn btn-outline-secondary w-100"
      :aria-expanded="open"
      aria-controls="shared-watchlist-picker"
      @click="togglePicker"
    >
      <i class="bi bi-people" aria-hidden="true"></i> {{ $t('sharedWatchlists.addMovie') }}
    </button>
    <div v-show="open" id="shared-watchlist-picker" class="mt-2">
      <p v-if="loading" class="text-muted small" role="status">{{ $t('sharedWatchlists.loading') }}</p>
      <div v-else-if="loadError">
        <p class="text-danger small mb-2" role="alert">{{ $t('sharedWatchlists.loadError') }}</p>
        <button type="button" class="btn btn-sm btn-outline-secondary" @click="loadWatchlists">
          {{ $t('sharedWatchlists.retry') }}
        </button>
      </div>
      <NuxtLinkLocale v-else-if="!watchlists.length" to="/shared-watchlists" class="small">
        {{ $t('sharedWatchlists.create') }}
      </NuxtLinkLocale>
      <form v-else @submit.prevent="addMovie">
        <label for="shared-watchlist-choice" class="form-label small">{{ $t('sharedWatchlists.choose') }}</label>
        <select id="shared-watchlist-choice" v-model="selectedId" class="form-select form-select-sm" :disabled="saving" required>
          <option value="" disabled>{{ $t('sharedWatchlists.choose') }}</option>
          <option v-for="list in watchlists" :key="list.id" :value="list.id">{{ list.title }}</option>
        </select>
        <button type="submit" class="btn btn-sm btn-outline-primary mt-2" :disabled="!selectedId || saving">
          {{ $t(saving ? 'sharedWatchlists.addingMovie' : 'sharedWatchlists.add') }}
        </button>
        <p v-if="addError" class="text-danger small mt-2 mb-0" role="alert">
          {{ $t('sharedWatchlists.addMovieError') }}
        </p>
        <i18n-t v-else-if="addedList" keypath="sharedWatchlists.movieAdded" tag="p" class="text-success small mt-2 mb-0" role="status">
          <template #list>
            <NuxtLinkLocale :to="`/shared-watchlists/${addedList.id}`">{{ addedList.title }}</NuxtLinkLocale>
          </template>
        </i18n-t>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useSharedWatchlists, type SharedWatchlistSummary } from '~/composables/useSharedWatchlists'

const props = defineProps<{ movieId: number }>()
const supabase = useSupabaseClient()
const { userId } = useCurrentUser()
const { listWatchlists } = useSharedWatchlists()

const open = ref(false)
const loading = ref(false)
const loadError = ref(false)
const saving = ref(false)
const addError = ref(false)
const selectedId = ref('')
const watchlists = ref<SharedWatchlistSummary[]>([])
const addedList = ref<SharedWatchlistSummary | null>(null)

const loadWatchlists = async () => {
  if (loading.value || saving.value) return

  loading.value = true
  const { data, error } = await listWatchlists()
  watchlists.value = data ?? []
  loadError.value = !!error
  if (!watchlists.value.some(list => list.id === selectedId.value)) selectedId.value = ''
  loading.value = false
}

const togglePicker = () => {
  open.value = !open.value
  if (open.value) loadWatchlists()
}

const addMovie = async () => {
  const list = watchlists.value.find(item => item.id === selectedId.value)
  if (!list || !userId.value || saving.value || loading.value) return

  saving.value = true
  addedList.value = null
  const { error } = await supabase.from('shared_watchlist_movies').upsert({
    watchlist_id: list.id,
    movie_id: props.movieId,
    added_by: userId.value
  }, { onConflict: 'watchlist_id,movie_id', ignoreDuplicates: true })

  addError.value = !!error
  if (!error) addedList.value = list
  saving.value = false
}

watch(selectedId, () => {
  addError.value = false
  addedList.value = null
})
</script>
