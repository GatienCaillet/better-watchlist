<template>
  <div class="container page-container page-narrow">
    <header class="mb-4">
      <h1 class="page-title mb-0">{{ $t('feed.title') }}</h1>
      <p class="page-subtitle text-muted mt-1 mb-0">{{ $t('feed.subtitle') }}</p>
    </header>

    <!-- Nouvelle critique : on choisit le film, puis la note et le texte dans la fenêtre -->
    <section class="card p-3 mb-4" aria-labelledby="feed-compose">
      <h2 id="feed-compose" class="h6 fw-bold mb-2">
        <i class="bi bi-star" aria-hidden="true"></i> {{ $t('feed.composeTitle') }}
      </h2>
      <MoviePicker v-model="movieToReview" :label="$t('feed.composeLabel')" />
    </section>

    <ReviewModal
      v-if="movieToReview"
      :movie-id="movieToReview.id"
      :movie-name="movieToReview.title"
      @close="movieToReview = null"
      @published="onPublished"
    />

    <p v-if="published" class="alert alert-success py-2 small" role="status">
      <i class="bi bi-check-circle-fill" aria-hidden="true"></i> {{ $t('review.published') }}
    </p>

    <div v-if="loading && !posts.length" aria-busy="true">
      <div v-for="n in 3" :key="n" class="skeleton mb-3" style="height: 180px;"></div>
    </div>

    <div v-else-if="loadError" class="alert alert-danger">
      <p role="alert">{{ $t('feed.loadError') }}</p>
      <button type="button" class="btn btn-outline-danger" @click="reload">{{ $t('events.retry') }}</button>
    </div>

    <div v-else-if="!posts.length" class="empty-state text-center p-5">
      <i class="bi bi-newspaper fs-1 text-muted" aria-hidden="true"></i>
      <h2 class="h5 mt-3">{{ $t('feed.emptyTitle') }}</h2>
      <p class="text-muted">{{ $t('feed.emptyText') }}</p>
      <NuxtLinkLocale to="/contacts" class="btn btn-primary">{{ $t('feed.findMembers') }}</NuxtLinkLocale>
    </div>

    <template v-else>
      <PostCard v-for="post in posts" :key="post.id" :post="post" @deleted="removePost" @shared="reload" />
      <div class="text-center">
        <button v-if="hasMore" type="button" class="btn btn-outline-secondary" :disabled="loading" @click="loadMore">
          <span v-if="loading" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
          {{ $t('feed.loadMore') }}
        </button>
        <p v-else class="small text-muted">{{ $t('feed.end') }}</p>
      </div>
    </template>
  </div>
</template>

<script lang="ts" setup>
import type { MovieChoice } from '~/types/movie-selection'

definePageMeta({ middleware: 'auth' })

const PAGE_SIZE = 15
const { t } = useI18n()
const { fetchFeed } = usePosts()

useHead({ title: () => t('feed.title') })

const posts = ref<any[]>([])
const page = ref(0)
const hasMore = ref(false)
const loading = ref(false)
const loadError = ref(false)
const movieToReview = ref<MovieChoice | null>(null)
const published = ref(false)

const loadPage = async (pageIndex: number) => {
  loading.value = true
  const { posts: rows, error } = await fetchFeed(pageIndex, PAGE_SIZE)
  loading.value = false
  loadError.value = !!error
  posts.value = pageIndex === 0 ? rows : [...posts.value, ...rows]
  hasMore.value = rows.length === PAGE_SIZE
  page.value = pageIndex
}

const reload = () => loadPage(0)
const loadMore = () => loadPage(page.value + 1)
const removePost = (id: string) => {
  posts.value = posts.value.filter(post => post.id !== id && post.shared_post_id !== id)
}

const onPublished = async () => {
  movieToReview.value = null
  published.value = true
  await reload()
  setTimeout(() => { published.value = false }, 4000)
}

onMounted(reload)
</script>
