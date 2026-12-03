<template>
  <div class="container page-container page-narrow">
    <NuxtLinkLocale to="/feed" class="d-inline-block mb-3">
      <i class="bi bi-arrow-left" aria-hidden="true"></i> {{ $t('feed.title') }}
    </NuxtLinkLocale>
    <div v-if="loading" class="skeleton" style="height: 200px;" aria-busy="true"></div>
    <div v-else-if="!post" class="empty-state text-center p-5">
      <i class="bi bi-eye-slash fs-1 text-muted" aria-hidden="true"></i>
      <h1 class="h5 mt-3">{{ $t('post.unavailable') }}</h1>
    </div>
    <PostCard v-else :post="post" start-with-comments @deleted="navigateTo(localePath('/feed'))" />
  </div>
</template>

<script lang="ts" setup>
// Publication seule (lien depuis les notifications : like, commentaire, réaction, partage)
definePageMeta({ middleware: 'auth', key: route => String(route.params.id) })

const route = useRoute()
const localePath = useLocalePath()
const { t } = useI18n()
const { fetchPost } = usePosts()

useHead({ title: () => t('post.title') })

const post = ref<any>(null)
const loading = ref(true)

onMounted(async () => {
  const id = String(route.params.id)
  post.value = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id) ? await fetchPost(id) : null
  loading.value = false
})
</script>
