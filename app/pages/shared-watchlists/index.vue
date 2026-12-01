<template>
  <div class="container page-container">
    <header class="page-toolbar">
      <h1 class="page-title mb-0">{{ $t('sharedWatchlists.title') }}</h1>
    </header>

    <form class="card card-body mb-4" @submit.prevent="createWatchlist">
      <label for="shared-watchlist-title" class="form-label">
        {{ $t('sharedWatchlists.name') }}
      </label>
      <div class="d-flex flex-column flex-sm-row gap-2">
        <input
          id="shared-watchlist-title"
          v-model.trim="title"
          class="form-control"
          type="text"
          required
          :disabled="saving"
        />
        <button type="submit" class="btn btn-primary text-nowrap" :disabled="loading || saving || loadError || !title">
          {{ $t(saving ? 'sharedWatchlists.creating' : 'sharedWatchlists.create') }}
        </button>
      </div>
      <p v-if="createError" class="text-danger mt-2 mb-0" role="alert">
        {{ $t('sharedWatchlists.createError') }}
      </p>
      <p v-if="created" class="text-success mt-2 mb-0" role="status">
        {{ $t('sharedWatchlists.created') }}
      </p>
    </form>

    <p v-if="loading" class="text-muted" role="status">{{ $t('sharedWatchlists.loading') }}</p>
    <div v-else-if="loadError" class="alert alert-danger">
      <p role="alert">{{ $t('sharedWatchlists.loadError') }}</p>
      <button type="button" class="btn btn-outline-danger" @click="loadWatchlists">
        {{ $t('sharedWatchlists.retry') }}
      </button>
    </div>
    <div v-else-if="!watchlists.length" class="empty-state text-center p-4">
      <p class="text-muted mb-0">{{ $t('sharedWatchlists.empty') }}</p>
    </div>
    <ul v-else class="list-group list-unstyled">
      <li v-for="watchlist in watchlists" :key="watchlist.id">
        <NuxtLinkLocale :to="`/shared-watchlists/${watchlist.id}`" class="list-group-item list-group-item-action text-break">
          {{ watchlist.title }}
        </NuxtLinkLocale>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { useSharedWatchlists, type SharedWatchlistSummary } from '~/composables/useSharedWatchlists'

definePageMeta({ middleware: 'auth' })

const supabase = useSupabaseClient()
const { userId } = useCurrentUser()
const { t } = useI18n()
const { listWatchlists } = useSharedWatchlists()

useHead({ title: () => t('sharedWatchlists.title') })

const watchlists = ref<SharedWatchlistSummary[]>([])
const title = ref('')
const loading = ref(true)
const loadError = ref(false)
const saving = ref(false)
const createError = ref(false)
const created = ref(false)

const loadWatchlists = async () => {
  loading.value = true
  const { data, error } = await listWatchlists()

  watchlists.value = data ?? []
  loadError.value = !!error
  loading.value = false
}

const createWatchlist = async () => {
  if (loading.value || loadError.value || saving.value || !title.value || !userId.value) return

  saving.value = true
  createError.value = false
  created.value = false
  const { data, error } = await supabase
    .from('shared_watchlists')
    .insert({ title: title.value, created_by: userId.value })
    .select('id, title')
    .single()
    .overrideTypes<SharedWatchlistSummary, { merge: false }>()

  saving.value = false
  if (error) {
    createError.value = true
    return
  }

  watchlists.value.unshift(data)
  title.value = ''
  created.value = true
}

onMounted(loadWatchlists)
</script>
