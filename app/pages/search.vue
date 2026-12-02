<template>
  <div class="container page-container">
    <!-- La saisie se fait dans la barre de recherche du menu -->
    <h1 class="page-title mb-4">
      {{ query ? $t('search.resultsFor', { query }) : $t('search.title') }}
    </h1>

    <div v-if="!query" class="empty-state text-center p-5">
      <i class="bi bi-search fs-1 text-muted" aria-hidden="true"></i>
      <p class="text-muted mt-2 mb-0">{{ $t('search.prompt') }}</p>
    </div>

    <div v-else-if="loading" class="text-center py-5">
      <div class="spinner-border text-secondary" role="status">
        <span class="visually-hidden">{{ $t('search.loading') }}</span>
      </div>
    </div>

    <template v-else>
      <!-- Bande discrète de membres proches / populaires (max 3) -->
      <div v-if="userId && users.length" class="d-flex align-items-center flex-wrap gap-2 mb-4">
        <span class="section-title mb-0 me-1">{{ $t('search.members') }}</span>
        <NuxtLinkLocale
          v-for="u in users"
          :key="u.id"
          :to="{ path: '/contacts', query: { q: u.username } }"
          class="chip"
        >
          <strong>{{ u.username }}</strong>
          <span v-if="u.is_professional" class="badge badge-pro" style="font-size: 0.65rem;">Pro</span>
        </NuxtLinkLocale>
        <NuxtLinkLocale
          :to="{ path: '/contacts', query: { q: query } }"
          class="btn btn-link btn-sm p-0 ms-1"
        >
          {{ $t('search.seeMore') }}
        </NuxtLinkLocale>
      </div>

      <div v-if="searched && !movies.length" class="empty-state text-center p-5">
        <i class="bi bi-film fs-1 text-muted" aria-hidden="true"></i>
        <p class="text-muted mt-2 mb-0">{{ $t('search.noResults') }}</p>
      </div>

      <ul v-else class="poster-grid">
        <li v-for="movie in movies" :key="movie.id">
          <MovieCard :movie="movie" />
        </li>
      </ul>
    </template>
  </div>
</template>

<script lang="ts" setup>
const route = useRoute()
const { t } = useI18n()
const { searchMovies } = useMovies()
const { userId } = useCurrentUser()
const { searchPopularProfiles } = useContacts()

useHead({ title: () => t('search.title') })

const query = ref((route.query.q as string) || '')
const movies = ref<any[]>([])
const users = ref<any[]>([])
const loading = ref(false)
const searched = ref(false)

const runSearch = async () => {
  const q = query.value.trim()
  if (!q) return

  loading.value = true
  const [data, suggested] = await Promise.all([
    searchMovies(q),
    userId.value ? searchPopularProfiles(q, 3) : Promise.resolve([])
  ])
  movies.value = (data as any)?.results || []
  users.value = suggested
  loading.value = false
  searched.value = true
}

onMounted(runSearch)

watch(() => route.query.q, (value) => {
  query.value = (value as string) || ''
  runSearch()
})
</script>